// specs/004, FR-024: cada ingreso, rechazo, cierre e intento queda registrado, sin datos de la persona ni credenciales.
import { Logger } from '@nestjs/common';
import { SesionControlador } from '../../../../src/utilitarios/seguridad/acceso/sesion.controlador';
import {
  type Aplicacion,
  configuracionDeAcceso,
  cookiesDe,
  crearAplicacion,
  ingresar,
  parDe,
  URL_WEB,
} from './apoyo-acceso';
import { arrancarProveedor, type Proveedor } from './apoyo-idp';

let proveedor: Proveedor;
let api: Aplicacion;
let registrado: string[];

beforeAll(async () => {
  proveedor = await arrancarProveedor();
}, 30_000);
beforeEach(async () => {
  api = await crearAplicacion(configuracionDeAcceso(proveedor.emisor), {
    controladores: [SesionControlador],
  });
  registrado = [];
  const anotar = (...partes: unknown[]) => void registrado.push(partes.map(String).join(' '));
  for (const nivel of ['log', 'warn', 'error', 'debug', 'verbose'] as const) {
    jest.spyOn(Logger.prototype, nivel).mockImplementation(anotar);
  }
  for (const nivel of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    jest.spyOn(console, nivel).mockImplementation(anotar);
  }
});
afterEach(async () => {
  jest.restoreAllMocks();
  await api.cerrar();
});
afterAll(() => proveedor.parar());

const valorDe = (par: string) => par.slice(par.indexOf('=') + 1);
/** Lo que nunca debe aparecer: cuentas, nombres, cookies y los parámetros del ingreso. */
const secretos = ['ficticia', 'ficticio', 'Jefatura', 'preferred_username', 'code=', 'state='];

function comprobar(esperados: string[], valores: string[]): void {
  for (const esperado of esperados) expect(registrado).toContain(esperado);
  const todo = registrado.join('\n');
  for (const secreto of [...secretos, ...valores]) expect(todo).not.toContain(secreto);
}

const parametrosDe = (direccion: string) =>
  [...new URL(direccion).searchParams.values()].filter((valor) => valor.length > 8);

it('ingreso, cierre e intento posterior quedan registrados sin datos', async () => {
  const intento = await ingresar(api.base, 'jefatura.ficticia');
  const sesion = parDe(cookiesDe(intento.respuesta).get('sesion')!);
  const cabeceras = { cookie: sesion, origin: URL_WEB };
  await fetch(`${api.base}/api/sesion/cierre`, { method: 'POST', headers: cabeceras });
  expect((await fetch(`${api.base}/api/sesion`, { headers: cabeceras })).status).toBe(401);
  expect((await fetch(`${api.base}/api/sesion`)).status).toBe(401);

  comprobar(
    ['Ingreso aceptado', 'Sesión cerrada', 'Intento con una sesión que ya no vale', 'Petición sin sesión'],
    [valorDe(sesion), valorDe(intento.cookieIngreso), ...parametrosDe(intento.retorno)],
  );
});

it('un rechazo queda registrado sin datos', async () => {
  const sinRol = await ingresar(api.base, 'desarrollo.ficticio');
  // Repetir el retorno: el ingreso ya se consumió.
  await fetch(sinRol.retorno, { redirect: 'manual', headers: { cookie: sinRol.cookieIngreso } });

  comprobar(
    ['Ingreso sin sesión: no-autorizado', 'Ingreso sin sesión: rechazado'],
    [valorDe(sinRol.cookieIngreso), ...parametrosDe(sinRol.retorno)],
  );
});
