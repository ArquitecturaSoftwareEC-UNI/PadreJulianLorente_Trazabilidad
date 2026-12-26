import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CanalNotificacion,
  EstadoAlerta,
  MotivoAlerta,
} from '../../../../src/dominios/alertas-gobierno-pmo/enumeraciones';
import { NivelSemaforo, TipoCommit } from '../../../../src/dominios/ejecucion-tecnica/enumeraciones';
import {
  EtapaOficial,
  ModuloCoreFinanciero,
  NivelComplejidad,
  TipoEspecificacion,
} from '../../../../src/dominios/planificacion-poa/enumeraciones';
import { EstadoSincronizacion } from '../../../../src/dominios/trazabilidad-metricas/enumeraciones';
import { Auditoria } from '../../../../src/utilitarios/contratos/auditoria';
import * as catalogo from '../../../../src/utilitarios/contratos/comun';
import { CierreSesion, Sesion } from '../../../../src/utilitarios/contratos/sesion';
import { archivoDeEjemplo, OPERACIONES } from '../../../../src/utilitarios/contratos/rutas';

// specs/003-contratos-puertos, contracts/api-web.md (FR-014, FR-015, FR-016, FR-019).
const EJEMPLOS = join(__dirname, '..', '..', '..', '..', 'openapi', 'ejemplos');
const leer = (archivo: string): unknown => JSON.parse(readFileSync(join(EJEMPLOS, archivo), 'utf8'));
const COMUNES = ['sesion-requerida', 'acceso-no-autorizado', 'servicio-no-disponible'];

const CASOS = OPERACIONES.flatMap((operacion) =>
  Object.entries(operacion.variantes).map(([variante, { estado, codigo }]) => ({
    nombre: `${operacion.id} «${variante}»`,
    operacion,
    archivo: archivoDeEjemplo(operacion, variante),
    estado,
    codigo,
  })),
);

it('publica las 13 operaciones de la web, cada una con su ruta y su dueño', () => {
  expect(OPERACIONES.map((o) => [o.id, o.metodo, o.ruta, o.implementa])).toEqual([
    ['consultarTablero', 'get', '/api/tablero', '030'],
    ['seguirTablero', 'get', '/api/tablero/actualizaciones', '030'],
    ['consultarDimensiones', 'get', '/api/tablero/filtrado/dimensiones', '023'],
    ['filtrarTablero', 'get', '/api/tablero/filtrado', '023'],
    ['auditarExpediente', 'get', '/api/auditoria/expedientes/{codigo}', '013'],
    ['listarAlertas', 'get', '/api/alertas', '032'],
    ['gestionarAlerta', 'post', '/api/alertas/{codigo}/gestion', '032'],
    ['listarPeriodos', 'get', '/api/reportes/periodos', '033'],
    ['previsualizarReporte', 'get', '/api/reportes/trimestral', '033'],
    ['exportarReporte', 'get', '/api/reportes/trimestral/archivo', '033'],
    ['consultarSesion', 'get', '/api/sesion', '004'],
    ['avisarActividad', 'post', '/api/sesion/actividad', '004'],
    ['cerrarSesion', 'post', '/api/sesion/cierre', '004'],
  ]);
});

it('cada operación declara respuesta válida y los 3 errores comunes', () => {
  for (const operacion of OPERACIONES) {
    expect([operacion.id, operacion.variantes.ok]).toEqual([operacion.id, { estado: 200 }]);
    for (const codigo of COMUNES) expect(operacion.variantes[codigo]?.codigo).toBe(codigo);
  }
});

it.each(CASOS)(
  '$nombre tiene un ejemplo que cumple el contrato',
  ({ operacion, archivo, estado, codigo }) => {
    const esquema = estado === 200 ? operacion.respuesta : catalogo.RespuestaError;
    const resultado = esquema.safeParse(leer(archivo));
    expect(resultado.error?.issues ?? []).toEqual([]);
    if (estado !== 200) expect(resultado.data).toEqual({ codigo });
  },
);

