import type { ActividadCodigo } from '../ejecucion-tecnica/actividad-codigo';
import type { EstadoSincronizacion } from './enumeraciones';
import type { ExpedienteConsolidable } from '../planificacion-poa/asociaciones';
import type { HitoEtapa } from './hito-etapa';
import type { IncidenteSoporte } from '../ejecucion-tecnica/incidente-soporte';
import type { IndicadorDesempeno } from './indicador-desempeno';
import type { ModuloFinanciero } from '../planificacion-poa/modulo-financiero';
import type { TareaIssue } from '../planificacion-poa/tarea-issue';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosExpedienteTrazabilidad {
  codigoExpediente: string;
  llaveNaturalCompuesta: string;
  estadoSincronizacion: EstadoSincronizacion;
  /** Obligatorio: el valor inicial del diccionario no se asume sin verificación. */
  anonimizadoLOPDP: boolean;
  modulo: ModuloFinanciero;
  tarea?: TareaIssue;
  actividades?: ActividadCodigo[];
  incidentes?: IncidenteSoporte[];
  hitos?: HitoEtapa[];
  indicadores?: IndicadorDesempeno[];
}

/** Expediente cronológico de los 4 niveles. Sin tarea cuando el trabajo no tiene trazabilidad (D-04). */
export class ExpedienteTrazabilidad implements ExpedienteConsolidable {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _tieneBrechaEvidencia?: boolean;

  constructor(private readonly datos: DatosExpedienteTrazabilidad) {}

  get codigoExpediente(): string {
    return this.datos.codigoExpediente;
  }

  get llaveNaturalCompuesta(): string {
    return this.datos.llaveNaturalCompuesta;
  }

  get estadoSincronizacion(): EstadoSincronizacion {
    return this.datos.estadoSincronizacion;
  }

  get anonimizadoLOPDP(): boolean {
    return this.datos.anonimizadoLOPDP;
  }

  get tieneBrechaEvidencia(): boolean | undefined {
    return this._tieneBrechaEvidencia;
  }

  get modulo(): ModuloFinanciero {
    return this.datos.modulo;
  }

  get tarea(): TareaIssue | undefined {
    return this.datos.tarea;
  }

  get actividades(): ActividadCodigo[] {
    return this.datos.actividades ?? [];
  }

  get incidentes(): IncidenteSoporte[] {
    return this.datos.incidentes ?? [];
  }

  get hitos(): HitoEtapa[] {
    return this.datos.hitos ?? [];
  }

  get indicadores(): IndicadorDesempeno[] {
    return this.datos.indicadores ?? [];
  }

  unificarHistorial4Niveles(): ExpedienteTrazabilidad {
    throw new ErrorOperacionNoImplementada('ExpedienteTrazabilidad', 'unificarHistorial4Niveles');
  }

  verificarCompuertaLOPDP(): boolean {
    throw new ErrorOperacionNoImplementada('ExpedienteTrazabilidad', 'verificarCompuertaLOPDP');
  }

  reconstruirCausaRaiz(): ExpedienteTrazabilidad {
    throw new ErrorOperacionNoImplementada('ExpedienteTrazabilidad', 'reconstruirCausaRaiz');
  }
}
