import type { HistoriaSpec } from './historia-spec';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosProyectoPOA {
  codigoPOA: string;
  nombreProyecto: string;
  prioridadEstrategica: number;
  historias?: HistoriaSpec[];
}

/** Nivel 1 (Épica) de la planificación institucional POA/PETI. */
export class ProyectoPOA {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _avancePlanificadoVsReal?: number;

  constructor(private readonly datos: DatosProyectoPOA) {}

  get codigoPOA(): string {
    return this.datos.codigoPOA;
  }

  get nombreProyecto(): string {
    return this.datos.nombreProyecto;
  }

  get prioridadEstrategica(): number {
    return this.datos.prioridadEstrategica;
  }

  get avancePlanificadoVsReal(): number | undefined {
    return this._avancePlanificadoVsReal;
  }

  get historias(): HistoriaSpec[] {
    return this.datos.historias ?? [];
  }

  calcularDesviacionAvance(): number {
    throw new ErrorOperacionNoImplementada('ProyectoPOA', 'calcularDesviacionAvance');
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  registrarCambioPrioridad(nueva: number): boolean {
    throw new ErrorOperacionNoImplementada('ProyectoPOA', 'registrarCambioPrioridad');
  }
}