it('no hay ejemplos sueltos', () => {
  expect(readdirSync(EJEMPLOS).sort()).toEqual([...new Set(CASOS.map((c) => c.archivo))].sort());
});

it('un error no lleva más que su código', () => {
  const conDetalle = { codigo: 'sesion-requerida', mensaje: 'detalle interno' };
  expect(catalogo.RespuestaError.safeParse(conDetalle).success).toBe(false);
  expect(catalogo.RespuestaError.safeParse({ codigo: 'otro' }).success).toBe(false);
});

it.each([
  ['las etapas', catalogo.ETAPAS, EtapaOficial],
  ['los módulos', catalogo.MODULOS, ModuloCoreFinanciero],
  ['los semáforos', catalogo.SEMAFOROS, NivelSemaforo],
  ['las complejidades', catalogo.COMPLEJIDADES, NivelComplejidad],
  ['los tipos de especificación', catalogo.TIPOS_ESPECIFICACION, TipoEspecificacion],
  ['los estados de sincronización', catalogo.ESTADOS_SINCRONIZACION, EstadoSincronizacion],
  ['los estados de alerta', catalogo.ESTADOS_ALERTA, EstadoAlerta],
  ['los motivos de alerta', catalogo.MOTIVOS_ALERTA, MotivoAlerta],
  ['los canales', catalogo.CANALES, CanalNotificacion],
  ['los tipos de commit', catalogo.TIPOS_COMMIT, TipoCommit],
])('%s son las del dominio', (_nombre, codigos, enumeracion) => {
  expect([...codigos]).toEqual(Object.values(enumeracion));
});

it('el cierre admite no tener proveedor donde cerrar, pero no un enlace inseguro', () => {
  expect(CierreSesion.parse({ urlCierreProveedor: null })).toEqual({ urlCierreProveedor: null });
  expect(CierreSesion.safeParse({ urlCierreProveedor: 'javascript:alert(1)' }).success).toBe(false);
  expect(CierreSesion.safeParse({}).success).toBe(false);
});

it('la sesión solo admite los dos roles autorizados', () => {
  const sesion = { nombre: 'Jefatura Ficticia', rol: 'PMO', venceEn: '2026-12-25T10:00:00Z' };
  expect(Sesion.safeParse(sesion).success).toBe(true);
  expect(Sesion.safeParse({ ...sesion, rol: 'Desarrollador' }).success).toBe(false);
});

it.each(['javascript:alert(1)', 'ftp://origen.example/1', 'sin-direccion'])(
  'un enlace «%s» no vale',
  (url) => {
    const auditoria = Auditoria.parse(leer('auditarExpediente.ok.json'));
    const conEnlace = { ...auditoria, enlaces: [{ herramienta: 'Redmine', referencia: '#1', url }] };
    expect(Auditoria.safeParse(conEnlace).success).toBe(false);
  },
);

it('los ejemplos no exponen nombres internos', () => {
  const internos: string[] = [];
  const recorrer = (valor: unknown, archivo: string): void => {
    if (typeof valor === 'string' && /\b[a-z]+_[a-z_]+\b|Exception|at \w+\./.test(valor)) {
      internos.push(`${archivo}: ${valor}`);
    }
    if (typeof valor !== 'object' || valor === null) return;
    for (const [clave, hijo] of Object.entries(valor)) {
      if (/_|^id$|[a-z]Id$/.test(clave)) internos.push(`${archivo}: ${clave}`);
      recorrer(hijo, archivo);
    }
  };
  for (const archivo of readdirSync(EJEMPLOS)) recorrer(leer(archivo), archivo);
  expect(internos).toEqual([]);
});

it('el ejemplo «brecha» de la auditoría muestra la brecha y la divergencia lado a lado (CU-06 «3a»)', () => {
  const ruta = join(
    __dirname,
    '..',
    '..',
    '..',
    '..',
    'openapi',
    'ejemplos',
    'auditarExpediente.brecha.json',
  );
  const { brecha, divergencia } = JSON.parse(readFileSync(ruta, 'utf8')) as Record<string, unknown>;
  expect(brecha).not.toBeNull();
  expect(divergencia).not.toBeNull();
});
