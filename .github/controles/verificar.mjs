// «npm run verificar»: los controles del PR que no requieren contenedores (contracts/controles.md). Sin
// dependencias.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..', '..');

export const CONTROLES = ['estilo', 'tipos', 'pruebas', 'arquitectura', 'fronteras', 'compilacion'].map(
  (nombre) => ({
    nombre,
    comando: `npm run ${nombre === 'compilacion' ? 'compilar' : nombre}`,
  }),
);

export function ejecutarComando(comando) {
  // Con intérprete de órdenes: en Windows «npm» es un archivo «.cmd».
  return spawnSync(comando, { cwd: RAIZ, shell: true, stdio: 'inherit' }).status;
}

/** Ejecuta todos los controles, sin detenerse en el primer fallo, y devuelve 1 si alguno falla. */
export function verificar(controles = CONTROLES, ejecutar = ejecutarComando, escribir = console.log) {
  const resultados = controles.map(({ nombre, comando }) => {
    escribir(`\n▶ ${nombre}`);
    return { nombre, correcto: ejecutar(comando) === 0 };
  });

  escribir('\nResumen de los controles:');
  for (const { nombre, correcto } of resultados) escribir(`  ${correcto ? '✓' : '✗'} ${nombre}`);

  return resultados.every((resultado) => resultado.correcto) ? 0 : 1;
}

const invocado = process.argv[1] && realpathSync.native(process.argv[1]);
if (invocado === realpathSync.native(import.meta.filename)) process.exitCode = verificar();
