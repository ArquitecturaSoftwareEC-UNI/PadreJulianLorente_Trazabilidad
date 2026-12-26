import { BadRequestException, Controller, Get, HttpException, Logger, Post } from '@nestjs/common';
import { EstadoControlador } from '../../../../../src/estado.controlador';
import { huella } from '../../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import {
  SesionActual,
  type SesionDeGestion,
} from '../../../../../src/utilitarios/seguridad/sesion/decoradores';
import { type Aplicacion, configuracionDeAcceso, crearAplicacion, URL_WEB } from '../apoyo-acceso';
import { reloj, sesionNueva } from './contrato-almacen';

// Spec 004, historia 3: toda ruta exige sesión sin escribir nada (FR-008, FR-009, FR-014, FR-016).
const SECRETO = 'detalle-interno-ficticio';
let ultima: SesionDeGestion | undefined;

/** Como la escribiría un lote: sin ninguna marca. */
@Controller('api/prueba')
class ControladorDePrueba {
  @Get()
  ver(@SesionActual() sesion: SesionDeGestion) {
    ultima = sesion;
    const { usuarioInstitucional, nombre, rolAutorizado } = sesion;
    return { usuarioInstitucional, nombre, rolAutorizado };
  }

  @Post()
  cambiar() {
    return { cambiado: true };
  }

  @Get('fallo')
  fallar() {
    throw new TypeError(SECRETO);
  }

  @Get('validacion')
  validar() {
    throw new BadRequestException(SECRETO);
  }

  @Get('codigo')
  conCodigo() {
    throw new HttpException({ codigo: 'alerta-no-encontrada', detalle: SECRETO }, 404);
  }
}

const tiempo = reloj();
let api: Aplicacion;
let avisos: string[];

beforeEach(async () => {
  api = await crearAplicacion(configuracionDeAcceso('http://localhost:1'), {
    controladores: [ControladorDePrueba, EstadoControlador],
    ahora: tiempo.ahora,
  });
  ultima = undefined;
  avisos = [];
  for (const nivel of ['log', 'warn', 'error'] as const) {
    jest
      .spyOn(Logger.prototype, nivel)
      .mockImplementation((...textos: unknown[]) => void avisos.push(String(textos[0])));
  }
});
afterEach(async () => {
  jest.restoreAllMocks();
  await api.cerrar();
});

async function abrirSesion(rolAutorizado = 'Jefe de Desarrollo'): Promise<string> {
  const valor = `navegador-${Math.random()}`;
  await api.almacen.crear(huella(valor), { ...sesionNueva(tiempo.ahora()), rolAutorizado });
  return valor;
}

async function pedir(ruta: string, { valor, ...opciones }: RequestInit & { valor?: string } = {}) {
  const headers = new Headers(opciones.headers);
  if (valor) headers.set('cookie', `sesion=${valor}`);
  const respuesta = await fetch(`${api.base}${ruta}`, { ...opciones, headers });
  const texto = await respuesta.text();
  expect(texto).not.toContain(SECRETO);
  return { estado: respuesta.status, cuerpo: JSON.parse(texto) as unknown };
}

const sinSesion = { estado: 401, cuerpo: { codigo: 'sesion-requerida' } };
const noAutorizado = { estado: 403, cuerpo: { codigo: 'acceso-no-autorizado' } };
const noDisponible = { estado: 503, cuerpo: { codigo: 'servicio-no-disponible' } };

it.each([
  ['sin cookie', undefined],
  ['con una cookie desconocida', 'inventada'],
])('%s responde «sesión requerida» y lo registra', async (_caso, valor) => {
  await expect(pedir('/api/prueba', { valor })).resolves.toEqual(sinSesion);
  expect(ultima).toBeUndefined();
  expect(avisos).toHaveLength(1);
});

it('con la sesión vencida responde «sesión requerida» y lo registra', async () => {
  const valor = await abrirSesion();
  tiempo.avanzar(30 * 60_000);
  await expect(pedir('/api/prueba', { valor })).resolves.toEqual(sinSesion);
  expect(avisos).toHaveLength(1);
});

it('entrega a la ruta la cuenta, el nombre y el rol de la sesión', async () => {
  const valor = await abrirSesion('PMO');
  await expect(pedir('/api/prueba', { valor })).resolves.toEqual({
    estado: 200,
    cuerpo: { usuarioInstitucional: 'jefatura.ficticia', nombre: 'Jefatura Ficticia', rolAutorizado: 'PMO' },
  });
});

