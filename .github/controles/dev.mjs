// «npm run dev»: API, worker y web con recarga automática, leyendo .env. Sin dependencias propias.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..', '..');
const BACKEND = join(RAIZ, 'backend');
const WEB = join(RAIZ, 'frontend');

if (!existsSync(join(RAIZ, '.env'))) {
  console.error('Falta el archivo .env. Cópielo desde .env.example y vuelva a intentar.');
  process.exit(1);
}
process.loadEnvFile(join(RAIZ, '.env'));

const resolver = (carpeta, modulo) => createRequire(join(carpeta, 'package.json')).resolve(modulo);
const tsc = resolver(BACKEND, 'typescript/bin/tsc');
const next = resolver(WEB, 'next/dist/bin/next');
// En desarrollo sí se informan los errores de tipos.
const compilar = [tsc, '-p', 'tsconfig.build.json', '--noCheck', 'false'];

// Primera compilación antes de arrancar, para que los procesos encuentren «dist».
spawnSync(process.execPath, compilar, { cwd: BACKEND, stdio: 'inherit' });

const hijos = [
  [BACKEND, [...compilar, '--watch', '--preserveWatchOutput']],
  [BACKEND, ['--watch', 'dist/main-api.js']],
  [BACKEND, ['--watch', 'dist/main-worker.js']],
  [WEB, [next, 'dev', '--port', process.env.PUERTO_WEB ?? '3001']],
].map(([cwd, argumentos]) => spawn(process.execPath, argumentos, { cwd, stdio: 'inherit' }));

let terminando = false;
function terminar(codigo) {
  if (terminando) return;
  terminando = true;
  for (const hijo of hijos) hijo.kill();
  process.exitCode = codigo;
}

for (const hijo of hijos) hijo.on('exit', (codigo) => terminar(codigo ?? 0));
process.once('SIGINT', () => terminar(0));
process.once('SIGTERM', () => terminar(0));
