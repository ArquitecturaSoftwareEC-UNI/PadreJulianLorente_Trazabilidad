import { expect, test } from '@playwright/test';
import { abrirEventos, alPerderSesion, pedirApi } from '../../src/contratos/api';

// contracts/acceso.md «En la web»: toda petición envía la sesión y avisa cuando ya no vale. No abre el navegador:
// sustituye «fetch» y «EventSource».
test.describe.configure({ mode: 'serial' });

let pedidas: [string, RequestInit | undefined][];
let estado: number;
let avisos: number;
let dejarDeEscuchar: () => void;

class FlujoFalso {
  static ultimo: FlujoFalso;
  onerror: (() => void) | null = null;
  constructor(
    readonly url: string,
    readonly opciones?: EventSourceInit,
  ) {
    FlujoFalso.ultimo = this;
  }
}

const originales = { fetch: globalThis.fetch, EventSource: globalThis.EventSource };
const enReposo = () => new Promise((listo) => setTimeout(listo, 20));

test.beforeEach(() => {
  pedidas = [];
  estado = 200;
  avisos = 0;
  globalThis.fetch = (url, opciones) => {
    pedidas.push([String(url), opciones]);
    return Promise.resolve(new Response('{}', { status: estado }));
  };
  globalThis.EventSource = FlujoFalso as unknown as typeof EventSource;
  dejarDeEscuchar = alPerderSesion(() => (avisos += 1));
});
test.afterEach(() => {
  dejarDeEscuchar();
  Object.assign(globalThis, originales);
});

test('envía la sesión y conserva lo que se pide', async () => {
  const respuesta = await pedirApi('/api/alertas', { method: 'POST', body: '{}' });
  expect(respuesta.status).toBe(200);
  expect(pedidas).toEqual([['/api/alertas', { method: 'POST', body: '{}', credentials: 'include' }]]);
  expect(avisos).toBe(0);
});

for (const codigo of [401, 403]) {
  test(`ante un ${codigo} avisa`, async () => {
    estado = codigo;
    await pedirApi('/api/tablero');
    expect(avisos).toBe(1);
  });
}

test('otros errores no son pérdida de sesión, y se puede dejar de escuchar', async () => {
  estado = 503;
  await pedirApi('/api/tablero');
  expect(avisos).toBe(0);
  estado = 401;
  dejarDeEscuchar();
  await pedirApi('/api/tablero');
  expect(avisos).toBe(0);
});

test('el flujo de eventos se abre con la sesión y, si falla, la comprueba', async () => {
  abrirEventos('/api/tablero/actualizaciones');
  const flujo = FlujoFalso.ultimo;
  expect([flujo.url, flujo.opciones]).toEqual(['/api/tablero/actualizaciones', { withCredentials: true }]);
  expect(pedidas).toEqual([]);

  estado = 401;
  flujo.onerror!();
  await enReposo();
  expect(pedidas.map(([url]) => url)).toEqual(['/api/sesion']);
  expect(avisos).toBe(1);
});

test('si la API no responde al comprobar, no lanza ni avisa', async () => {
  globalThis.fetch = () => Promise.reject(new TypeError('sin red'));
  abrirEventos('/api/tablero/actualizaciones');
  FlujoFalso.ultimo.onerror!();
  await enReposo();
  expect(avisos).toBe(0);
});
