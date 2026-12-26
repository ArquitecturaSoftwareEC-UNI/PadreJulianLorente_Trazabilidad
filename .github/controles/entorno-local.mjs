// Control «entorno-local» (specs/001-monorepo-calidad/contracts/controles.md). Sin dependencias.
// Usa el contexto de Docker activo y se conecta a HOST_SERVICIOS; solo actúa sobre el proyecto «trazabilidad».
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..', '..');
const WEB = join(RAIZ, 'frontend');
const PROYECTO = 'trazabilidad';

if (!existsSync(join(RAIZ, '.env'))) {
  console.error('Falta el archivo .env. Cópielo desde .env.example y vuelva a intentar.');
  process.exit(1);
}
process.loadEnvFile(join(RAIZ, '.env'));

const anfitrion = process.env.HOST_SERVICIOS ?? 'localhost';
const direccion = (puerto) => `http://${anfitrion}:${puerto}`;
const URL_API = `${direccion(process.env.PUERTO_API)}/estado`;
const URL_WORKER = `${direccion(process.env.PUERTO_WORKER)}/estado`;
const URL_WEB = `${direccion(process.env.PUERTO_WEB)}/`;

/** Ejecuta un comando y devuelve su código y, si se pide, su salida (con los errores, si también se piden). */
function ejecutar(comando, argumentos, { capturar = false, conErrores = false, cwd = RAIZ } = {}) {
  return new Promise((resolve, reject) => {
    const hijo = spawn(comando, argumentos, {
      cwd,
      stdio: capturar ? ['ignore', 'pipe', conErrores ? 'pipe' : 'inherit'] : 'inherit',
    });
    let salida = '';
    hijo.stdout?.on('data', (dato) => (salida += dato));
    hijo.stderr?.on('data', (dato) => (salida += dato));
    hijo.on('error', reject);
    hijo.on('close', (codigo) => resolve({ codigo, salida: salida.trim() }));
  });
}

async function exigir(comando, argumentos, opciones) {
  const { codigo, salida } = await ejecutar(comando, argumentos, opciones);
  if (codigo !== 0) throw new Error(`«${comando} ${argumentos.join(' ')}» terminó con código ${codigo}`);
  return salida;
}

const compose = (argumentos, opciones) =>
  exigir('docker', ['compose', '-p', PROYECTO, ...argumentos], opciones);

const levantar = (...opciones) => compose(['up', '--wait', '--wait-timeout', '180', ...opciones]);

async function pedir(url) {
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (respuesta.status !== 200) throw new Error(`${url} respondió ${respuesta.status}`);
  return respuesta.text();
}

async function operativo(url) {
  const cuerpo = await pedir(url);
  if (cuerpo !== '{"estado":"operativo"}') throw new Error(`${url} devolvió un cuerpo inesperado`);
}

async function paginaInicial() {
  const cli = createRequire(join(WEB, 'package.json')).resolve('@playwright/test/cli');
  await exigir(process.execPath, [cli, 'test'], { cwd: WEB });
}

/** Detiene un servicio, exige que termine con código 0 y que los demás sigan respondiendo. */
async function detenerSinAfectar(servicio, demas) {
  await compose(['stop', servicio]);
  const contenedor = await compose(['ps', '--all', '--quiet', servicio], { capturar: true });
  const codigo = await exigir('docker', ['inspect', '--format', '{{.State.ExitCode}}', contenedor], {
    capturar: true,
  });
  if (codigo !== '0') throw new Error(`${servicio} terminó con código ${codigo}, no 0`);
  for (const comprobacion of demas) await comprobacion();
  await levantar(servicio);
}

/** Arranca un proceso con variables inválidas: debe terminar con código 1 y nombrarlas sin mostrar valores. */
async function rechazaConfiguracion(servicio) {
  const invalidas = {
    URL_BASE_DATOS: 'mysql://usuario:marca-secreta@equipo/base',
    URL_COLAS: '',
    REINTENTOS_EXTERNOS: '9',
  };
  const cambios = Object.entries(invalidas).flatMap(([nombre, valor]) => ['-e', `${nombre}=${valor}`]);
  const { codigo, salida } = await ejecutar(
    'docker',
    ['compose', '-p', PROYECTO, 'run', '--rm', '--no-deps', '-T', ...cambios, servicio],
    { capturar: true, conErrores: true },
  );
  if (codigo !== 1) throw new Error(`${servicio} terminó con código ${codigo}, no 1`);
  const omitidas = Object.keys(invalidas).filter((nombre) => !salida.includes(`- ${nombre}: `));
  if (omitidas.length > 0) throw new Error(`${servicio} no nombró ${omitidas.join(', ')}`);
  if (salida.includes('marca-secreta')) throw new Error(`${servicio} mostró el valor de una credencial`);
}

const resultados = [];

async function comprobar(nombre, accion) {
  try {
    await accion();
    resultados.push({ nombre, correcto: true });
  } catch (error) {
    resultados.push({ nombre, correcto: false, motivo: error.message });
  }
}

// Con Ctrl+C se interrumpe el comando en curso, pero igual se llega a apagar el entorno.
process.on('SIGINT', () => {});

try {
  await comprobar('Los cinco servicios levantan y quedan operativos', async () => {
    // La web se construye con el banco de pruebas (specs/005): levantar con «--build» la rehacería sin él.
    await compose(['build', '--build-arg', 'BANCO_UI=si']);
    await levantar();
  });
  if (resultados.every((resultado) => resultado.correcto)) {
    await comprobar('La API responde /estado', () => operativo(URL_API));
    await comprobar('El worker responde /estado', () => operativo(URL_WORKER));
    await comprobar('La página inicial se ve en los 3 tamaños', paginaInicial);
    await comprobar('Detener el worker no afecta a la API ni a la web', () =>
      detenerSinAfectar('worker', [() => operativo(URL_API), () => pedir(URL_WEB)]),
    );
    await comprobar('Detener la API no afecta al worker ni a la web', () =>
      detenerSinAfectar('api', [() => operativo(URL_WORKER), () => pedir(URL_WEB)]),
    );
    await comprobar(
      'Un arranque mal configurado termina con código 1 y nombra todas las variables',
      async () => {
        await rechazaConfiguracion('api');
        await rechazaConfiguracion('worker');
      },
    );
  }
} finally {
  // Sin «--volumes»: no se borran datos que ya existieran.
  await comprobar('El entorno se apaga', () => compose(['down']));
}

console.log('\nEntorno local:');
for (const { nombre, correcto, motivo } of resultados) {
  console.log(`  ${correcto ? '✓' : '✗'} ${nombre}${correcto ? '' : `: ${motivo}`}`);
}
process.exitCode = resultados.every((resultado) => resultado.correcto) ? 0 : 1;
