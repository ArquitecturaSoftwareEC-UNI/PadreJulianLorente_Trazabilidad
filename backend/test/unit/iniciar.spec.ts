import { type INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { iniciar } from '../../src/iniciar';
import type { Proceso } from '../../src/plataformas/proveedores-externos/configuracion';
import { estaLibre, puertoLibre } from './puertos';

// contracts/estado-http.md (FR-002 a FR-004).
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
      OIDC_EMISOR: 'https://identidad.example',
      OIDC_URL_RETORNO: 'https://trazabilidad.example/api/acceso/retorno',
      URL_WEB: 'https://trazabilidad.example',
      OIDC_ID_CLIENTE: 'trazabilidad-web',
      OIDC_VALOR_JEFE: 'jefatura',
      OIDC_VALOR_PMO: 'pmo',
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

  it('atiende el ingreso solo en la API', async () => {
    const respuesta = await servidor().get('/api/acceso/inicio');
    // El proveedor ficticio de estas pruebas no existe: la API lo dice volviendo a la web.
    const esperado =
      proceso === 'api' ? [302, 'https://trazabilidad.example?acceso=no-disponible'] : [404, undefined];
    expect([respuesta.status, respuesta.headers.location]).toEqual(esperado);
  });

  it('admite a la web con sus cookies, y a ningún otro origen (solo la API)', async () => {
    const previa = (origin: string) => servidor().options('/api/sesion/actividad').set('origin', origin);
    const web = await previa('https://trazabilidad.example');
    const otro = await previa('https://otro.example');
    const permitido = proceso === 'api' ? 'https://trazabilidad.example' : undefined;
    expect(web.headers['access-control-allow-origin']).toBe(permitido);
    expect(web.headers['access-control-allow-credentials']).toBe(proceso === 'api' ? 'true' : undefined);
    expect(otro.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('fuera de «local» la API obliga a usar canal cifrado', async () => {
    const { headers } = await servidor().get('/estado');
    const esperado = proceso === 'api' ? 'max-age=31536000' : undefined;
    expect(headers['strict-transport-security']).toBe(esperado);
  });

  it('exige sesión en las rutas de la sesión (solo la API las tiene)', async () => {
    const respuesta = await servidor().get('/api/sesion');
    expect(respuesta.status).toBe(proceso === 'api' ? 401 : 404);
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
