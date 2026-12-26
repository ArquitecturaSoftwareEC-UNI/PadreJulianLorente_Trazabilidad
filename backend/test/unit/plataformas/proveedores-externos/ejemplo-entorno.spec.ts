import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { cargarConfiguracion } from '../../../../src/plataformas/proveedores-externos/configuracion';

// FR-012: el ejemplo versionado trae todas las variables de data-model.md, ninguna de más, y sirve para arrancar.
const RAIZ = join(__dirname, '..', '..', '..', '..', '..');
const leer = (archivo: string) => readFileSync(join(RAIZ, archivo), 'utf8');

const DE_LOS_PROCESOS = [
  'ENTORNO',
  'PUERTO_API',
  'PUERTO_WORKER',
  'URL_BASE_DATOS',
  'URL_COLAS',
  'INTERVALO_SINCRONIZACION_MINUTOS',
  'LIMITE_ESPERA_EXTERNA_MS',
  'REINTENTOS_EXTERNOS',
];
// specs/003-contratos-puertos: fuentes, canales de alerta y dirección de la API para la web.
const DE_LAS_FUENTES = [
  'FUENTES',
  'SIMULADOR_ESCENARIOS',
  'URL_REDMINE',
  'URL_GLPI',
  'URL_GITLAB',
  'URL_SONARQUBE',
  'CLAVE_REDMINE',
  'CLAVE_GLPI',
  'CLAVE_APLICACION_GLPI',
  'CLAVE_GITLAB',
  'CLAVE_SONARQUBE',
  'URL_CANAL_MENSAJERIA',
  'CLAVE_CANAL_MENSAJERIA',
  'URL_CORREO',
  'REMITENTE_CORREO',
  'DESTINATARIOS_ALERTAS',
  'NEXT_PUBLIC_URL_API',
];
const DE_LOS_CONTENEDORES = [
  'DIRECCION_PUBLICACION',
  'HOST_SERVICIOS',
  'PUERTO_WEB',
  'PUERTO_BASE_DATOS',
  'PUERTO_COLAS',
  'CLAVE_BASE_DATOS',
];

// Variables de specs/002-dominio-esquema-bd (R-09): migraciones y usuario de la aplicación.
const DE_LA_BASE_DE_DATOS = ['URL_BASE_DATOS_MIGRACION', 'CLAVE_BASE_DATOS_APLICACION'];

describe('.env.example', () => {
  const variables = parseEnv(leer('.env.example')) as Record<string, string>;

  it('contiene exactamente las variables de data-model.md', () => {
    expect(Object.keys(variables).sort()).toEqual(
      [...DE_LOS_PROCESOS, ...DE_LAS_FUENTES, ...DE_LOS_CONTENEDORES, ...DE_LA_BASE_DE_DATOS].sort(),
    );
  });

  it('no trae ninguna clave de las herramientas externas', () => {
    for (const nombre of DE_LAS_FUENTES.filter((variable) => variable.startsWith('CLAVE_'))) {
      expect(variables[nombre]).toBe('');
    }
  });

  it('define todo lo que pide docker-compose.yml', () => {
    // «$$» es un signo literal para Compose, no una variable.
    const pedidas = [...leer('docker-compose.yml').matchAll(/(?<!\$)\$\{([A-Z_]+)/g)].map(
      ([, nombre]) => nombre,
    );
    expect(pedidas.length).toBeGreaterThan(0);
    for (const nombre of pedidas) expect(variables).toHaveProperty(nombre);
  });

  it('la aplicación se conecta con su propio usuario, nunca con el propietario (R-09)', () => {
    const compose = leer('docker-compose.yml');
    for (const url of [variables.URL_BASE_DATOS, /URL_BASE_DATOS: (\S+)/.exec(compose)?.[1] ?? '']) {
      expect(url).toContain('postgresql://trazabilidad_aplicacion:');
    }
    expect(compose).toContain('trazabilidad_aplicacion:${CLAVE_BASE_DATOS_APLICACION}@');
    expect(new URL(variables.URL_BASE_DATOS_MIGRACION).username).not.toBe('trazabilidad_aplicacion');
  });

  it.each(['api', 'worker'] as const)('supera la validación del proceso %s', (proceso) => {
    expect(() => cargarConfiguracion(variables, proceso)).not.toThrow();
  });

  it('usa claves de base de datos claramente ficticias y distintas para el propietario y la aplicación', () => {
    expect(variables.CLAVE_BASE_DATOS).toContain('ficticia');
    expect(variables.CLAVE_BASE_DATOS_APLICACION).toContain('ficticia');
    expect(variables.CLAVE_BASE_DATOS_APLICACION).not.toBe(variables.CLAVE_BASE_DATOS);
    expect(new URL(variables.URL_BASE_DATOS_MIGRACION).password).toBe(variables.CLAVE_BASE_DATOS);
    expect(new URL(variables.URL_BASE_DATOS).password).toBe(variables.CLAVE_BASE_DATOS_APLICACION);
  });
});
