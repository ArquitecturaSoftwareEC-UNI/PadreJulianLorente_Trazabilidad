// Puerto de las 4 fuentes (specs/003-contratos-puertos/contracts/extraccion-fuentes.md). Solo lectura (RNF-003).

export type Fuente = 'Redmine' | 'GLPI' | 'GitLab' | 'SonarQube';

export type MotivoFalloExtraccion =
  'EsperaAgotada' | 'Indisponible' | 'CredencialRechazada' | 'RespuestaInvalida';

export interface CredencialesLectura {
  clave: string;
  claveAplicacion?: string; // GLPI
}

/** Un fallo nunca se entrega como lote vacío; un lote vacío con éxito es válido. */
export type ResultadoExtraccion<L> =
  | { exito: true; fuente: Fuente; extraidoEn: Date; lote: L }
  | { exito: false; fuente: Fuente; intentadoEn: Date; motivo: MotivoFalloExtraccion };

/**
 * El lote es crudo: no se escribe en registros, colas ni almacenamiento antes de la compuerta de privacidad, que cubre
 * todos sus textos libres.
 */
export interface IExtractorSoloLectura<L> {
  readonly fuente: Fuente;
  extraerRegistrosSoloLectura(credenciales: CredencialesLectura): Promise<ResultadoExtraccion<L>>;
  /** Repite la última extracción. «intentoActual» va de 1 a «REINTENTOS_EXTERNOS»; fuera de eso, lanza. */
  reintentarExtraccionSoloLectura(intentoActual: number): Promise<ResultadoExtraccion<L>>;
}

export const EXTRACTOR_REDMINE = Symbol('EXTRACTOR_REDMINE');
export const EXTRACTOR_GLPI = Symbol('EXTRACTOR_GLPI');
export const EXTRACTOR_GITLAB = Symbol('EXTRACTOR_GITLAB');
export const EXTRACTOR_SONARQUBE = Symbol('EXTRACTOR_SONARQUBE');
