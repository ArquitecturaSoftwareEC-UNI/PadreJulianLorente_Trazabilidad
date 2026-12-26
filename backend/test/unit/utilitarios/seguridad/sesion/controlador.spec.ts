import { Logger } from '@nestjs/common';
import { arrancarProveedor, type Proveedor } from '../apoyo-idp';
import { CierreSesion, Sesion } from '../../../../../src/utilitarios/contratos/sesion';
import { SesionControlador } from '../../../../../src/utilitarios/seguridad/acceso/sesion.controlador';
import { huella } from '../../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import { type Aplicacion, configuracionDeAcceso, crearAplicacion, URL_WEB } from '../apoyo-acceso';
import { reloj, sesionNueva } from './contrato-almacen';

// contracts/acceso.md «Operaciones»: consultar no renueva; solo el aviso de actividad lo hace (research R-03).
const MINUTO = 60_000;
const tiempo = reloj();
let api: Aplicacion;

beforeEach(async () => {
  Logger.overrideLogger(false);
  api = await crearAplicacion(configuracionDeAcceso('http://localhost:1'), {
    controladores: [SesionControlador],
    ahora: tiempo.ahora,
  });
  await api.almacen.crear(huella('navegador'), sesionNueva(tiempo.ahora()));
});
afterEach(() => api.cerrar());

const cabeceras = { cookie: 'sesion=navegador', origin: URL_WEB };
const consultar = () => fetch(`${api.base}/api/sesion`, { headers: cabeceras });
const avisar = () => fetch(`${api.base}/api/sesion/actividad`, { method: 'POST', headers: cabeceras });
const venceDe = async (respuesta: Response) => Date.parse(Sesion.parse(await respuesta.json()).venceEn);

it('consultar entrega nombre, rol y vencimiento, sin renovar', async () => {
  const primera = await consultar();
  expect(primera.status).toBe(200);
  const vence = tiempo.ahora() + 30 * MINUTO;
  await expect(primera.json()).resolves.toEqual({
    nombre: 'Jefatura Ficticia',
    rol: 'Jefe de Desarrollo',
    venceEn: new Date(vence).toISOString(),
  });
  tiempo.avanzar(29 * MINUTO);
  await expect(venceDe(await consultar())).resolves.toBe(vence);
  tiempo.avanzar(MINUTO);
  expect((await consultar()).status).toBe(401);
});

it('avisar actividad reinicia la inactividad', async () => {
  tiempo.avanzar(29 * MINUTO);
  const respuesta = await avisar();
  expect(respuesta.status).toBe(200);
  await expect(venceDe(respuesta)).resolves.toBe(tiempo.ahora() + 30 * MINUTO);
  tiempo.avanzar(29 * MINUTO);
  expect((await consultar()).status).toBe(200);
});

it('avisar actividad no pasa del máximo de 8 horas', async () => {
  const fin = tiempo.ahora() + 8 * 60 * MINUTO;
  for (let i = 0; i < 16; i += 1) {
    tiempo.avanzar(29 * MINUTO);
    expect((await avisar()).status).toBe(200);
  }
  await expect(venceDe(await consultar())).resolves.toBe(fin);
  tiempo.avanzar(fin - tiempo.ahora());
  expect((await avisar()).status).toBe(401);
});

it('avisar sobre una sesión que se cerró mientras llegaba no la revive', async () => {
  jest.spyOn(api.almacen, 'renovar').mockResolvedValue(null);
  const respuesta = await avisar();
  expect(respuesta.status).toBe(401);
  await expect(respuesta.json()).resolves.toEqual({ codigo: 'sesion-requerida' });
});

describe('POST /api/sesion/cierre', () => {
  let proveedor: Proveedor;
  let sinCierre: Proveedor;
  beforeAll(async () => {
    proveedor = await arrancarProveedor();
    sinCierre = await arrancarProveedor({ IDP_SIN_CIERRE: '1' });
  }, 30_000);
  afterAll(() => {
    proveedor.parar();
    sinCierre.parar();
  });

  async function conProveedor(emisor: string): Promise<void> {
    await api.cerrar();
    api = await crearAplicacion(configuracionDeAcceso(emisor), { controladores: [SesionControlador] });
    await api.almacen.crear(huella('navegador'), sesionNueva(Date.now()));
    await api.almacen.crear(huella('otro-equipo'), sesionNueva(Date.now()));
  }
  const cerrar = (headers: Record<string, string> = cabeceras) =>
    fetch(`${api.base}/api/sesion/cierre`, { method: 'POST', headers });

  it('invalida la sesión, retira la cookie e indica dónde cerrar en el proveedor', async () => {
    await conProveedor(proveedor.emisor);
    const respuesta = await cerrar();
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.getSetCookie()).toEqual(['sesion=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0']);

    const url = new URL(CierreSesion.parse(await respuesta.json()).urlCierreProveedor!);
    expect(url.origin + url.pathname).toBe(`${proveedor.emisor}/cierre`);
    // Sin la credencial de identidad: no se guarda.
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: 'trazabilidad-web',
      post_logout_redirect_uri: URL_WEB,
    });
    expect((await consultar()).status).toBe(401);
    // La misma cuenta en otro equipo sigue.
    await expect(api.almacen.leer(huella('otro-equipo'))).resolves.not.toBeNull();
  });

  it.each([
    ['si el proveedor no lo ofrece', () => sinCierre.emisor],
    ['si el proveedor no responde', () => 'http://localhost:1'],
  ])('sin dirección de cierre %s, cierra igual', async (_caso, emisor) => {
    await conProveedor(emisor());
    const respuesta = await cerrar();
    expect(respuesta.status).toBe(200);
    await expect(respuesta.json()).resolves.toEqual({ urlCierreProveedor: null });
    expect((await consultar()).status).toBe(401);
  });

  it('sin sesión, o repetido, no falla', async () => {
    await conProveedor(sinCierre.emisor);
    for (const headers of [{ origin: URL_WEB }, cabeceras, cabeceras]) {
      expect((await cerrar(headers)).status).toBe(200);
    }
  });

  it('desde otro origen no cierra nada', async () => {
    await conProveedor(sinCierre.emisor);
    const respuesta = await cerrar({ ...cabeceras, origin: 'http://otro.example' });
    expect(respuesta.status).toBe(403);
    expect((await consultar()).status).toBe(200);
  });

  it('sin poder invalidarla, no da la sesión por cerrada', async () => {
    await conProveedor(sinCierre.emisor);
    jest.spyOn(api.almacen, 'borrar').mockRejectedValue(new Error('caído'));
    const respuesta = await cerrar();
    expect(respuesta.status).toBe(503);
    expect(respuesta.headers.getSetCookie()).toEqual([]);
  });
});
