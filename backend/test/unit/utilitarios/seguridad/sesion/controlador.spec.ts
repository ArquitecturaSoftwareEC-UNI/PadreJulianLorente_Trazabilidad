import { Logger } from '@nestjs/common';
import { Sesion } from '../../../../../src/utilitarios/contratos/sesion';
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
