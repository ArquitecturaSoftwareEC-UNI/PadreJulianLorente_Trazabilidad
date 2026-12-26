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

/** Una variable vacía (así las entrega Compose) cuenta como ausente. */
const opcional = <T extends z.ZodType>(valor: T) =>
  z.preprocess((recibido) => (recibido === '' ? undefined : recibido), valor.optional());

const texto = opcional(z.string());
const segura = opcional(url(['https:']));

/** Obligatorias cuando «FUENTES» es «reales» (specs/003-contratos-puertos, contracts/puertos-salida.md). */
const PARA_FUENTES_REALES = [
  'URL_REDMINE',
  'URL_GLPI',
  'URL_GITLAB',
  'URL_SONARQUBE',
  'CLAVE_REDMINE',
  'CLAVE_GLPI',
  'CLAVE_APLICACION_GLPI',
  'CLAVE_GITLAB',
  'CLAVE_SONARQUBE',
] as const;

const esquema = z.object({
  ENTORNO: z.enum(['local', 'pruebas', 'produccion']),
  PUERTO_API: entero(1, 65535),
  PUERTO_WORKER: entero(1, 65535),
  URL_BASE_DATOS: url(['postgresql:']),
  URL_COLAS: url(['redis:', 'rediss:']),
  INTERVALO_SINCRONIZACION_MINUTOS: entero(1, 5),
  LIMITE_ESPERA_EXTERNA_MS: entero(1, 10_000),
  REINTENTOS_EXTERNOS: entero(0, 3),
  FUENTES: z.preprocess(
    (recibido) => (recibido === '' ? undefined : recibido),
    z.enum(['simuladas', 'reales']).default('simuladas'),
  ),
  SIMULADOR_ESCENARIOS: texto,
  URL_REDMINE: segura,
  URL_GLPI: segura,
  URL_GITLAB: segura,
  URL_SONARQUBE: segura,
  CLAVE_REDMINE: texto,
  CLAVE_GLPI: texto,
  CLAVE_APLICACION_GLPI: texto,
  CLAVE_GITLAB: texto,
  CLAVE_SONARQUBE: texto,
  URL_CANAL_MENSAJERIA: texto,
  CLAVE_CANAL_MENSAJERIA: texto,
  URL_CORREO: texto,
  REMITENTE_CORREO: texto,
  DESTINATARIOS_ALERTAS: texto,
});

const obligatorio = z.string().min(1);
const web = url(['https:', 'http:']);

/** Acceso institucional (specs/004-acceso-privacidad, contracts/acceso.md). Solo lo exige la API. */
const esquemaAcceso = z.object({
  OIDC_EMISOR: web,
  OIDC_URL_RETORNO: web,
  URL_WEB: web,
  OIDC_ID_CLIENTE: obligatorio,
  OIDC_SECRETO_CLIENTE: texto,
  OIDC_ATRIBUTO_ROL: texto,
  OIDC_ATRIBUTO_CUENTA: texto,
  OIDC_VALOR_JEFE: obligatorio,
  OIDC_VALOR_PMO: obligatorio,
  SESION_INACTIVIDAD_MINUTOS: opcional(entero(1, 30)),
  SESION_MAXIMA_HORAS: opcional(entero(1, 8)),
});

/** Fuera de «local», el proveedor, el retorno y la web solo se admiten cifrados. */
const SOLO_CIFRADAS_FUERA_DE_LOCAL = ['OIDC_EMISOR', 'OIDC_URL_RETORNO', 'URL_WEB'] as const;

export interface ConfiguracionAcceso {
  readonly emisor: string;
  readonly urlRetorno: string;
  readonly urlWeb: string;
  readonly idCliente: string;
  /** Ausente en un cliente público (solo PKCE). */
  readonly secretoCliente?: string;
  readonly atributoRol: string;
  readonly atributoCuenta: string;
  readonly valorJefe: string;
  readonly valorPmo: string;
  readonly inactividadMinutos: number;
  readonly maximaHoras: number;
}

export type ConfiguracionEntorno = z.infer<typeof esquema> & {
  readonly proceso: Proceso;
  /** Solo en la API. */
  readonly acceso?: ConfiguracionAcceso;
};

type Variable = keyof z.infer<typeof esquema> | keyof z.infer<typeof esquemaAcceso>;

