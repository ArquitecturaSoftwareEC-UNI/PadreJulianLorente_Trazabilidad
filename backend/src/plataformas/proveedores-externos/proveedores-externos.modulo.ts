import { type DynamicModule, Module } from '@nestjs/common';
import type { ConfiguracionEntorno } from './configuracion';

/** Configuración de entorno ya validada («ConfiguracionEntorno»). */
export const CONFIGURACION = Symbol('CONFIGURACION');
/** Proceso que está arrancando: «api» o «worker». */
export const PROCESO = Symbol('PROCESO');

@Module({})
export class ModuloProveedoresExternos {
  /** Deja la configuración validada y el proceso inyectables en todos los módulos. */
  static registrar(configuracion: ConfiguracionEntorno): DynamicModule {
    return {
      module: ModuloProveedoresExternos,
      global: true,
      providers: [
        { provide: CONFIGURACION, useValue: configuracion },
        { provide: PROCESO, useValue: configuracion.proceso },
      ],
      exports: [CONFIGURACION, PROCESO],
    };
  }
}
