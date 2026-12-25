import type { ActividadCodigo } from './actividad-codigo';
import type { IncidenteSoporte } from './incidente-soporte';
import type { NivelSemaforo } from './enumeraciones';
import type { TareaIssue } from '../planificacion-poa/tarea-issue';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosDesarrollador {
  codigoDesarrollador: string;
  nombreCompleto: string;
  tareasAsignadas?: TareaIssue[];
  actividadesComoAutor?: ActividadCodigo[];
  actividadesComoRevisor?: ActividadCodigo[];
  incidentes?: IncidenteSoporte[];
}

/** Integrante técnico medido sobre 40 horas semanales; no tiene cuenta en la plataforma. */
export class Desarrollador {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _horasEfectivasSemana?: number;
  private _semaforo?: NivelSemaforo;

  constructor(private readonly datos: DatosDesarrollador) {}

  get codigoDesarrollador(): string {
    return this.datos.codigoDesarrollador;
  }

  get nombreCompleto(): string {
    return this.datos.nombreCompleto;
  }

  get capacidadBaseSemanal(): number {
    return 40;
  }

  get horasEfectivasSemana(): number | undefined {
    return this._horasEfectivasSemana;
  }

  get semaforo(): NivelSemaforo | undefined {
    return this._semaforo;
  }

  get tareasAsignadas(): TareaIssue[] {
    return this.datos.tareasAsignadas ?? [];
  }

  get actividadesComoAutor(): ActividadCodigo[] {
    return this.datos.actividadesComoAutor ?? [];
  }

  get actividadesComoRevisor(): ActividadCodigo[] {
    return this.datos.actividadesComoRevisor ?? [];
  }

  get incidentes(): IncidenteSoporte[] {
    return this.datos.incidentes ?? [];
  }

  calcularCargaLaboral40h(): number {
    throw new ErrorOperacionNoImplementada('Desarrollador', 'calcularCargaLaboral40h');
  }

  determinarSemaforoCapacidad(): NivelSemaforo {
    throw new ErrorOperacionNoImplementada('Desarrollador', 'determinarSemaforoCapacidad');
  }

  auditarDivergenciaAutoria(): boolean {
    throw new ErrorOperacionNoImplementada('Desarrollador', 'auditarDivergenciaAutoria');
  }
}