it('un rol guardado que no está autorizado no entra', async () => {
  const valor = await abrirSesion('Desarrollador');
  await expect(pedir('/api/prueba', { valor })).resolves.toEqual(noAutorizado);
});

it.each([
  ['sin «Origin»', {}],
  ['con otro origen', { origin: 'http://otro.example' }],
  ['con un origen que solo empieza igual', { origin: `${URL_WEB}1` }],
])('un POST %s se rechaza aunque lleve la sesión', async (_caso, headers: Record<string, string>) => {
  const valor = await abrirSesion();
  await expect(pedir('/api/prueba', { method: 'POST', valor, headers })).resolves.toEqual(noAutorizado);
});

it('un POST desde la web se atiende', async () => {
  const valor = await abrirSesion();
  const respuesta = await pedir('/api/prueba', { method: 'POST', valor, headers: { origin: URL_WEB } });
  expect(respuesta).toEqual({ estado: 201, cuerpo: { cambiado: true } });
});

it('sin poder comprobar la sesión no entrega datos', async () => {
  const valor = await abrirSesion();
  jest.spyOn(api.almacen, 'leer').mockRejectedValue(new Error(SECRETO));
  await expect(pedir('/api/prueba', { valor })).resolves.toEqual(noDisponible);
  expect(ultima).toBeUndefined();
  expect(avisos.join()).not.toContain(SECRETO);
});

it('«/estado» sigue siendo público', async () => {
  await expect(pedir('/estado')).resolves.toEqual({ estado: 200, cuerpo: { estado: 'operativo' } });
});

it.each([
  ['un fallo inesperado', '/api/prueba/fallo', 503, 'servicio-no-disponible'],
  ['un error de validación', '/api/prueba/validacion', 400, 'solicitud-invalida'],
  ['un código acordado', '/api/prueba/codigo', 404, 'alerta-no-encontrada'],
  ['una ruta que no existe', '/api/nada', 404, 'solicitud-invalida'],
])('%s responde solo un código', async (_caso, ruta, estado, codigo) => {
  const valor = await abrirSesion();
  await expect(pedir(ruta, { valor })).resolves.toEqual({ estado, cuerpo: { codigo } });
  expect(avisos.join()).not.toContain(SECRETO);
});

it('del fallo inesperado registra solo la clase y la ruta declarada', async () => {
  const valor = await abrirSesion();
  await pedir('/api/prueba/fallo?consulta=dato-ficticio', { valor });
  expect(avisos).toEqual(['Fallo inesperado (TypeError) en /api/prueba/fallo']);
});

it('un cuerpo que no es JSON responde solo un código y no se registra', async () => {
  const valor = await abrirSesion();
  const consola = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const respuesta = await pedir('/api/prueba', {
    method: 'POST',
    valor,
    headers: { origin: URL_WEB, 'content-type': 'application/json' },
    body: `{"nota": "${SECRETO}`,
  });
  expect(respuesta).toEqual({ estado: 400, cuerpo: { codigo: 'solicitud-invalida' } });
  expect(consola).not.toHaveBeenCalled();
  expect(avisos.join()).not.toContain(SECRETO);
});

it('la sesión entregada sabe si sigue vigente y autorizada', async () => {
  const valor = await abrirSesion();
  await pedir('/api/prueba', { valor });
  const sesion = ultima!;
  await expect(sesion.vigenteYAutorizada()).resolves.toBe(true);

  await api.almacen.crear(huella(valor), { ...sesionNueva(tiempo.ahora()), rolAutorizado: 'Desarrollador' });
  await expect(sesion.vigenteYAutorizada()).resolves.toBe(false);

  await api.almacen.crear(huella(valor), sesionNueva(tiempo.ahora()));
  tiempo.avanzar(30 * 60_000);
  await expect(sesion.vigenteYAutorizada()).resolves.toBe(false);

  await api.almacen.crear(huella(valor), sesionNueva(tiempo.ahora()));
  await api.almacen.borrar(huella(valor));
  await expect(sesion.vigenteYAutorizada()).resolves.toBe(false);
});

it('si no se puede comprobar, la sesión entregada no se da por vigente', async () => {
  const valor = await abrirSesion();
  await pedir('/api/prueba', { valor });
  jest.spyOn(api.almacen, 'leer').mockRejectedValue(new Error('caído'));
  await expect(ultima!.vigenteYAutorizada()).resolves.toBe(false);
});
