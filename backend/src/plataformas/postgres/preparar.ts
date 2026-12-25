// «npm run bd:preparar»: aplica las migraciones y crea el usuario con el que se conecta la aplicación (R-09).
import { execFileSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';

export const USUARIO_APLICACION = 'trazabilidad_aplicacion';

// La misma ruta relativa sirve desde «src» (pruebas) y desde «dist» (la orden).
const BACKEND = join(__dirname, '..', '..', '..');
const ESQUEMA = join(BACKEND, 'src', 'plataformas', 'postgres', 'schema.prisma');

/** PostgreSQL acepta la clave ya derivada: así nunca viaja en una sentencia ni queda en los registros del servidor. */
function verificadorScram(clave: string): string {
  const iteraciones = 4096;
  const sal = randomBytes(16);
  const salada = pbkdf2Sync(clave, sal, iteraciones, 32, 'sha256');
  const firmar = (texto: string) => createHmac('sha256', salada).update(texto).digest();
  const almacenada = createHash('sha256').update(firmar('Client Key')).digest('base64');
  const servidor = firmar('Server Key').toString('base64');
  return `SCRAM-SHA-256$${iteraciones}:${sal.toString('base64')}$${almacenada}:${servidor}`;
}

/** Crea o actualiza el usuario sin privilegios que hereda «trazabilidad_app». Repetible. */
export async function crearUsuarioAplicacion(urlPropietario: string, clave: string): Promise<void> {
  // Con otros caracteres PostgreSQL normaliza la clave antes de derivarla y el verificador no coincidiría.
  if (!/^[\x20-\x7e]+$/.test(clave)) {
    throw new Error('CLAVE_BASE_DATOS_APLICACION debe usar solo caracteres ASCII imprimibles');
  }
  const db = new PrismaClient({ datasourceUrl: urlPropietario, errorFormat: 'minimal' });
  try {
    await db.$executeRawUnsafe(`DO $$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${USUARIO_APLICACION}') THEN
        CREATE ROLE ${USUARIO_APLICACION} LOGIN;
      END IF;
    END $$`);
    // El verificador solo tiene base64 y separadores: no puede romper la sentencia.
    await db.$executeRawUnsafe(
      `ALTER ROLE ${USUARIO_APLICACION} WITH LOGIN PASSWORD '${verificadorScram(clave)}'`,
    );
    await db.$executeRawUnsafe(`GRANT trazabilidad_app TO ${USUARIO_APLICACION}`);
  } finally {
    await db.$disconnect();
  }
}

function exigir(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable ${nombre}: cópiela de .env.example a .env`);
  return valor;
}

async function principal(): Promise<void> {
  const entorno = join(BACKEND, '..', '.env');
  if (existsSync(entorno)) process.loadEnvFile(entorno);
  const url = exigir('URL_BASE_DATOS_MIGRACION');
  const clave = exigir('CLAVE_BASE_DATOS_APLICACION');
  execFileSync(
    process.execPath,
    [require.resolve('prisma/build/index.js'), 'migrate', 'deploy', '--schema', ESQUEMA],
    { cwd: BACKEND, stdio: 'inherit' },
  );
  await crearUsuarioAplicacion(url, clave);
  console.log(`Base preparada: migraciones aplicadas y usuario ${USUARIO_APLICACION} listo.`);
}

if (require.main === module) {
  principal().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'No se pudo preparar la base');
    process.exitCode = 1;
  });
}
