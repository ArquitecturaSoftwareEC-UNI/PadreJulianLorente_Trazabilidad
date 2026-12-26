// Arma el documento OpenAPI desde los esquemas: es la única definición de la API (research R-06).
import { z } from 'zod';
import { RespuestaError } from './comun';
import { type Operacion, OPERACIONES } from './rutas';

interface Parametro {
  name: string;
  in: 'path' | 'query';
  required: boolean;
  schema: unknown;
}

interface OperacionDescrita {
  operationId: string;
  summary: string;
  parameters?: Parametro[];
  requestBody?: unknown;
  responses: Record<string, unknown>;
  /** Variante de ejemplo → estado HTTP; lo lee el servidor de ejemplo. */
  'x-variantes': Record<string, number>;
}

export interface DocumentoOpenApi {
  openapi: string;
  info: { title: string; version: string };
  paths: Record<string, Record<string, OperacionDescrita>>;
}

/** Sin «$schema»: el documento ya declara su versión. */
function esquema(definicion: z.ZodType, io: 'input' | 'output' = 'output'): Record<string, unknown> {
  const resultado: Record<string, unknown> = z.toJSONSchema(definicion, {
    io,
    // Zod anota el mayor entero representable en cada entero: es ruido, no una regla del contrato.
    override: ({ jsonSchema }) => {
      if (jsonSchema.maximum === Number.MAX_SAFE_INTEGER) delete jsonSchema.maximum;
    },
  });
  delete resultado.$schema;
  return resultado;
}

const json = (contenido: unknown) => ({ 'application/json': { schema: contenido } });

function contenidoValido({ tipo, respuesta }: Operacion) {
  if (tipo === 'archivo') {
    return { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } };
  }
  // En un flujo, el esquema es el de cada evento, no el de la lista del ejemplo.
  if (tipo === 'eventos') {
    return { 'text/event-stream': { schema: esquema((respuesta as z.ZodArray<z.ZodType>).element) } };
  }
  return json(esquema(respuesta));
}

function parametros({ ruta, consulta }: Operacion): Parametro[] {
  const deRuta = [...ruta.matchAll(/\{(\w+)\}/g)].map(([, name]): Parametro => {
    return { name, in: 'path', required: true, schema: { type: 'string' } };
  });
  if (!consulta) return deRuta;
  const { properties = {}, required = [] } = esquema(consulta, 'input') as {
    properties?: Record<string, unknown>;
    required?: string[];
  };
  const deConsulta = Object.entries(properties).map(([name, schema]): Parametro => {
    return { name, in: 'query', required: required.includes(name), schema };
  });
  return [...deRuta, ...deConsulta];
}

function describir(operacion: Operacion): OperacionDescrita {
  const variantes = Object.entries(operacion.variantes);
  const responses: Record<string, unknown> = {};
  for (const [, { estado, codigo }] of variantes) {
    if (codigo === undefined) {
      responses[estado] = { description: 'Respuesta válida', content: contenidoValido(operacion) };
      continue;
    }
    const previos = (responses[estado] as { description: string } | undefined)?.description;
    responses[estado] = {
      description: previos ? `${previos}, ${codigo}` : codigo,
      content: json(esquema(RespuestaError)),
    };
  }
  const lista = parametros(operacion);
  return {
    operationId: operacion.id,
    summary: `Lo implementa el spec ${operacion.implementa}`,
    ...(lista.length > 0 && { parameters: lista }),
    ...(operacion.cuerpo && {
      requestBody: { required: true, content: json(esquema(operacion.cuerpo, 'input')) },
    }),
    responses,
    'x-variantes': Object.fromEntries(variantes.map(([nombre, { estado }]) => [nombre, estado])),
  };
}

export function documentoOpenApi(): DocumentoOpenApi {
  const paths: DocumentoOpenApi['paths'] = {};
  for (const operacion of OPERACIONES) {
    (paths[operacion.ruta] ??= {})[operacion.metodo] = describir(operacion);
  }
  return { openapi: '3.1.0', info: { title: 'Trazabilidad TI: API de la web', version: '1.0.0' }, paths };
}