const MOTIVOS: Record<Variable, string> = {
  ENTORNO: 'debe ser local, pruebas o produccion',
  PUERTO_API: 'debe ser un entero de 1 a 65535',
  PUERTO_WORKER: 'debe ser un entero de 1 a 65535',
  URL_BASE_DATOS: 'falta o no es una dirección de PostgreSQL válida',
  URL_COLAS: 'falta o no es una dirección de colas válida (redis o rediss)',
  INTERVALO_SINCRONIZACION_MINUTOS: 'debe ser un entero de 1 a 5, y exactamente 5 en producción',
  LIMITE_ESPERA_EXTERNA_MS: 'debe ser un entero de 1 a 10000',
  REINTENTOS_EXTERNOS: 'debe ser un entero de 0 a 3',
  FUENTES: 'debe ser simuladas o reales, y reales en producción',
  SIMULADOR_ESCENARIOS: 'no es un texto válido',
  URL_REDMINE: 'debe ser una dirección https; obligatoria con FUENTES=reales',
  URL_GLPI: 'debe ser una dirección https; obligatoria con FUENTES=reales',
  URL_GITLAB: 'debe ser una dirección https; obligatoria con FUENTES=reales',
  URL_SONARQUBE: 'debe ser una dirección https; obligatoria con FUENTES=reales',
  CLAVE_REDMINE: 'es obligatoria con FUENTES=reales',
  CLAVE_GLPI: 'es obligatoria con FUENTES=reales',
  CLAVE_APLICACION_GLPI: 'es obligatoria con FUENTES=reales',
  CLAVE_GITLAB: 'es obligatoria con FUENTES=reales',
  CLAVE_SONARQUBE: 'es obligatoria con FUENTES=reales',
  URL_CANAL_MENSAJERIA: 'no es un texto válido',
  CLAVE_CANAL_MENSAJERIA: 'no es un texto válido',
  URL_CORREO: 'no es un texto válido',
  REMITENTE_CORREO: 'no es un texto válido',
  DESTINATARIOS_ALERTAS: 'no es un texto válido',
  OIDC_EMISOR: 'falta o no es una dirección web válida; fuera de local, https',
  OIDC_URL_RETORNO: 'falta o no es una dirección web válida; fuera de local, https',
  URL_WEB: 'falta o no es una dirección web válida; fuera de local, https',
  OIDC_ID_CLIENTE: 'es obligatoria',
  OIDC_SECRETO_CLIENTE: 'no es un texto válido',
  OIDC_ATRIBUTO_ROL: 'no es un texto válido',
  OIDC_ATRIBUTO_CUENTA: 'no es un texto válido',
  OIDC_VALOR_JEFE: 'es obligatoria',
  OIDC_VALOR_PMO: 'es obligatoria y distinta de OIDC_VALOR_JEFE',
  SESION_INACTIVIDAD_MINUTOS: 'debe ser un entero de 1 a 30',
  SESION_MAXIMA_HORAS: 'debe ser un entero de 1 a 8',
};

function accesoDesde(valores: z.infer<typeof esquemaAcceso>): ConfiguracionAcceso {
  return {
    emisor: valores.OIDC_EMISOR,
    urlRetorno: valores.OIDC_URL_RETORNO,
    urlWeb: valores.URL_WEB,
    idCliente: valores.OIDC_ID_CLIENTE,
    secretoCliente: valores.OIDC_SECRETO_CLIENTE,
    atributoRol: valores.OIDC_ATRIBUTO_ROL ?? 'groups',
    atributoCuenta: valores.OIDC_ATRIBUTO_CUENTA ?? 'preferred_username',
    valorJefe: valores.OIDC_VALOR_JEFE,
    valorPmo: valores.OIDC_VALOR_PMO,
    inactividadMinutos: valores.SESION_INACTIVIDAD_MINUTOS ?? 30,
    maximaHoras: valores.SESION_MAXIMA_HORAS ?? 8,
  };
}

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

  if (variables.ENTORNO === 'produccion' && variables.FUENTES !== 'reales') {
    afectadas.add('FUENTES');
  }
  if (variables.FUENTES === 'reales') {
    for (const nombre of PARA_FUENTES_REALES) if (!variables[nombre]) afectadas.add(nombre);
  }

  const acceso = proceso === 'api' ? esquemaAcceso.safeParse(variables) : undefined;
  if (acceso) {
    for (const problema of acceso.error?.issues ?? []) afectadas.add(String(problema.path[0]));
    if (variables.ENTORNO !== 'local') {
      for (const nombre of SOLO_CIFRADAS_FUERA_DE_LOCAL) {
        if (variables[nombre]?.startsWith('http:')) afectadas.add(nombre);
      }
    }
    if (variables.OIDC_VALOR_JEFE && variables.OIDC_VALOR_JEFE === variables.OIDC_VALOR_PMO) {
      afectadas.add('OIDC_VALOR_PMO');
    }
  }

  if (!resultado.success || afectadas.size > 0) {
    throw new ErrorConfiguracion(
      Object.entries(MOTIVOS)
        .filter(([variable]) => afectadas.has(variable))
        .map(([variable, motivo]) => ({ variable, motivo })),
    );
  }

  return { ...resultado.data, proceso, ...(acceso?.data && { acceso: accesoDesde(acceso.data) }) };
}
