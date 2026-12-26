import { type BaseDePruebas, crearBaseDePruebas } from '../../apoyo/base-de-datos';

// Inventario de columnas (FR-011, D-02) e índices de data-model.md (FR-012, RNF-018).
const MUTABLES = [
  'actividad_codigo',
  'alerta_operativa',
  'desarrollador',
  'expediente_trazabilidad',
  'historia_spec',
  'hito_etapa',
  'incidente_soporte',
  'modulo_financiero',
  'proyecto_poa',
  'reporte_calidad',
  'reporte_trimestral',
  'retorno_fallo',
  'sincronizacion_fuente',
  'tarea_issue',
  'usuario_gestion',
];
const SIN_ACTUALIZACION = [
  'actividad_desarrollador',
  'despacho_notificacion',
  'indicador_desempeno',
  'indicador_reporte_calidad',
  'indicador_retorno',
  'reporte_indicador',
];
const PROHIBIDAS =
  /cedula|identificacion|numero_cuenta|cuenta_bancaria|correo|email|contrasen|password|mfa|totp|segundo_factor/;
const ALGUN_ID = '00000000-0000-7000-8000-000000000000';

const CONSULTAS: [string, string, string][] = [
  [
    'desarrollador',
    'tarea_issue_desarrollador_asignado_id_etapa_actual_idx',
    `SELECT * FROM tarea_issue WHERE desarrollador_asignado_id = '${ALGUN_ID}'`,
  ],
  [
    'módulo',
    'expediente_trazabilidad_modulo_financiero_id_idx',
    `SELECT * FROM expediente_trazabilidad WHERE modulo_financiero_id = '${ALGUN_ID}'`,
  ],
  ['etapa', 'tarea_issue_etapa_actual_idx', `SELECT * FROM tarea_issue WHERE etapa_actual = '2_Desarrollo'`],
  [
    'fechas',
    'hito_etapa_fecha_hora_ingreso_idx',
    `SELECT * FROM hito_etapa WHERE fecha_hora_ingreso BETWEEN '2026-01-01' AND '2026-03-31'`,
  ],
  [
    'salida de etapa',
    'hito_etapa_fecha_hora_salida_idx',
    `SELECT * FROM hito_etapa WHERE fecha_hora_salida >= '2026-10-01'`,
  ],
  [
    'actualización incremental',
    'expediente_trazabilidad_actualizado_en_idx',
    `SELECT * FROM expediente_trazabilidad WHERE actualizado_en > '2026-01-01'`,
  ],
  [
    'etapa actual',
    'hito_etapa_abierto_key',
    `SELECT * FROM hito_etapa WHERE expediente_id = '${ALGUN_ID}' AND fecha_hora_salida IS NULL`,
  ],
  [
    'ventana de 24 h',
    'alerta_operativa_clave_antispam_emitida_en_idx',
    `SELECT * FROM alerta_operativa WHERE clave_antispam = 'x' ORDER BY emitida_en DESC LIMIT 1`,
  ],
];

let base: BaseDePruebas;
beforeAll(async () => {
  base = await crearBaseDePruebas();
}, 120_000);
afterAll(async () => base.borrar(), 60_000);

async function columnas() {
  return base.db.$queryRaw<{ tabla: string; columna: string }[]>`
    SELECT table_name AS tabla, column_name AS columna FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'`;
}

describe('columnas', () => {
  it('son 21 tablas, todas con identificador y fecha de creación, y las mutables con la de cambio', async () => {
    const filas = await columnas();
    const tablas = [...new Set(filas.map((f) => f.tabla))].sort();
    expect(tablas).toEqual([...MUTABLES, ...SIN_ACTUALIZACION].sort());
    const con = (columna: string) =>
      filas
        .filter((f) => f.columna === columna)
        .map((f) => f.tabla)
        .sort();
    expect(con('id')).toEqual(tablas);
    expect(con('creado_en')).toEqual(tablas);
    expect(con('actualizado_en')).toEqual(MUTABLES);
  });

  it('no existe ningún campo para datos de socios, contraseñas ni segundo factor', async () => {
    const filas = await columnas();
    expect(filas.filter((f) => PROHIBIDAS.test(f.columna))).toEqual([]);
  });
});

describe('índices', () => {
  it('cada columna de relación tiene un índice que empieza por ella', async () => {
    const sinIndice = await base.db.$queryRaw<{ tabla: string; columna: string }[]>`
      SELECT c.conrelid::regclass::text AS tabla, a.attname::text AS columna
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace
        AND NOT EXISTS (
          SELECT 1 FROM pg_index i
          WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1] AND i.indpred IS NULL)`;
    expect(sinIndice).toEqual([]);
  });

  it.each(CONSULTAS)('la consulta por %s usa %s', async (_criterio, indice, consulta) => {
    const plan = await base.db.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL enable_seqscan = off');
      return tx.$queryRawUnsafe(`EXPLAIN (FORMAT JSON) ${consulta}`);
    });
    expect(JSON.stringify(plan)).toContain(indice);
    expect(JSON.stringify(plan)).not.toContain('Seq Scan');
  });
});
