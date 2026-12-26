import type { IncidenteReferenciado } from '../planificacion-poa/asociaciones';
import type { TareaIssue } from '../planificacion-poa/tarea-issue';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosIncidenteSoporte {
  codigoGLPI: string;
  esCriticoCoreFinanciero: boolean;
  /** Ya enmascarado (D-09). */
  asunto?: string;
  tarea?: TareaIssue;
}

/** Ticket de soporte operativo leído de GLPI. */
export class IncidenteSoporte implements IncidenteReferenciado {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _horasCargaEstandar?: number;
  private _puntosFibonacci?: number;
  private _tieneTareaEspejoRedmine?: boolean;

  constructor(private readonly datos: DatosIncidenteSoporte) {}

  get codigoGLPI(): string {
    return this.datos.codigoGLPI;
  }

  get esCriticoCoreFinanciero(): boolean {
    return this.datos.esCriticoCoreFinanciero;
  }

  get asunto(): string | undefined {
    return this.datos.asunto;
  }

  get horasCargaEstandar(): number | undefined {
    return this._horasCargaEstandar;
  }

  get puntosFibonacci(): number | undefined {
    return this._puntosFibonacci;
  }

  get tieneTareaEspejoRedmine(): boolean | undefined {
    return this._tieneTareaEspejoRedmine;
  }

  get tarea(): TareaIssue | undefined {
    return this.datos.tarea;
  }

  normalizarReferenciaGLPI(): string {
    throw new ErrorOperacionNoImplementada('IncidenteSoporte', 'normalizarReferenciaGLPI');
  }

  asignarEsfuerzoAutomatico(): number {
    throw new ErrorOperacionNoImplementada('IncidenteSoporte', 'asignarEsfuerzoAutomatico');
  }

  clasificarSoporteSinTrazabilidad(): boolean {
    throw new ErrorOperacionNoImplementada('IncidenteSoporte', 'clasificarSoporteSinTrazabilidad');
  }
}
