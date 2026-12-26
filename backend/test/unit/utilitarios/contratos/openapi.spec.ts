import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { documentoOpenApi } from '../../../../src/utilitarios/contratos/openapi';
import { OPERACIONES } from '../../../../src/utilitarios/contratos/rutas';

// «openapi.json» está versionado: si un contrato cambia y no se regenera, esto falla (FR-017).
const VERSIONADO: unknown = JSON.parse(
  readFileSync(join(__dirname, '..', '..', '..', '..', 'openapi', 'openapi.json'), 'utf8'),
);

it('el documento versionado es el que sale de los contratos («npm run openapi:generar --workspace backend»)', () => {
  expect(VERSIONADO).toEqual(JSON.parse(JSON.stringify(documentoOpenApi())));
});

it('describe cada operación con su respuesta, sus errores y sus variantes de ejemplo', () => {
  const documento = documentoOpenApi();
  for (const operacion of OPERACIONES) {
    const descrita = documento.paths[operacion.ruta][operacion.metodo];
    expect(descrita.operationId).toBe(operacion.id);
    expect(Object.keys(descrita['x-variantes'])).toEqual(Object.keys(operacion.variantes));
    const estados = new Set(Object.values(operacion.variantes).map((v) => String(v.estado)));
    expect(new Set(Object.keys(descrita.responses))).toEqual(estados);
  }
});

it('declara los parámetros de ruta y de consulta, y el cuerpo', () => {
  const { paths } = documentoOpenApi();
  const nombres = (ruta: string) => paths[ruta].get.parameters?.map((p) => [p.in, p.name, p.required]);
  expect(nombres('/api/auditoria/expedientes/{codigo}')).toEqual([['path', 'codigo', true]]);
  expect(nombres('/api/reportes/trimestral/archivo')).toEqual([
    ['query', 'periodo', true],
    ['query', 'formato', true],
  ]);
  expect(nombres('/api/tablero/filtrado')?.every(([, , obligatorio]) => obligatorio === false)).toBe(true);
  expect(paths['/api/alertas/{codigo}/gestion'].post.requestBody).toBeDefined();
});
