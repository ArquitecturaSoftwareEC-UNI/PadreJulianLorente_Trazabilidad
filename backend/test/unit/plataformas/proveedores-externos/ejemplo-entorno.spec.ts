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
const DE_LOS_CONTENEDORES = [
  'DIRECCION_PUBLICACION',
  'HOST_SERVICIOS',
  'PUERTO_WEB',
  'PUERTO_BASE_DATOS',
  'PUERTO_COLAS',
  'CLAVE_BASE_DATOS',
];

describe('.env.example', () => {
  const variables = parseEnv(leer('.env.example')) as Record<string, string>;

  it('contiene exactamente las variables de data-model.md', () => {
    expect(Object.keys(variables).sort()).toEqual([...DE_LOS_PROCESOS, ...DE_LOS_CONTENEDORES].sort());
  });

  it('define todo lo que pide docker-compose.yml', () => {
    // «$$» es un signo literal para Compose, no una variable.
    const pedidas = [...leer('docker-compose.yml').matchAll(/(?<!\$)\$\{([A-Z_]+)/g)].map(
      ([, nombre]) => nombre,
    );
    expect(pedidas.length).toBeGreaterThan(0);
    for (const nombre of pedidas) expect(variables).toHaveProperty(nombre);
  });

  it.each(['api', 'worker'] as const)('supera la validación del proceso %s', (proceso) => {
    expect(() => cargarConfiguracion(variables, proceso)).not.toThrow();
  });

  it('usa una sola clave de base de datos, claramente ficticia', () => {
    expect(variables.CLAVE_BASE_DATOS).toContain('ficticia');
    expect(new URL(variables.URL_BASE_DATOS).password).toBe(variables.CLAVE_BASE_DATOS);
  });
});
