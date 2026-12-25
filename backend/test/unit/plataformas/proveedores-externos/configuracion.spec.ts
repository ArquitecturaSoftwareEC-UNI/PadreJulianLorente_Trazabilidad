import {
  cargarConfiguracion,
  ErrorConfiguracion,
} from '../../../../src/plataformas/proveedores-externos/configuracion';

// data-model.md, ConfiguracionEntorno: valores ficticios y sin valores por defecto.
const VALIDAS: Record<string, string> = {
  ENTORNO: 'local',
  PUERTO_API: '3000',
  PUERTO_WORKER: '3002',
  URL_BASE_DATOS: 'postgresql://usuario:clave-ficticia@localhost:5432/trazabilidad',
  URL_COLAS: 'redis://localhost:6379',
  INTERVALO_SINCRONIZACION_MINUTOS: '5',
  LIMITE_ESPERA_EXTERNA_MS: '10000',
  REINTENTOS_EXTERNOS: '3',
};

const con = (cambios: Record<string, string | undefined>) => ({ ...VALIDAS, ...cambios });

/** Variables que se rechazan; lista vacía si la configuración es válida. */
function rechazadas(variables: Record<string, string | undefined>): string[] {
  try {
    cargarConfiguracion(variables, 'api');
    return [];
  } catch (error) {
    if (!(error instanceof ErrorConfiguracion)) throw error;
    return error.problemas.map((problema) => problema.variable);
  }
}

describe('configuración de entorno', () => {
  it('convierte los valores válidos y agrega el proceso', () => {
    expect(cargarConfiguracion(VALIDAS, 'worker')).toEqual({
      ENTORNO: 'local',
      PUERTO_API: 3000,
      PUERTO_WORKER: 3002,
      URL_BASE_DATOS: VALIDAS.URL_BASE_DATOS,
      URL_COLAS: VALIDAS.URL_COLAS,
      INTERVALO_SINCRONIZACION_MINUTOS: 5,
      LIMITE_ESPERA_EXTERNA_MS: 10000,
      REINTENTOS_EXTERNOS: 3,
      proceso: 'worker',
    });
  });

  it('ignora las variables del equipo que no le pertenecen', () => {
    expect(rechazadas(con({ PATH: '/usr/bin', CLAVE_BASE_DATOS: 'x' }))).toEqual([]);
  });

  it.each(Object.keys(VALIDAS))('%s ausente se rechaza', (variable) => {
    expect(rechazadas(con({ [variable]: undefined }))).toEqual([variable]);
  });

  it.each(Object.keys(VALIDAS))('%s vacía se rechaza', (variable) => {
    expect(rechazadas(con({ [variable]: '' }))).toEqual([variable]);
  });

  it.each(['local', 'pruebas', 'produccion'])('ENTORNO admite %s', (valor) => {
    expect(rechazadas(con({ ENTORNO: valor }))).toEqual([]);
  });

  it('ENTORNO rechaza otro valor', () => {
    expect(rechazadas(con({ ENTORNO: 'desarrollo' }))).toEqual(['ENTORNO']);
  });

  describe.each(['PUERTO_API', 'PUERTO_WORKER'])('%s', (variable) => {
    it.each(['1', '65535'])('admite %s', (valor) => {
      expect(rechazadas(con({ [variable]: valor }))).toEqual([]);
    });

    it.each(['0', '65536', '-1', '30.5', 'abc', ' 3000', '1e3'])('rechaza «%s»', (valor) => {
      expect(rechazadas(con({ [variable]: valor }))).toEqual([variable]);
    });
  });

  it.each([
    ['URL_BASE_DATOS', 'mysql://usuario:clave-ficticia@localhost/base'],
    ['URL_BASE_DATOS', 'localhost:5432'],
    ['URL_BASE_DATOS', 'postgresql:'],
    ['URL_COLAS', 'http://localhost:6379'],
    ['URL_COLAS', 'localhost:6379'],
  ])('%s rechaza «%s»', (variable, valor) => {
    expect(rechazadas(con({ [variable]: valor }))).toEqual([variable]);
  });

  it('URL_COLAS admite rediss:', () => {
    expect(rechazadas(con({ URL_COLAS: 'rediss://localhost:6379' }))).toEqual([]);
  });

  describe('INTERVALO_SINCRONIZACION_MINUTOS (RF-029)', () => {
    const variable = 'INTERVALO_SINCRONIZACION_MINUTOS';

    it.each(['1', '5'])('en local admite %s', (valor) => {
      expect(rechazadas(con({ [variable]: valor }))).toEqual([]);
    });

    it.each(['0', '6'])('en local rechaza %s', (valor) => {
      expect(rechazadas(con({ [variable]: valor }))).toEqual([variable]);
    });

    it('en producción admite 5', () => {
      expect(rechazadas(con({ ENTORNO: 'produccion', [variable]: '5' }))).toEqual([]);
    });

    it('en producción rechaza 1', () => {
      expect(rechazadas(con({ ENTORNO: 'produccion', [variable]: '1' }))).toEqual([variable]);
    });

    it('la regla de producción se informa junto con los demás errores', () => {
      expect(
        rechazadas(con({ ENTORNO: 'produccion', [variable]: '1', REINTENTOS_EXTERNOS: '4' })).sort(),
      ).toEqual([variable, 'REINTENTOS_EXTERNOS']);
    });
  });

  describe('límites de RNF-008', () => {
    it.each(['1', '10000'])('LIMITE_ESPERA_EXTERNA_MS admite %s', (valor) => {
      expect(rechazadas(con({ LIMITE_ESPERA_EXTERNA_MS: valor }))).toEqual([]);
    });

    it.each(['0', '10001'])('LIMITE_ESPERA_EXTERNA_MS rechaza %s', (valor) => {
      expect(rechazadas(con({ LIMITE_ESPERA_EXTERNA_MS: valor }))).toEqual(['LIMITE_ESPERA_EXTERNA_MS']);
    });

    it.each(['0', '3'])('REINTENTOS_EXTERNOS admite %s', (valor) => {
      expect(rechazadas(con({ REINTENTOS_EXTERNOS: valor }))).toEqual([]);
    });

    it('REINTENTOS_EXTERNOS rechaza 4', () => {
      expect(rechazadas(con({ REINTENTOS_EXTERNOS: '4' }))).toEqual(['REINTENTOS_EXTERNOS']);
    });
  });
});
