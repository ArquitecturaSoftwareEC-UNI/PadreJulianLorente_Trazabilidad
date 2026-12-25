import type { ExpedienteConsolidable } from './asociaciones';
import type { ModuloCoreFinanciero } from './enumeraciones';
import type { ProyectoPOA } from './proyecto-poa';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosModuloFinanciero {
  codigoModulo: string;
  nombreCore: ModuloCoreFinanciero;
  proyectos?: ProyectoPOA[];
  expedientes?: ExpedienteConsolidable[];
}

/** Cada uno de los 6 módulos tecnológicos críticos del core financiero. */
export class ModuloFinanciero {
  // Derivados: no se reciben; los calcula el spec que implementa la clase.
  private _totalTareasActivas?: number;
  private _tieneCuelloBotella?: boolean;

  constructor(private readonly datos: DatosModuloFinanciero) {}

  get codigoModulo(): string {
    return this.datos.codigoModulo;
  }

  get nombreCore(): ModuloCoreFinanciero {
    return this.datos.nombreCore;
  }

  get totalTareasActivas(): number | undefined {
    return this._totalTareasActivas;
  }

  get tieneCuelloBotella(): boolean | undefined {
    return this._tieneCuelloBotella;
  }

  get proyectos(): ProyectoPOA[] {
    return this.datos.proyectos ?? [];
  }

  get expedientes(): ExpedienteConsolidable[] {
    return this.datos.expedientes ?? [];
  }

  consolidarPorModulo(): ExpedienteConsolidable {
    throw new ErrorOperacionNoImplementada('ModuloFinanciero', 'consolidarPorModulo');
  }

  evaluarCuelloBotellaEmbudo(): boolean {
    throw new ErrorOperacionNoImplementada('ModuloFinanciero', 'evaluarCuelloBotellaEmbudo');
  }
}
