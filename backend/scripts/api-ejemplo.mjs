// «npm run api:ejemplo»: atiende las operaciones de «openapi.json» con sus ejemplos, sin base de datos ni sesión.
// «?variante=<nombre>» elige otro caso. Solo para trabajar en local: permite cualquier origen, con las
// cookies que la web envía.
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const leer = (ruta) => JSON.parse(readFileSync(new URL(`../openapi/${ruta}`, import.meta.url), 'utf8'));
const COMUNES = ['sesion-requerida', 'acceso-no-autorizado', 'servicio-no-disponible'];

const rutas = Object.entries(leer('openapi.json').paths).flatMap(([ruta, metodos]) =>
  Object.entries(metodos).map(([metodo, operacion]) => ({
    metodo: metodo.toUpperCase(),
    patron: new RegExp(`^${ruta.replace(/\{\w+\}/g, '[^/]+')}$`),
    operacion,
  })),
);

function enviar(respuesta, estado, cuerpo) {
  respuesta.writeHead(estado, { 'content-type': 'application/json; charset=utf-8' });
  respuesta.end(JSON.stringify(cuerpo));
}

function atender(peticion, respuesta) {
  // Con credenciales el navegador no admite «*»: se devuelve el origen que pide.
  const { origin } = peticion.headers;
  respuesta.setHeader('access-control-allow-origin', origin ?? '*');
  if (origin) {
    respuesta.setHeader('access-control-allow-credentials', 'true');
    respuesta.setHeader('vary', 'origin');
  }
  if (peticion.method === 'OPTIONS') {
    respuesta.writeHead(204, {
      'access-control-allow-methods': 'GET, POST',
      'access-control-allow-headers': 'content-type',
    });
    return respuesta.end();
  }
  const url = new URL(peticion.url, 'http://localhost');
  const ruta = rutas.find((r) => r.metodo === peticion.method && r.patron.test(url.pathname));
  const variante = url.searchParams.get('variante') ?? 'ok';
  const variantes = ruta?.operacion['x-variantes'] ?? {};
  // Solo los nombres declarados llegan a armar el nombre del archivo.
  if (!Object.hasOwn(variantes, variante)) return enviar(respuesta, 404, { codigo: 'no-existe' });

  const id = ruta.operacion.operationId;
  const estado = variantes[variante];
  const archivo = COMUNES.includes(variante) ? `error.${variante}` : `${id}.${variante}`;
  const ejemplo = leer(`ejemplos/${archivo}.json`);
  if (estado !== 200) return enviar(respuesta, estado, ejemplo);

  const contenido = ruta.operacion.responses[200].content;
  if (contenido['text/event-stream']) {
    respuesta.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    for (const evento of ejemplo)
      respuesta.write(`event: actualizacion\ndata: ${JSON.stringify(evento)}\n\n`);
    return undefined; // Queda abierto hasta que la web cierre.
  }
  if (contenido['application/octet-stream']) {
    respuesta.writeHead(200, {
      'content-type': ejemplo.tipo,
      'content-disposition': `attachment; filename="${ejemplo.nombre}"`,
      'access-control-expose-headers': 'content-disposition',
    });
    return respuesta.end(ejemplo.contenido);
  }
  return enviar(respuesta, 200, ejemplo);
}

const entorno = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(entorno)) process.loadEnvFile(entorno);

const servidor = createServer(atender);
servidor.listen(Number(process.env.PUERTO_API || 3000), () => {
  console.log(`API de ejemplo en http://localhost:${servidor.address().port}`);
});
