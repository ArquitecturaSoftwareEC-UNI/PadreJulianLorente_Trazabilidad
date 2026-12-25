import { PrismaClient } from '@prisma/client';
import { sembrar } from '../../../../src/plataformas/postgres/semilla/sembrar';
import { RepositorioConsolidadoPrisma } from '../../../../src/utilitarios/persistencia/prisma/repositorio-prisma';
import type { FiltroExpedientes } from '../../../../src/utilitarios/persistencia/repositorio.puerto';
import { type BaseDePruebas, crearBaseDePruebas } from '../../apoyo/base-de-datos';

// FR-012, RNF-018: se miden los planes de las consultas que «filtrar» emite de verdad, con 5.000 registros.
const TABLAS_GRANDES = ['expediente_trazabilidad', 'tarea_issue', 'hito_etapa'];
/** Los filtros de abajo devuelven como mucho unos 200 de los 5.000 expedientes. */
const MAXIMO_LEIDO = 1000;

type Nodo = {
  'Relation Name'?: string;
  'Actual Rows': number;
  'Actual Loops': number;
  'Rows Removed by Filter'?: number;
  'Rows Removed by Index Recheck'?: number;
  Plans?: Nodo[];
};
type Consulta = { sql: string; parametros: unknown[] };

let base: BaseDePruebas;
let db: PrismaClient<{ log: [{ emit: 'event'; level: 'query' }] }>;
let emitidas: Consulta[] = [];

beforeAll(async () => {
  base = await crearBaseDePruebas();
  await sembrar({ url: base.url, entorno: 'pruebas', volumen: 5000 });
  // Los hitos de volumen, cerrados y repartidos en dos años hasta finales de 2026.
  await base.db.$executeRawUnsafe(`
    UPDATE hito_etapa h SET
      fecha_hora_ingreso = timestamptz '2025-01-01' + o.n * (interval '730 days' / 5000),
      fecha_hora_salida = timestamptz '2025-01-04' + o.n * (interval '730 days' / 5000)
    FROM (
      SELECT h2.id, row_number() OVER (ORDER BY e.codigo_expediente) - 1 AS n
      FROM hito_etapa h2 JOIN expediente_trazabilidad e ON e.id = h2.expediente_id
      WHERE e.codigo_expediente LIKE 'EXP-V%'
    ) o
    WHERE h.id = o.id`);
  // VACUUM: sin las entradas muertas que deja la actualización en los índices.
  await base.db.$executeRawUnsafe('VACUUM ANALYZE');
  db = new PrismaClient({ datasourceUrl: base.url, log: [{ emit: 'event', level: 'query' }] });
  db.$on('query', ({ query, params }) => {
    if (query.startsWith('SELECT'))
      emitidas.push({ sql: query, parametros: JSON.parse(params) as unknown[] });
  });
}, 600_000);
afterAll(async () => {
  await db?.$disconnect();
  await base?.borrar();
}, 60_000);

/** La consulta con sus parámetros como literales, para que PostgreSQL les dé el tipo de la columna. */
const conLiterales = ({ sql, parametros }: Consulta) =>
  sql.replace(/\$(\d+)(::[\w."]+(\[\])?)?/g, (_, n: string, tipo = '') => {
    const valor = parametros[Number(n) - 1];
    if (typeof valor === 'number') return `${valor}${tipo}`;
    return valor === null ? 'NULL' : `'${String(valor).replaceAll("'", "''")}'${tipo}`;
  });

function leidas(nodo: Nodo, total: Record<string, number>): Record<string, number> {
  const tabla = nodo['Relation Name'];
  if (tabla) {
    const porVuelta =
      nodo['Actual Rows'] +
      (nodo['Rows Removed by Filter'] ?? 0) +
      (nodo['Rows Removed by Index Recheck'] ?? 0);
    total[tabla] = (total[tabla] ?? 0) + porVuelta * nodo['Actual Loops'];
  }
  nodo.Plans?.forEach((hijo) => leidas(hijo, total));
  return total;
}

const FILTROS: [string, FiltroExpedientes][] = [
  ['un desarrollador', { codigoDesarrollador: 'DEV-VOL-07' }],
  ['una semana reciente', { periodo: { desde: new Date('2026-12-01'), hasta: new Date('2026-12-08') } }],
];

it.each(FILTROS)('filtrar por %s no lee todas las filas', async (_caso, filtro) => {
  emitidas = [];
  const repositorio = new RepositorioConsolidadoPrisma(() => db as PrismaClient);
  const resultado = await repositorio.repositorios.expedientes.filtrar(filtro);
  expect(resultado.length).toBeGreaterThan(0);
  expect(resultado.length).toBeLessThan(MAXIMO_LEIDO);

  const excesos: string[] = [];
  for (const consulta of [...emitidas]) {
    const [fila] = await base.db.$queryRawUnsafe<{ 'QUERY PLAN': [{ Plan: Nodo }] }[]>(
      `EXPLAIN (ANALYZE, FORMAT JSON) ${conLiterales(consulta)}`,
    );
    const total = leidas(fila['QUERY PLAN'][0].Plan, {});
    for (const tabla of TABLAS_GRANDES) {
      if ((total[tabla] ?? 0) >= MAXIMO_LEIDO) excesos.push(`${tabla}: ${total[tabla]} filas`);
    }
  }
  expect(excesos).toEqual([]);
});
