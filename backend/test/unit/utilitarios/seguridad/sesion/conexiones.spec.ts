import { EventEmitter } from 'node:events';
import type { ServerResponse } from 'node:http';
import { Logger } from '@nestjs/common';
import { AlmacenSesionesMemoria } from '../../../../../src/utilitarios/seguridad/sesion/almacen.memoria';
import { huella, venceEn } from '../../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import { ConexionesAbiertas } from '../../../../../src/utilitarios/seguridad/sesion/conexiones-abiertas';
import { CanalDeCierresMemoria } from './canal-memoria';
import { LIMITES, sesionNueva } from './contrato-almacen';

// research R-04: cerrar o vencer corta todo lo abierto con esa sesión, en cualquier instancia (RNF-011).
const MINUTO = 60_000;
const REF = huella('una');
const OTRA = huella('otra');

class Respuesta extends EventEmitter {
  destroyed = false;
  destroy(): this {
    this.destroyed = true;
    this.emit('close');
    return this;
  }
}

let almacen: AlmacenSesionesMemoria;
let canal: CanalDeCierresMemoria;
let conexiones: ConexionesAbiertas;
let avisos: string[];

beforeEach(async () => {
  jest.useFakeTimers();
  avisos = [];
  for (const nivel of ['log', 'warn', 'error'] as const) {
    jest
      .spyOn(Logger.prototype, nivel)
      .mockImplementation((...textos: unknown[]) => void avisos.push(String(textos[0])));
  }
  almacen = new AlmacenSesionesMemoria(LIMITES);
  canal = new CanalDeCierresMemoria();
  conexiones = new ConexionesAbiertas(almacen, canal);
  await almacen.crear(REF, sesionNueva(Date.now()));
  await almacen.crear(OTRA, sesionNueva(Date.now()));
});
afterEach(() => {
  conexiones.onModuleDestroy();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Como la guardia: anota la respuesta y, con la sesión leída, la vigila. */
async function abrir(referencia = REF, instancia = conexiones): Promise<Respuesta> {
  const respuesta = new Respuesta();
  await instancia.anotar(referencia, respuesta as unknown as ServerResponse);
  const datos = await almacen.leer(referencia);
  if (datos) instancia.vigilar(referencia, venceEn(datos, LIMITES));
  return respuesta;
}

const avanzar = (ms: number) => jest.advanceTimersByTimeAsync(ms);

it('sin conexiones no se abre ninguna a las colas', () => {
  expect(canal.suscripciones).toBe(0);
});

it('se suscribe una sola vez', async () => {
  await abrir();
  await abrir(OTRA);
  expect(canal.suscripciones).toBe(1);
});

it('cerrar borra la sesión, avisa y destruye sus respuestas, no las de otra', async () => {
  const [una, dos, ajena] = [await abrir(), await abrir(), await abrir(OTRA)];
  await conexiones.cerrar(REF);
  expect([una.destroyed, dos.destroyed, ajena.destroyed]).toEqual([true, true, false]);
  await expect(almacen.leer(REF)).resolves.toBeNull();
  await expect(almacen.leer(OTRA)).resolves.not.toBeNull();
  expect(canal.publicados).toEqual([REF]);
});

it('cerrar en una instancia corta lo abierto en otra', async () => {
  const otraInstancia = new ConexionesAbiertas(almacen, canal);
  const lejana = await abrir(REF, otraInstancia);
  await conexiones.cerrar(REF);
  expect(lejana.destroyed).toBe(true);
  otraInstancia.onModuleDestroy();
});

it('cerrar sin nada abierto, o dos veces, no falla', async () => {
  await conexiones.cerrar(REF);
  await expect(conexiones.cerrar(REF)).resolves.toBeUndefined();
});

it('si el aviso a las demás falla, la sesión queda cerrada y se registra', async () => {
  const una = await abrir();
  jest.spyOn(canal, 'publicar').mockRejectedValue(new Error('caído'));
  await conexiones.cerrar(REF);
  expect(una.destroyed).toBe(true);
  expect(avisos).toContain('No se pudo avisar del cierre a las demás instancias');
});

it('al vencer corta y queda registrado', async () => {
  const una = await abrir();
  await avanzar(30 * MINUTO - 1);
  expect(una.destroyed).toBe(false);
  await avanzar(1);
  expect(una.destroyed).toBe(true);
  expect(avisos).toContain('Sesión vencida: conexiones cortadas');
});

it('si se renovó, no corta hasta el nuevo vencimiento', async () => {
  const una = await abrir();
  await avanzar(29 * MINUTO);
  await almacen.renovar(REF);
  await avanzar(29 * MINUTO);
  expect(una.destroyed).toBe(false);
  await avanzar(MINUTO);
  expect(una.destroyed).toBe(true);
});

it('si al vencer no se puede comprobar, corta', async () => {
  const una = await abrir();
  jest.spyOn(almacen, 'leer').mockRejectedValue(new Error('caído'));
  await avanzar(30 * MINUTO);
  expect(una.destroyed).toBe(true);
});

it('al recuperar la suscripción corta las que ya no valen', async () => {
  const [una, ajena] = [await abrir(), await abrir(OTRA)];
  await almacen.borrar(REF); // Cerrada en otra instancia cuyo aviso se perdió.
  canal.recuperar();
  await avanzar(0);
  expect([una.destroyed, ajena.destroyed]).toEqual([true, false]);
});

it('una respuesta que termina se olvida, y con ella su temporizador', async () => {
  const una = await abrir();
  const destruir = jest.spyOn(una, 'destroy');
  una.emit('close');
  expect(jest.getTimerCount()).toBe(0);
  await conexiones.cerrar(REF);
  expect(destruir).not.toHaveBeenCalled();
});

it('no anota una respuesta ya cortada', async () => {
  const respuesta = new Respuesta();
  respuesta.destroyed = true;
  await conexiones.anotar(REF, respuesta as unknown as ServerResponse);
  expect(respuesta.listenerCount('close')).toBe(0);
});

it('al apagar la instancia suelta todo', async () => {
  const una = await abrir();
  conexiones.onModuleDestroy();
  expect(una.destroyed).toBe(true);
  expect(jest.getTimerCount()).toBe(0);
});
