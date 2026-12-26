// Sustitutos de las 4 fuentes: cumplen el puerto con datos ficticios y fallos a voluntad. Nunca en producción.
import type { z } from 'zod';
import {
  ErrorLoteInvalido,
  interpretarLote,
  LOTE_GITLAB,
  LOTE_GLPI,
  LOTE_REDMINE,
  LOTE_SONARQUBE,
  type LoteGitLab,
  type LoteGLPI,
  type LoteRedmine,
  type LoteSonarQube,
} from '../contratos/lotes';
import type {
  Fuente,
  IExtractorSoloLectura,
  MotivoFalloExtraccion,
  ResultadoExtraccion,
} from '../contratos/puerto';
import { type Adorno, gitlab, glpi, redmine, sonarqube } from './datos';
import type { Escenario } from './escenarios';

export interface Lotes {
  Redmine: LoteRedmine;
  GLPI: LoteGLPI;
  GitLab: LoteGitLab;
  SonarQube: LoteSonarQube;
}

const FUENTES: Record<Fuente, { esquema: z.ZodType; datos: (t: Adorno) => object }> = {
  Redmine: { esquema: LOTE_REDMINE, datos: redmine },
  GLPI: { esquema: LOTE_GLPI, datos: glpi },
  GitLab: { esquema: LOTE_GITLAB, datos: gitlab },
  SonarQube: { esquema: LOTE_SONARQUBE, datos: sonarqube },
};

const FALLOS: Partial<Record<Escenario, MotivoFalloExtraccion>> = {
  esperaAgotada: 'EsperaAgotada',
  indisponible: 'Indisponible',
  credencialRechazada: 'CredencialRechazada',
};

/** Cédula, cuenta y correo inventados, armados al ejecutar para que el repositorio no contenga ninguno. */
function conDatosPersonales(texto: string): string {
  const cedula = '11' + '0'.repeat(7) + '1';
  const cuenta = '29' + '0'.repeat(10);
  const correo = ['socio.ficticio', 'correo-particular.com'].join('@');
  return `${texto} ${cedula} ${cuenta} ${correo}`;
}

function lotecrudo(fuente: Fuente, escenario: Escenario): unknown {
  if (escenario === 'respuestaInvalida') return { error: 'respuesta inesperada' };
  const datos = FUENTES[fuente].datos(escenario === 'datosPersonales' ? conDatosPersonales : (t) => t);
  if (escenario !== 'vacio') return datos;
  return Object.fromEntries(Object.keys(datos).map((coleccion) => [coleccion, []]));
}

class ExtractorSimulado<L> implements IExtractorSoloLectura<L> {
  constructor(
    readonly fuente: Fuente,
    private readonly escenario: Escenario,
    private readonly reintentos: number,
  ) {}

  extraerRegistrosSoloLectura(): Promise<ResultadoExtraccion<L>> {
    return Promise.resolve(this.responder());
  }

  async reintentarExtraccionSoloLectura(intentoActual: number): Promise<ResultadoExtraccion<L>> {
    if (!Number.isInteger(intentoActual) || intentoActual < 1 || intentoActual > this.reintentos) {
      throw new RangeError(`El intento de reintento va de 1 a ${this.reintentos}`);
    }
    return this.responder();
  }

  private responder(): ResultadoExtraccion<L> {
    const { fuente } = this;
    const fallo = (motivo: MotivoFalloExtraccion) =>
      ({ exito: false, fuente, intentadoEn: new Date(), motivo }) as const;
    const motivo = FALLOS[this.escenario];
    if (motivo) return fallo(motivo);
    try {
      const lote = interpretarLote(fuente, FUENTES[fuente].esquema, lotecrudo(fuente, this.escenario)) as L;
      return { exito: true, fuente, extraidoEn: new Date(), lote };
    } catch (error) {
      if (!(error instanceof ErrorLoteInvalido)) throw error;
      return fallo('RespuestaInvalida');
    }
  }
}

export function crearSimulador<F extends Fuente>(
  fuente: F,
  escenario: Escenario,
  reintentos: number,
): IExtractorSoloLectura<Lotes[F]> {
  return new ExtractorSimulado<Lotes[F]>(fuente, escenario, reintentos);
}
