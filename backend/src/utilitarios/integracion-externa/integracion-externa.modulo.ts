import { Module, type Provider } from '@nestjs/common';
import type { ConfiguracionEntorno } from '../../plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../plataformas/proveedores-externos/proveedores-externos.modulo';
import {
  EXTRACTOR_GITLAB,
  EXTRACTOR_GLPI,
  EXTRACTOR_REDMINE,
  EXTRACTOR_SONARQUBE,
  type Fuente,
  type IExtractorSoloLectura,
} from './contratos/puerto';
import { leerEscenarios } from './simuladores/escenarios';
import { crearSimulador } from './simuladores/simuladores';

const TOKENS: Record<Fuente, symbol> = {
  Redmine: EXTRACTOR_REDMINE,
  GLPI: EXTRACTOR_GLPI,
  GitLab: EXTRACTOR_GITLAB,
  SonarQube: EXTRACTOR_SONARQUBE,
};

/** Ocupa el lugar de los adaptadores reales hasta «010»: falla a la vista, sin fingir datos ni una caída. */
function pendiente(fuente: Fuente): IExtractorSoloLectura<never> {
  const fallar = () => Promise.reject(new Error(`El adaptador real de ${fuente} llega con specs/010`));
  return { fuente, extraerRegistrosSoloLectura: fallar, reintentarExtraccionSoloLectura: fallar };
}

const extractores: Provider[] = (Object.keys(TOKENS) as Fuente[]).map((fuente) => ({
  provide: TOKENS[fuente],
  inject: [CONFIGURACION],
  useFactory: (configuracion: ConfiguracionEntorno) =>
    configuracion.FUENTES === 'simuladas'
      ? crearSimulador(
          fuente,
          leerEscenarios(configuracion.SIMULADOR_ESCENARIOS)[fuente],
          configuracion.REINTENTOS_EXTERNOS,
        )
      : pendiente(fuente),
}));

/** Necesita la configuración que registra «ModuloProveedoresExternos» al arrancar. */
@Module({ providers: extractores, exports: Object.values(TOKENS) })
export class ModuloIntegracionExterna {}
