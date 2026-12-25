import { type INestApplication, Logger } from '@nestjs/common';
import { type AddressInfo, createServer } from 'node:net';
import request from 'supertest';
import { iniciar } from '../../src/iniciar';
import type { Proceso } from '../../src/plataformas/proveedores-externos/configuracion';

// contracts/estado-http.md (FR-002 a FR-004).
function puertoLibre(): Promise<number> {
  return new Promise((resolve, reject) => {
    const servidor = createServer().once('error', reject);
    servidor.listen(0, () => {
      const { port } = servidor.address() as AddressInfo;
      servidor.close(() => resolve(port));
    });
  });
}

/** Verdadero si nadie escucha en el puerto. */
function estaLibre(puerto: number): Promise<boolean> {
  return new Promise((resolve) => {
    const servidor = createServer().once('error', () => resolve(false));
    servidor.listen(puerto, () => servidor.close(() => resolve(true)));
  });
}

describe.each<Proceso>(['api', 'worker'])('arranque del proceso %s', (proceso) => {
  let aplicacion: INestApplication;
  let puerto: number;
  let puertoDelOtro: number;
  let cerrada = false;

  beforeAll(async () => {
    Logger.overrideLogger(false);
    puerto = await puertoLibre();
    puertoDelOtro = await puertoLibre();
    const esApi = proceso === 'api';
    aplicacion = await iniciar(proceso, {
      ENTORNO: 'pruebas',
      PUERTO_API: String(esApi ? puerto : puertoDelOtro),
      PUERTO_WORKER: String(esApi ? puertoDelOtro : puerto),
      URL_BASE_DATOS: 'postgresql://usuario:clave-ficticia@localhost:5432/trazabilidad',
      URL_COLAS: 'redis://localhost:6379',
      INTERVALO_SINCRONIZACION_MINUTOS: '5',
      LIMITE_ESPERA_EXTERNA_MS: '10000',
      REINTENTOS_EXTERNOS: '3',
    });
  });

  afterAll(async () => {
    if (!cerrada) await aplicacion?.close();
  });

  const servidor = () => request(`http://127.0.0.1:${puerto}`);

  it('GET /estado responde solo que está operativo', async () => {
    const respuesta = await servidor().get('/estado');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toStrictEqual({ estado: 'operativo' });
    expect(respuesta.headers).not.toHaveProperty('x-powered-by');
  });

  it.each(['/', '/otra', '/estado/detalle'])('GET %s responde 404', async (ruta) => {
    const respuesta = await servidor().get(ruta);
    expect(respuesta.status).toBe(404);
    expect(respuesta.headers).not.toHaveProperty('x-powered-by');
  });

  it('escucha únicamente en su propio puerto', async () => {
    expect(await estaLibre(puertoDelOtro)).toBe(true);
  });

  it('al cerrar la aplicación libera el puerto', async () => {
    expect(await estaLibre(puerto)).toBe(false);
    await aplicacion.close();
    cerrada = true;
    expect(await estaLibre(puerto)).toBe(true);
  });
});
