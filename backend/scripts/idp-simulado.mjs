// Proveedor de identidad SIMULADO (specs/004-acceso-privacidad, research R-08): cuentas ficticias y sin contraseñas,
// solo para «npm run dev» y las pruebas. No entra en la imagen y solo habla «http», que la configuración rechaza fuera
// de «local». «fallo=firma|destinatario|nonce|emisor|vencido» en la petición de ingreso provoca una credencial mala.
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const entorno = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(entorno)) process.loadEnvFile(entorno);

const ATRIBUTO_ROL = process.env.OIDC_ATRIBUTO_ROL || 'groups';
const ATRIBUTO_CUENTA = process.env.OIDC_ATRIBUTO_CUENTA || 'preferred_username';
const CUENTAS = {
  'jefatura.ficticia': ['Jefatura Ficticia', process.env.OIDC_VALOR_JEFE || 'jefatura-desarrollo'],
  'pmo.ficticia': ['PMO Ficticia', process.env.OIDC_VALOR_PMO || 'pmo'],
  'desarrollo.ficticio': ['Desarrollo Ficticio', 'desarrollo'],
};
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const LLAVE = { ...publicKey.export({ format: 'jwk' }), kid: 'simulada', alg: 'RS256', use: 'sig' };
/** Código de ingreso → lo pedido; cada uno sirve una vez. */
const codigos = new Map();
let emisor;

const base64 = (valor) => Buffer.from(JSON.stringify(valor)).toString('base64url');

/** «a.b» → { a: { b: valor } }. */
const anidar = (ruta, valor) =>
  ruta.split('.').reduceRight((interior, parte) => ({ [parte]: interior }), valor);

function credencial({ cuenta, cliente, nonce, fallo }) {
  const [nombre, rol] = CUENTAS[cuenta];
  const ahora = Math.floor(Date.now() / 1000);
  const datos = {
    iss: fallo === 'emisor' ? 'http://otro-proveedor.example' : emisor,
    aud: fallo === 'destinatario' ? 'otra-aplicacion' : cliente,
    sub: cuenta,
    nonce: fallo === 'nonce' ? 'no-es-el-pedido' : nonce,
    iat: fallo === 'vencido' ? ahora - 7200 : ahora,
    exp: fallo === 'vencido' ? ahora - 3600 : ahora + 300,
    name: nombre,
    ...anidar(ATRIBUTO_CUENTA, cuenta),
    ...anidar(ATRIBUTO_ROL, [rol]),
  };
  const firmado = `${base64({ alg: 'RS256', kid: 'simulada', typ: 'JWT' })}.${base64(datos)}`;
  const firma = sign('RSA-SHA256', Buffer.from(fallo === 'firma' ? `${firmado}x` : firmado), privateKey);
  return `${firmado}.${firma.toString('base64url')}`;
}

function enviar(respuesta, estado, cuerpo, tipo = 'application/json') {
  respuesta.writeHead(estado, { 'content-type': `${tipo}; charset=utf-8`, 'cache-control': 'no-store' });
  respuesta.end(tipo === 'application/json' ? JSON.stringify(cuerpo) : cuerpo);
}

function redirigir(respuesta, destino) {
  respuesta.writeHead(302, { location: destino.toString() });
  respuesta.end();
}

function autorizar(url, respuesta) {
  const pedido = Object.fromEntries(url.searchParams);
  if (!pedido.redirect_uri || !pedido.client_id || !pedido.code_challenge) {
    return enviar(respuesta, 400, { error: 'invalid_request' });
  }
  if (!Object.hasOwn(CUENTAS, pedido.cuenta ?? '')) {
    const enlaces = Object.entries(CUENTAS).map(([cuenta, [nombre]]) => {
      const eleccion = new URL(url);
      eleccion.searchParams.set('cuenta', cuenta);
      return `<li><a href="${eleccion.pathname}${eleccion.search.replaceAll('&', '&amp;')}">${nombre} (${cuenta})</a></li>`;
    });
    const pagina = `<!doctype html><meta charset="utf-8"><title>Proveedor simulado</title><h1>Proveedor de identidad simulado</h1><p>Cuentas ficticias, solo para pruebas.</p><ul>${enlaces.join('')}</ul>`;
    return enviar(respuesta, 200, pagina, 'text/html');
  }
  const codigo = randomBytes(24).toString('base64url');
  codigos.set(codigo, pedido);
  const destino = new URL(pedido.redirect_uri);
  destino.searchParams.set('code', codigo);
  if (pedido.state) destino.searchParams.set('state', pedido.state);
  return redirigir(respuesta, destino);
}

async function canjear(peticion, respuesta) {
  let cuerpo = '';
  for await (const trozo of peticion) cuerpo += trozo;
  const enviado = new URLSearchParams(cuerpo);
  const pedido = codigos.get(enviado.get('code'));
  codigos.delete(enviado.get('code'));
  const reto = createHash('sha256')
    .update(enviado.get('code_verifier') ?? '')
    .digest('base64url');
  if (
    !pedido ||
    enviado.get('grant_type') !== 'authorization_code' ||
    enviado.get('redirect_uri') !== pedido.redirect_uri ||
    reto !== pedido.code_challenge
  ) {
    return enviar(respuesta, 400, { error: 'invalid_grant' });
  }
  const id_token = credencial({ ...pedido, cliente: pedido.client_id });
  return enviar(respuesta, 200, {
    access_token: 'ficha-ficticia',
    token_type: 'Bearer',
    expires_in: 300,
    id_token,
  });
}

function atender(peticion, respuesta) {
  const url = new URL(peticion.url, emisor);
  switch (url.pathname) {
    case '/.well-known/openid-configuration':
      return enviar(respuesta, 200, {
        issuer: emisor,
        authorization_endpoint: `${emisor}/autorizar`,
        token_endpoint: `${emisor}/token`,
        jwks_uri: `${emisor}/llaves`,
        ...(!process.env.IDP_SIN_CIERRE && { end_session_endpoint: `${emisor}/cierre` }),
        response_types_supported: ['code'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
        code_challenge_methods_supported: ['S256'],
      });
    case '/llaves':
      return enviar(respuesta, 200, { keys: [LLAVE] });
    case '/autorizar':
      return autorizar(url, respuesta);
    case '/token':
      if (peticion.method === 'POST') return canjear(peticion, respuesta);
      break;
    case '/cierre': {
      const vuelta = url.searchParams.get('post_logout_redirect_uri');
      if (vuelta && URL.canParse(vuelta)) return redirigir(respuesta, new URL(vuelta));
      return enviar(respuesta, 200, 'Sesión cerrada.', 'text/plain');
    }
  }
  return enviar(respuesta, 404, { error: 'not_found' });
}

const configurado = URL.parse(process.env.OIDC_EMISOR ?? '')?.port;
const servidor = createServer(atender);
servidor.listen(Number(process.env.IDP_PUERTO || configurado || 9000), () => {
  emisor = `http://localhost:${servidor.address().port}`;
  console.log(`Proveedor de identidad simulado en ${emisor}`);
});
