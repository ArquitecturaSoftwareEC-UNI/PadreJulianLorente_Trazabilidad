import type { Fuente } from '../contratos/puerto';

export const ESCENARIOS = [
  'normal',
  'vacio',
  'esperaAgotada',
  'indisponible',
  'credencialRechazada',
  'respuestaInvalida',
  'datosPersonales',
] as const;
export type Escenario = (typeof ESCENARIOS)[number];

/** Lee «SIMULADOR_ESCENARIOS» (p. ej. «GitLab=esperaAgotada;GLPI=datosPersonales»); lo no nombrado va en «normal». */
export function leerEscenarios(texto: string | undefined): Record<Fuente, Escenario> {
  const escenarios: Record<Fuente, Escenario> = {
    Redmine: 'normal',
    GLPI: 'normal',
    GitLab: 'normal',
    SonarQube: 'normal',
  };
  for (const par of (texto ?? '')
    .split(';')
    .map((parte) => parte.trim())
    .filter(Boolean)) {
    const [fuente, escenario, ...resto] = par.split('=');
    const conocida = Object.hasOwn(escenarios, fuente) && ESCENARIOS.includes(escenario as Escenario);
    if (!conocida || resto.length > 0) {
      throw new Error(
        `SIMULADOR_ESCENARIOS: use «Fuente=escenario» separados por «;», con las fuentes ` +
          `${Object.keys(escenarios).join(', ')} y los escenarios ${ESCENARIOS.join(', ')}`,
      );
    }
    escenarios[fuente as Fuente] = escenario as Escenario;
  }
  return escenarios;
}
