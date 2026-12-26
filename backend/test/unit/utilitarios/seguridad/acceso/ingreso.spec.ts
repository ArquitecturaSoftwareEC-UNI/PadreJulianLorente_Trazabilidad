import { huella } from '../../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import { cabeceraDeCookie, nombreDeCookie } from '../../../../../src/utilitarios/seguridad/sesion/cookies';
import {
  type Aplicacion,
  configuracionDeAcceso,
  cookiesDe,
  crearAplicacion,
  ingresar,
  parDe,
  URL_RETORNO,
  URL_WEB,
} from '../apoyo-acceso';
import { arrancarProveedor, type Proveedor } from '../apoyo-idp';

// Spec 004, historia 1 (CU-03, RF-030): flujo completo contra el proveedor simulado.
let proveedor: Proveedor;
let api: Aplicacion;

beforeAll(async () => {
  proveedor = await arrancarProveedor();
}, 30_000);
beforeEach(async () => {
  api = await crearAplicacion(configuracionDeAcceso(proveedor.emisor));
});
afterEach(async () => {
  jest.restoreAllMocks();
  await api.cerrar();
});
afterAll(() => proveedor.parar());

const usuario = (cuenta: string) => api.repositorio.repositorios.usuarios.buscar(cuenta);
const destino = (respuesta: Response) => {
  expect(respuesta.status).toBe(302);
  return respuesta.headers.get('location');
};
const sesionDe = async (respuesta: Response) => {
  const linea = cookiesDe(respuesta).get('sesion');
  return linea ? api.almacen.leer(huella(parDe(linea).split('=')[1])) : null;
};
const sinSesion = (respuesta: Response) => expect(cookiesDe(respuesta).has('sesion')).toBe(false);

it.each([
  ['jefatura.ficticia', 'Jefe de Desarrollo', 'Jefatura Ficticia'],
  ['pmo.ficticia', 'PMO', 'PMO Ficticia'],
])('%s ingresa y vuelve a la web con su sesión', async (cuenta, rol, nombre) => {
  const { respuesta } = await ingresar(api.base, cuenta);
  expect(destino(respuesta)).toBe(URL_WEB);
  await expect(sesionDe(respuesta)).resolves.toMatchObject({
    usuarioInstitucional: cuenta,
    rolAutorizado: rol,
    nombre,
  });
  await expect(usuario(cuenta)).resolves.toMatchObject({ rolAutorizado: rol });
});

it('un desarrollador no obtiene sesión ni queda registrado', async () => {
  const crear = jest.spyOn(api.almacen, 'crear');
  const { respuesta } = await ingresar(api.base, 'desarrollo.ficticio');
  expect(destino(respuesta)).toBe(`${URL_WEB}?acceso=no-autorizado`);
  sinSesion(respuesta);
  expect(crear).not.toHaveBeenCalled();
  await expect(usuario('desarrollo.ficticio')).resolves.toBeNull();
});

it('pide al proveedor identificarse de nuevo, con código, PKCE, «state» y «nonce»', async () => {
  const { peticion } = await ingresar(api.base, 'pmo.ficticia');
  const parametros = Object.fromEntries(peticion.searchParams);
  expect(parametros).toMatchObject({
    response_type: 'code',
    client_id: 'trazabilidad-web',
    redirect_uri: URL_RETORNO,
    prompt: 'login',
    code_challenge_method: 'S256',
    scope: 'openid profile',
  });
  for (const nombre of ['state', 'nonce', 'code_challenge']) expect(parametros[nombre]).toBeTruthy();
});

it('conserva los filtros del usuario y actualiza su rol', async () => {
  await api.repositorio.repositorios.usuarios.guardar({
    usuarioInstitucional: 'pmo.ficticia',
    rolAutorizado: 'Jefe de Desarrollo',
    filtrosCombinadosActivos: '{"modulo":"SWI"}',
  });
  await ingresar(api.base, 'pmo.ficticia');
  await expect(usuario('pmo.ficticia')).resolves.toMatchObject({
    rolAutorizado: 'PMO',
    filtrosCombinadosActivos: '{"modulo":"SWI"}',
  });
});

it('rechaza un retorno repetido', async () => {
  const { retorno, cookieIngreso } = await ingresar(api.base, 'pmo.ficticia');
  const repetido = await fetch(retorno, { redirect: 'manual', headers: { cookie: cookieIngreso } });
  expect(destino(repetido)).toBe(`${URL_WEB}?acceso=rechazado`);
  sinSesion(repetido);
});

it.each([
  ['un «state» alterado', (url: URL) => url.searchParams.set('state', 'otro'), true],
  ['un código alterado', (url: URL) => url.searchParams.set('code', 'otro'), true],
  ['una respuesta sin código', (url: URL) => url.searchParams.delete('code'), true],
  ['un error del proveedor', (url: URL) => url.searchParams.set('error', 'access_denied'), true],
  ['un retorno sin la cookie de ingreso', () => undefined, false],
])('rechaza %s', async (_caso, alterar, conCookie) => {
  const inicio = await fetch(`${api.base}/api/acceso/inicio`, { redirect: 'manual' });
  const elegida = new URL(inicio.headers.get('location')!);
  elegida.searchParams.set('cuenta', 'pmo.ficticia');
  const autorizado = await fetch(elegida, { redirect: 'manual' });
  const retorno = new URL(autorizado.headers.get('location')!);
  alterar(retorno);
  const headers: Record<string, string> = conCookie
    ? { cookie: parDe(cookiesDe(inicio).get('ingreso')!) }
    : {};
  const respuesta = await fetch(`${api.base}${retorno.pathname}${retorno.search}`, {
    redirect: 'manual',
    headers,
  });
  expect(destino(respuesta)).toBe(`${URL_WEB}?acceso=rechazado`);
  sinSesion(respuesta);
  await expect(usuario('pmo.ficticia')).resolves.toBeNull();
});

