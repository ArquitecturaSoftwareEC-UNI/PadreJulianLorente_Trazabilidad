import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto';
import { arrancarProveedor, type Proveedor, VALOR_JEFE, VALOR_PMO } from '../apoyo-idp';

// research R-08: proveedor de identidad simulado, con cuentas ficticias y fallos provocables.
const RETORNO = 'http://localhost:3000/api/acceso/retorno';

let proveedor: Proveedor;
let descubrimiento: Record<string, string>;

beforeAll(async () => {
  proveedor = await arrancarProveedor();
  const respuesta = await fetch(`${proveedor.emisor}/.well-known/openid-configuration`);
  descubrimiento = (await respuesta.json()) as Record<string, string>;
}, 30_000);
afterAll(() => proveedor.parar());

const verificador = randomBytes(32).toString('base64url');

function direccion(extra: Record<string, string> = {}): string {
  const url = new URL(descubrimiento.authorization_endpoint);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: 'trazabilidad-web',
    redirect_uri: RETORNO,
    state: 'estado',
    nonce: 'unico',
    scope: 'openid',
    code_challenge: createHash('sha256').update(verificador).digest('base64url'),
    code_challenge_method: 'S256',
    ...extra,
  }).toString();
  return url.toString();
}

async function codigoDe(extra: Record<string, string>): Promise<string> {
  const respuesta = await fetch(direccion(extra), { redirect: 'manual' });
  expect(respuesta.status).toBe(302);
  const destino = new URL(respuesta.headers.get('location')!);
  expect(destino.origin + destino.pathname).toBe(RETORNO);
  expect(destino.searchParams.get('state')).toBe('estado');
  return destino.searchParams.get('code')!;
}

const canjear = (code: string, code_verifier = verificador) =>
  fetch(descubrimiento.token_endpoint, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      code_verifier,
      redirect_uri: RETORNO,
      client_id: 'trazabilidad-web',
    }),
  });

async function credencial(extra: Record<string, string>) {
  const respuesta = await canjear(await codigoDe(extra));
  expect(respuesta.status).toBe(200);
  const { id_token: token } = (await respuesta.json()) as { id_token: string };
  const [cabecera, cuerpo, firma] = token.split('.');
  const leer = (parte: string) => JSON.parse(Buffer.from(parte, 'base64url').toString()) as never;
  const { keys } = (await (await fetch(descubrimiento.jwks_uri)).json()) as { keys: object[] };
  const llave = createPublicKey({ key: keys[0] as never, format: 'jwk' });
  return {
    cabecera: leer(cabecera) as Record<string, string>,
    datos: leer(cuerpo) as Record<string, unknown>,
    firmaValida: verify(
      'RSA-SHA256',
      Buffer.from(`${cabecera}.${cuerpo}`),
      llave,
      Buffer.from(firma, 'base64url'),
    ),
  };
}

it('publica su descubrimiento con cierre de sesión propio', () => {
  expect(descubrimiento.issuer).toBe(proveedor.emisor);
  for (const nombre of ['authorization_endpoint', 'token_endpoint', 'jwks_uri', 'end_session_endpoint']) {
    expect(descubrimiento[nombre].startsWith(proveedor.emisor)).toBe(true);
  }
});

it('sin cuenta elegida ofrece las 3 cuentas ficticias', async () => {
  const pagina = await (await fetch(direccion())).text();
  for (const cuenta of ['jefatura.ficticia', 'pmo.ficticia', 'desarrollo.ficticio']) {
    expect(pagina).toContain(cuenta);
  }
});

it.each([
  ['jefatura.ficticia', VALOR_JEFE],
  ['pmo.ficticia', VALOR_PMO],
  ['desarrollo.ficticio', 'desarrollo'],
])('la credencial de %s va firmada con RS256 y lleva su rol', async (cuenta, rol) => {
  const { cabecera, datos, firmaValida } = await credencial({ cuenta });
  expect(cabecera.alg).toBe('RS256');
  expect(firmaValida).toBe(true);
  expect(datos).toMatchObject({
    iss: proveedor.emisor,
    aud: 'trazabilidad-web',
    nonce: 'unico',
    preferred_username: cuenta,
    groups: [rol],
  });
  expect(datos.name).toEqual(expect.any(String));
  expect(datos.exp as number).toBeGreaterThan(Date.now() / 1000);
});

it('un código se canjea una sola vez y solo con su verificador', async () => {
  const codigo = await codigoDe({ cuenta: 'pmo.ficticia' });
  expect((await canjear(codigo)).status).toBe(200);
  expect((await canjear(codigo)).status).toBe(400);
  const otro = await codigoDe({ cuenta: 'pmo.ficticia' });
  expect((await canjear(otro, randomBytes(32).toString('base64url'))).status).toBe(400);
});

it.each([
  ['destinatario', 'aud'],
  ['nonce', 'nonce'],
  ['emisor', 'iss'],
])('puede provocar el fallo «%s»', async (fallo, campo) => {
  const bueno = await credencial({ cuenta: 'pmo.ficticia' });
  const malo = await credencial({ cuenta: 'pmo.ficticia', fallo });
  expect(malo.datos[campo]).not.toBe(bueno.datos[campo]);
});

it('puede provocar una firma inválida y una credencial vencida', async () => {
  expect((await credencial({ cuenta: 'pmo.ficticia', fallo: 'firma' })).firmaValida).toBe(false);
  const { datos } = await credencial({ cuenta: 'pmo.ficticia', fallo: 'vencido' });
  expect(datos.exp as number).toBeLessThan(Date.now() / 1000);
});

it('al cerrar su sesión devuelve a la dirección indicada', async () => {
  const url = new URL(descubrimiento.end_session_endpoint);
  url.searchParams.set('post_logout_redirect_uri', 'http://localhost:3001');
  const respuesta = await fetch(url, { redirect: 'manual' });
  expect(respuesta.status).toBe(302);
  expect(respuesta.headers.get('location')).toBe('http://localhost:3001/');
});

it('puede no publicar cierre de sesión', async () => {
  const sinCierre = await arrancarProveedor({ IDP_SIN_CIERRE: '1' });
  const respuesta = await fetch(`${sinCierre.emisor}/.well-known/openid-configuration`);
  expect(await respuesta.json()).not.toHaveProperty('end_session_endpoint');
  sinCierre.parar();
}, 30_000);
