import type { EtapaOficial } from '../planificacion-poa/enumeraciones';
import type { RetornoFallo } from './retorno-fallo';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosHitoEtapa {
  etapaOficial: EtapaOficial;
  fechaHoraIngreso: Date;
  fechaHoraSalida?: Date;
  retornos?: RetornoFallo[];
}

/** Una visita a una de las 5 etapas oficiales (D-07). */
export class HitoEtapa {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _diasHabilesPermanencia?: number;
  private _esCuelloDeBotella?: boolean;

  constructor(private readonly datos: DatosHitoEtapa) {}

  get etapaOficial(): EtapaOficial {
    return this.datos.etapaOficial;
  }

  get fechaHoraIngreso(): Date {
    return this.datos.fechaHoraIngreso;
  }

  get fechaHoraSalida(): Date | undefined {
    return this.datos.fechaHoraSalida;
  }

  get diasHabilesPermanencia(): number | undefined {
    return this._diasHabilesPermanencia;
  }

  get esCuelloDeBotella(): boolean | undefined {
    return this._esCuelloDeBotella;
  }

  get retornos(): RetornoFallo[] {
    return this.datos.retornos ?? [];
  }

  calcularDiasHabiles(): number {
    throw new ErrorOperacionNoImplementada('HitoEtapa', 'calcularDiasHabiles');
  }

  detectarAtrasoCertificacion(): boolean {
    throw new ErrorOperacionNoImplementada('HitoEtapa', 'detectarAtrasoCertificacion');
  }
}
