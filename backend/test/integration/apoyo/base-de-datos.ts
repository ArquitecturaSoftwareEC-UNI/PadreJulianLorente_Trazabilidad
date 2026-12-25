import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { PrismaClient } from '@prisma/client';

// Crea, migra y borra bases de prueba en el servidor de URL_BASE_DATOS_MIGRACION. No toca la de desarrollo.
export const BACKEND = join(__dirname, '..', '..', '..');
export const ESQUEMA = join(BACKEND, 'src', 'plataformas', 'postgres', 'schema.prisma');
export const MIGRACIONES = join(BACKEND, 'src', 'plataformas', 'postgres', 'migrations');
export const BASE_DE_PRUEBAS = 'trazabilidad_pruebas';

/** Variable de entorno o, si falta, la del «.env» de la raíz. */
export function variable(nombre: string): string {
  const valor = process.env[nombre] ?? parseEnv(readFileSync(join(BACKEND, '..', '.env'), 'utf8'))[nombre];
  if (!valor) throw new Error(`Falta la variable ${nombre}: cópiela de .env.example a .env`);
  return valor;
}

/** La conexión del propietario, apuntando a otra base del mismo servidor. */
export function urlDe(base: string): string {
  const url = new URL(variable('URL_BASE_DATOS_MIGRACION'));
  url.pathname = `/${base}`;
  return url.toString();
}

export function cliente(url: string): PrismaClient {
  return new PrismaClient({ datasourceUrl: url });
}

/** Ejecuta la línea de órdenes de Prisma sin intérprete de órdenes (igual en Windows y Linux). */
export function prisma(argumentos: string[], url: string): void {
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), ...argumentos], {
    cwd: BACKEND,
    env: { ...process.env, URL_BASE_DATOS_MIGRACION: url },
    stdio: 'pipe',
  });
}

export async function recrearBase(base: string, crear = true): Promise<void> {
  const servidor = cliente(urlDe('postgres'));
  try {
    await servidor.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${base}" WITH (FORCE)`);
    if (crear) await servidor.$executeRawUnsafe(`CREATE DATABASE "${base}"`);
  } finally {
    await servidor.$disconnect();
  }
}

export type BaseDePruebas = { db: PrismaClient; url: string; borrar: () => Promise<void> };

/** Base vacía y migrada. Cada archivo de pruebas crea la suya y la borra al terminar. */
export async function crearBaseDePruebas(): Promise<BaseDePruebas> {
  await recrearBase(BASE_DE_PRUEBAS);
  const url = urlDe(BASE_DE_PRUEBAS);
  prisma(['migrate', 'deploy', '--schema', ESQUEMA], url);
  const db = cliente(url);
  return {
    db,
    url,
    borrar: async () => {
      await db.$disconnect();
      await recrearBase(BASE_DE_PRUEBAS, false);
    },
  };
}
