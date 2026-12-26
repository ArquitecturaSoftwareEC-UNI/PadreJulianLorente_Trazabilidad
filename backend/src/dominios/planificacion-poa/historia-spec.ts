import type { TareaIssue } from './tarea-issue';
import type { TipoEspecificacion } from './enumeraciones';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosHistoriaSpec {
  codigoSpec: string;
  tipoRequerimiento: TipoEspecificacion;
  /** El origen puede no traer las horas ni la fecha compromiso (D-09). */
  horasEstimadasBase?: number;
  fechaCompromiso?: Date;
  tareas?: TareaIssue[];
}

/** Nivel 2: requerimiento (REQ) o iniciativa de tecnología (INI.TI). */
export class HistoriaSpec {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _porcentajeCumplimiento?: number;

  constructor(private readonly datos: DatosHistoriaSpec) {}

  get codigoSpec(): string {
    return this.datos.codigoSpec;
  }

  get tipoRequerimiento(): TipoEspecificacion {
    return this.datos.tipoRequerimiento;
  }

  get horasEstimadasBase(): number | undefined {
    return this.datos.horasEstimadasBase;
  }

  get fechaCompromiso(): Date | undefined {
    return this.datos.fechaCompromiso;
  }

  get porcentajeCumplimiento(): number | undefined {
    return this._porcentajeCumplimiento;
  }

  get tareas(): TareaIssue[] {
    return this.datos.tareas ?? [];
  }

  desglosarTareasPlanificadas(): TareaIssue[] {
    throw new ErrorOperacionNoImplementada('HistoriaSpec', 'desglosarTareasPlanificadas');
  }

  calcularAvancePonderado(): number {
    throw new ErrorOperacionNoImplementada('HistoriaSpec', 'calcularAvancePonderado');
  }
}
