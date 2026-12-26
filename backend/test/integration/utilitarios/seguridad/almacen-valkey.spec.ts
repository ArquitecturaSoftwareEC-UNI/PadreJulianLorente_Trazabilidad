import Redis from 'ioredis';
import type { ConfiguracionEntorno } from '../../../../src/plataformas/proveedores-externos/configuracion';
import { ConexionesValkey } from '../../../../src/plataformas/valkey-redis/conexiones';
import { huella } from '../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import { AlmacenSesionesValkey } from '../../../../src/utilitarios/seguridad/sesion/almacen.valkey';
import {
  contratoDelAlmacen,
  LIMITES,
  sesionNueva,
} from '../../../unit/utilitarios/seguridad/sesion/contrato-almacen';
import { variable } from '../../apoyo/base-de-datos';

// Necesita Valkey en URL_COLAS. Cada caso usa su propio prefijo y borra lo que dejó.
let serie = 0;
let prefijo: string;
let admin: Redis;
let conexiones: ConexionesValkey;

beforeAll(() => {
  admin = new Redis(variable('URL_COLAS'));
  conexiones = new ConexionesValkey({ URL_COLAS: variable('URL_COLAS') } as ConfiguracionEntorno);
});
beforeEach(() => {
  prefijo = `pruebas-sesion-${process.pid}-${serie++}:`;
});
afterEach(async () => {
  const llaves = await admin.keys(`${prefijo}*`);
  if (llaves.length > 0) await admin.del(...llaves);
});
afterAll(async () => {
  await conexiones.onApplicationShutdown();
  await admin.quit();
});

describe('AlmacenSesionesValkey', () => {
  contratoDelAlmacen(({ ahora }) => new AlmacenSesionesValkey(conexiones, LIMITES, ahora, prefijo));
});

it('guarda bajo la huella y con la caducidad de la sesión y del ingreso', async () => {
  const almacen = new AlmacenSesionesValkey(conexiones, LIMITES, Date.now, prefijo);
  const ref = huella('valor-del-navegador');
  await almacen.crear(ref, sesionNueva(Date.now()));
  await almacen.guardarIngreso(ref, { state: 's', nonce: 'n', verificador: 'v' });

  const llaves = (await admin.keys(`${prefijo}*`)).sort();
  expect(llaves).toEqual([`${prefijo}ingreso:${ref}`, `${prefijo}sesion:${ref}`]);
  const [ingreso, sesion] = await Promise.all(llaves.map((llave) => admin.pttl(llave)));
  expect(sesion).toBeGreaterThan(29 * 60_000);
  expect(sesion).toBeLessThanOrEqual(30 * 60_000);
  expect(ingreso).toBeGreaterThan(4 * 60_000);
  expect(ingreso).toBeLessThanOrEqual(5 * 60_000);
});