it.each(['emisor', 'firma', 'destinatario', 'nonce', 'vencido'])(
  'rechaza una credencial con fallo de %s',
  async (fallo) => {
    const { respuesta } = await ingresar(api.base, 'pmo.ficticia', { fallo });
    expect(destino(respuesta)).toBe(`${URL_WEB}?acceso=rechazado`);
    sinSesion(respuesta);
    await expect(usuario('pmo.ficticia')).resolves.toBeNull();
  },
);

it('rechaza una credencial sin el atributo de la cuenta', async () => {
  await api.cerrar();
  const configuracion = configuracionDeAcceso(proveedor.emisor);
  api = await crearAplicacion({
    ...configuracion,
    acceso: { ...configuracion.acceso!, atributoCuenta: 'no-existe' },
  });
  const { respuesta } = await ingresar(api.base, 'pmo.ficticia');
  expect(destino(respuesta)).toBe(`${URL_WEB}?acceso=rechazado`);
});

it.each([
  ['las sesiones', () => jest.spyOn(api.almacen, 'crear').mockRejectedValue(new Error('caído'))],
  [
    'el almacenamiento',
    () => jest.spyOn(api.repositorio, 'enTransaccion').mockRejectedValue(new Error('caído')),
  ],
])('sin %s responde «no disponible», sin sesión', async (_caso, romper) => {
  romper();
  const { respuesta } = await ingresar(api.base, 'pmo.ficticia');
  expect(destino(respuesta)).toBe(`${URL_WEB}?acceso=no-disponible`);
  sinSesion(respuesta);
});

it('sin poder guardar el ingreso, no envía al proveedor', async () => {
  jest.spyOn(api.almacen, 'guardarIngreso').mockRejectedValue(new Error('caído'));
  const inicio = await fetch(`${api.base}/api/acceso/inicio`, { redirect: 'manual' });
  expect(destino(inicio)).toBe(`${URL_WEB}?acceso=no-disponible`);
});

it('con el proveedor caído avisa que no está disponible, y se recupera solo', async () => {
  const otro = await arrancarProveedor();
  const puerto = new URL(otro.emisor).port;
  otro.parar();
  await api.cerrar();
  api = await crearAplicacion(configuracionDeAcceso(otro.emisor));

  const caido = await fetch(`${api.base}/api/acceso/inicio`, { redirect: 'manual' });
  expect(destino(caido)).toBe(`${URL_WEB}?acceso=no-disponible`);

  const vuelto = await arrancarProveedor({ IDP_PUERTO: puerto });
  const { respuesta } = await ingresar(api.base, 'pmo.ficticia');
  expect(destino(respuesta)).toBe(URL_WEB);
  vuelto.parar();
}, 30_000);

it('si el proveedor cae entre la petición y el retorno, avisa que no está disponible', async () => {
  const otro = await arrancarProveedor();
  await api.cerrar();
  api = await crearAplicacion(configuracionDeAcceso(otro.emisor));
  const inicio = await fetch(`${api.base}/api/acceso/inicio`, { redirect: 'manual' });
  const elegida = new URL(inicio.headers.get('location')!);
  elegida.searchParams.set('cuenta', 'pmo.ficticia');
  const autorizado = await fetch(elegida, { redirect: 'manual' });
  const { pathname, search } = new URL(autorizado.headers.get('location')!);
  otro.parar();
  await new Promise((listo) => setTimeout(listo, 300));

  const respuesta = await fetch(`${api.base}${pathname}${search}`, {
    redirect: 'manual',
    headers: { cookie: parDe(cookiesDe(inicio).get('ingreso')!) },
  });
  expect(destino(respuesta)).toBe(`${URL_WEB}?acceso=no-disponible`);
  sinSesion(respuesta);
}, 30_000);

it('fuera de «local» no habla con un proveedor sin cifrar', async () => {
  await api.cerrar();
  api = await crearAplicacion(configuracionDeAcceso(proveedor.emisor, { ENTORNO: 'pruebas' }));
  const inicio = await fetch(`${api.base}/api/acceso/inicio`, { redirect: 'manual' });
  expect(destino(inicio)).toBe(`${URL_WEB}?acceso=no-disponible`);
});

it('las cookies son HttpOnly y SameSite=Lax; la de sesión, sin dominio ni duración', async () => {
  const inicio = await fetch(`${api.base}/api/acceso/inicio`, { redirect: 'manual' });
  expect(cookiesDe(inicio).get('ingreso')).toMatch(
    /^ingreso=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=300$/,
  );
  const { respuesta, cookieIngreso } = await ingresar(api.base, 'pmo.ficticia');
  const cookies = cookiesDe(respuesta);
  expect(cookies.get('sesion')).toMatch(/^sesion=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax$/);
  // La del ingreso ya se usó: se retira.
  expect(cookies.get('ingreso')).toContain('Max-Age=0');
  expect(cookieIngreso).not.toBe(parDe(cookies.get('sesion')!));
});

it('fuera de «local» las cookies llevan «__Host-» y Secure', () => {
  expect(nombreDeCookie('sesion', false)).toBe('__Host-sesion');
  expect(nombreDeCookie('sesion', true)).toBe('sesion');
  expect(cabeceraDeCookie('sesion', 'valor', { local: false })).toBe(
    '__Host-sesion=valor; Path=/; HttpOnly; SameSite=Lax; Secure',
  );
});
