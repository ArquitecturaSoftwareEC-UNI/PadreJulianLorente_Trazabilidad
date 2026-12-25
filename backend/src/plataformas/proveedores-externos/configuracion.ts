// Validación de la configuración de entorno (specs/001-monorepo-calidad/data-model.md).
// Los mensajes son propios: nunca incluyen el valor recibido ni el texto de la biblioteca (R-05).
import { z } from 'zod';

export type Proceso = 'api' | 'worker';

export interface ProblemaConfiguracion {
  readonly variable: string;
  readonly motivo: string;
}

export class ErrorConfiguracion extends Error {
  constructor(readonly problemas: readonly ProblemaConfiguracion[]) {
    super(`Configuración inválida: ${problemas.map((problema) => problema.variable).join(', ')}`);
    this.name = 'ErrorConfiguracion';
  }
}

const entero = (minimo: number, maximo: number) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.number().min(minimo).max(maximo));

const url = (protocolos: readonly string[]) =>
  z.string().refine((valor) => {
    const direccion = URL.parse(valor);
    return direccion !== null && protocolos.includes(direccion.protocol) && direccion.hostname !== '';
  });

const esquema = z.object({
  ENTORNO: z.enum(['local', 'pruebas', 'produccion']),
  PUERTO_API: entero(1, 65535),
  PUERTO_WORKER: entero(1, 65535),
  URL_BASE_DATOS: url(['postgresql:']),
  URL_COLAS: url(['redis:', 'rediss:']),
  INTERVALO_SINCRONIZACION_MINUTOS: entero(1, 5),
  LIMITE_ESPERA_EXTERNA_MS: entero(1, 10_000),
  REINTENTOS_EXTERNOS: entero(0, 3),
});

export type ConfiguracionEntorno = z.infer<typeof esquema> & { readonly proceso: Proceso };

const MOTIVOS: Record<keyof z.infer<typeof esquema>, string> = {
  ENTORNO: 'debe ser local, pruebas o produccion',
  PUERTO_API: 'debe ser un entero de 1 a 65535',
  PUERTO_WORKER: 'debe ser un entero de 1 a 65535',
  URL_BASE_DATOS: 'falta o no es una dirección de PostgreSQL válida',
  URL_COLAS: 'falta o no es una dirección de colas válida (redis o rediss)',
  INTERVALO_SINCRONIZACION_MINUTOS: 'debe ser un entero de 1 a 5, y exactamente 5 en producción',
  LIMITE_ESPERA_EXTERNA_MS: 'debe ser un entero de 1 a 10000',
  REINTENTOS_EXTERNOS: 'debe ser un entero de 0 a 3',
};

/** Valida todas las variables a la vez; si alguna falla, informa todas en un solo error (FR-010). */
export function cargarConfiguracion(
  variables: Readonly<Record<string, string | undefined>>,
  proceso: Proceso,
): ConfiguracionEntorno {
  const resultado = esquema.safeParse(variables);
  const afectadas = new Set<string>(resultado.error?.issues.map((problema) => String(problema.path[0])));

  // Regla cruzada de RF-029, fuera del esquema para que se informe junto con los demás errores.
  if (variables.ENTORNO === 'produccion' && variables.INTERVALO_SINCRONIZACION_MINUTOS !== '5') {
    afectadas.add('INTERVALO_SINCRONIZACION_MINUTOS');
  }

  if (!resultado.success || afectadas.size > 0) {
    throw new ErrorConfiguracion(
      Object.entries(MOTIVOS)
        .filter(([variable]) => afectadas.has(variable))
        .map(([variable, motivo]) => ({ variable, motivo })),
    );
  }

  return { ...resultado.data, proceso };
}
