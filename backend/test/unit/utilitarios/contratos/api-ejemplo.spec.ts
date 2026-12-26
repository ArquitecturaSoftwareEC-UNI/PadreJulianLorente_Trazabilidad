import { type ChildProcess, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { get } from 'node:http';
import { join } from 'node:path';
import { OPERACIONES, archivoDeEjemplo } from '../../../../src/utilitarios/contratos/rutas';

// «npm run api:ejemplo»: las 13 operaciones con sus ejemplos, sin base de datos ni sesión (FR-016, SC-004).
const BACKEND = join(__dirname, '..', '..', '..', '..');
const ejemplo = (archivo: string): unknown =>
  JSON.parse(readFileSync(join(BACKEND, 'openapi', 'ejemplos', archivo), 'utf8'));

let servidor: ChildProcess;
let base: string;

beforeAll(async () => {
  servidor = spawn(process.execPath, [join(BACKEND, 'scripts', 'api-ejemplo.mjs')], {
    env: { ...process.env, PUERTO_API: '0' },
  });
  base = await new Promise<string>((listo, fallo) => {
    servidor.stdout!.on('data', (trozo: Buffer) => {
      const direccion = /http:\/\/localhost:\d+/.exec(String(trozo))?.[0];
      if (direccion) listo(direccion);
    });
    servidor.on('exit', (codigo) => fallo(new Error(`El servidor terminó con ${codigo}`)));
  });
}, 30_000);
afterAll(() => {
  servidor.kill();
});

const concreta = (ruta: string) => ruta.replace('{codigo}', 'CODIGO-FICTICIO');
const metodo = (o: (typeof OPERACIONES)[number]) => ({ method: o.metodo.toUpperCase() });

const CASOS = OPERACIONES.filter((o) => o.tipo !== 'eventos').flatMap((operacion) =>
  Object.entries(operacion.variantes).map(([variante, { estado }]) => ({
    nombre: `${operacion.id} «${variante}»`,
    operacion,
    variante,
    estado,
  })),
);

it.each(CASOS)('$nombre responde su ejemplo', async ({ operacion, variante, estado }) => {
  const respuesta = await fetch(`${base}${concreta(operacion.ruta)}?variante=${variante}`, metodo(operacion));
  expect(respuesta.status).toBe(estado);
  const esperado = ejemplo(archivoDeEjemplo(operacion, variante));
  if (operacion.tipo === 'archivo' && estado === 200) {
    const { nombre, tipo, contenido } = esperado as { nombre: string; tipo: string; contenido: string };
    expect(respuesta.headers.get('content-type')).toBe(tipo);
    expect(respuesta.headers.get('content-disposition')).toBe(`attachment; filename="${nombre}"`);
    // Sin esto, una web en otro puerto no puede leer el nombre.
    expect(respuesta.headers.get('access-control-expose-headers')).toBe('content-disposition');
    expect(await respuesta.text()).toBe(contenido);
  } else {
    expect(await respuesta.json()).toEqual(esperado);
  }
});

it('sin «variante» responde la válida, y permite a la web de otro puerto leerla', async () => {
  const respuesta = await fetch(`${base}/api/tablero`);
  expect(respuesta.headers.get('access-control-allow-origin')).toBe('*');
  expect(await respuesta.json()).toEqual(ejemplo('consultarTablero.ok.json'));
  const previa = await fetch(`${base}/api/alertas/ALT-001/gestion`, { method: 'OPTIONS' });
  expect(previa.status).toBe(204);
  expect(previa.headers.get('access-control-allow-headers')).toBe('content-type');
});

it('a la web de otro origen le permite enviar la sesión', async () => {
  const origin = 'http://localhost:3001';
  const respuesta = await fetch(`${base}/api/sesion`, { headers: { origin } });
  expect(respuesta.headers.get('access-control-allow-origin')).toBe(origin);
  expect(respuesta.headers.get('access-control-allow-credentials')).toBe('true');
  const previa = await fetch(`${base}/api/sesion/cierre`, { method: 'OPTIONS', headers: { origin } });
  expect(previa.status).toBe(204);
  expect(previa.headers.get('access-control-allow-origin')).toBe(origin);
  expect(previa.headers.get('access-control-allow-credentials')).toBe('true');
});

it('el flujo de eventos emite la lista en orden y sigue abierto', async () => {
  const texto = await new Promise<string>((listo, fallo) => {
    const peticion = get(`${base}/api/tablero/actualizaciones`, (respuesta) => {
      expect(respuesta.headers['content-type']).toBe('text/event-stream');
      let recibido = '';
      respuesta.on('data', (trozo: Buffer) => {
        recibido += String(trozo);
        if (recibido.split('\n\n').length <= (ejemplo('seguirTablero.ok.json') as unknown[]).length) return;
        peticion.destroy();
        listo(recibido);
      });
      respuesta.on('end', () => fallo(new Error('El flujo se cerró')));
    });
  });
  const eventos = texto
    .split('\n\n')
    .filter(Boolean)
    .map((bloque) => /^event: actualizacion\ndata: (.+)$/.exec(bloque)![1]);
  expect(eventos.map((e) => JSON.parse(e) as unknown)).toEqual(ejemplo('seguirTablero.ok.json'));
});

it.each(['/api/otra', '/api/tablero?variante=inventada', '/api/tablero?variante=../../package'])(
  '«%s» no existe',
  async (ruta) => {
    expect((await fetch(`${base}${ruta}`)).status).toBe(404);
  },
);
