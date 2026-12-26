// Las 13 operaciones de la web (specs/003 contracts/api-web.md y specs/004 contracts/acceso.md). De esta lista salen «openapi.json» y el servidor de ejemplo.
import { z } from 'zod';
import { Alerta, ConsultaAlertas, GestionAlerta, ListaAlertas } from './alertas';
import { Auditoria } from './auditoria';
import { type CodigoError, ERRORES_COMUNES } from './comun';
import { ConsultaFiltrado, DimensionesFiltrado, TableroFiltrado } from './filtrado';
import {
  ArchivoDeEjemplo,
  ConsultaExportacion,
  ConsultaReporte,
  ListaPeriodos,
  ReporteTrimestral,
} from './reportes';
import { CierreSesion, Sesion } from './sesion';
import { ActualizacionTablero, Tablero } from './tablero';

export interface Variante {
  estado: number;
  codigo?: CodigoError;
}

export interface Operacion {
  id: string;
  metodo: 'get' | 'post';
  /** Los parámetros de ruta van entre llaves. El controlador la declara completa: no hay prefijo global. */
  ruta: string;
  /** Spec que la implementa. */
  implementa: string;
  /** «eventos»: eventos del servidor; «archivo»: descarga. */
  tipo: 'json' | 'eventos' | 'archivo';
  consulta?: z.ZodType;
  cuerpo?: z.ZodType;
  /** Forma de la respuesta válida; en «eventos», la lista del ejemplo. */
  respuesta: z.ZodType;
  /** Cada una tiene su ejemplo en «openapi/ejemplos». */
  variantes: Record<string, Variante>;
}

const COMUNES = Object.fromEntries(
  Object.entries(ERRORES_COMUNES).map(([codigo, estado]) => [
    codigo,
    { estado, codigo: codigo as CodigoError },
  ]),
);

const validas = (...nombres: string[]) =>
  Object.fromEntries(['ok', ...nombres].map((nombre) => [nombre, { estado: 200 }]));

function operacion(
  definicion: Omit<Operacion, 'tipo' | 'variantes'> & Partial<Pick<Operacion, 'tipo' | 'variantes'>>,
): Operacion {
  return {
    tipo: 'json',
    ...definicion,
    variantes: { ...(definicion.variantes ?? validas()), ...COMUNES },
  };
}

const error = (estado: number, codigo: CodigoError): Variante => ({ estado, codigo });

export const OPERACIONES: Operacion[] = [
  operacion({
    id: 'consultarTablero',
    metodo: 'get',
    ruta: '/api/tablero',
    implementa: '030',
    respuesta: Tablero,
    variantes: validas('respaldo', 'sinSincronizacion'),
  }),
  operacion({
    id: 'seguirTablero',
    metodo: 'get',
    ruta: '/api/tablero/actualizaciones',
    implementa: '030',
    tipo: 'eventos',
    respuesta: z.array(ActualizacionTablero),
  }),
  operacion({
    id: 'consultarDimensiones',
    metodo: 'get',
    ruta: '/api/tablero/filtrado/dimensiones',
    implementa: '023',
    respuesta: DimensionesFiltrado,
    variantes: validas('vacio'),
  }),
  operacion({
    id: 'filtrarTablero',
    metodo: 'get',
    ruta: '/api/tablero/filtrado',
    implementa: '023',
    consulta: ConsultaFiltrado,
    respuesta: TableroFiltrado,
    variantes: { ...validas('sinCoincidencias'), rangoInvalido: error(400, 'rango-fechas-invalido') },
  }),
  operacion({
    id: 'auditarExpediente',
    metodo: 'get',
    ruta: '/api/auditoria/expedientes/{codigo}',
    implementa: '013',
    respuesta: Auditoria,
    variantes: {
      ...validas('brecha', 'sinTarea'),
      noDisponible: error(404, 'expediente-no-disponible'),
      noVerificable: error(409, 'rastro-no-verificable'),
    },
  }),
  operacion({
    id: 'listarAlertas',
    metodo: 'get',
    ruta: '/api/alertas',
    implementa: '032',
    consulta: ConsultaAlertas,
    respuesta: ListaAlertas,
    variantes: validas('vacio'),
  }),
  operacion({
    id: 'gestionarAlerta',
    metodo: 'post',
    ruta: '/api/alertas/{codigo}/gestion',
    implementa: '032',
    cuerpo: GestionAlerta,
    respuesta: Alerta,
    variantes: {
      ...validas(),
      solicitudInvalida: error(400, 'solicitud-invalida'),
      noEncontrada: error(404, 'alerta-no-encontrada'),
    },
  }),
  operacion({
    id: 'listarPeriodos',
    metodo: 'get',
    ruta: '/api/reportes/periodos',
    implementa: '033',
    respuesta: ListaPeriodos,
    variantes: validas('vacio'),
  }),
  operacion({
    id: 'previsualizarReporte',
    metodo: 'get',
    ruta: '/api/reportes/trimestral',
    implementa: '033',
    consulta: ConsultaReporte,
    respuesta: ReporteTrimestral,
    variantes: { ...validas('vacio'), periodoInvalido: error(400, 'periodo-invalido') },
  }),
  operacion({
    id: 'exportarReporte',
    metodo: 'get',
    ruta: '/api/reportes/trimestral/archivo',
    implementa: '033',
    tipo: 'archivo',
    consulta: ConsultaExportacion,
    respuesta: ArchivoDeEjemplo,
    variantes: { ...validas(), periodoInvalido: error(400, 'periodo-invalido') },
  }),
  operacion({
    id: 'consultarSesion',
    metodo: 'get',
    ruta: '/api/sesion',
    implementa: '004',
    respuesta: Sesion,
  }),
  operacion({
    id: 'avisarActividad',
    metodo: 'post',
    ruta: '/api/sesion/actividad',
    implementa: '004',
    respuesta: Sesion,
  }),
  operacion({
    id: 'cerrarSesion',
    metodo: 'post',
    ruta: '/api/sesion/cierre',
    implementa: '004',
    respuesta: CierreSesion,
  }),
];

/** Los 3 errores comunes comparten un ejemplo; los demás son de su operación. */
export function archivoDeEjemplo({ id }: Pick<Operacion, 'id'>, variante: string): string {
  return variante in ERRORES_COMUNES ? `error.${variante}.json` : `${id}.${variante}.json`;
}
