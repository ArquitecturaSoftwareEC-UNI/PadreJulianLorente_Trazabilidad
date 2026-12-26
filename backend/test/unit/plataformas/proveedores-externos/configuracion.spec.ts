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

// specs/004-acceso-privacidad, contracts/acceso.md «Configuración»: solo las usa la API.
const ACCESO: Record<string, string> = {
  OIDC_EMISOR: 'https://identidad.example',
  OIDC_URL_RETORNO: 'https://trazabilidad.example/api/acceso/retorno',
  URL_WEB: 'https://trazabilidad.example',
  OIDC_ID_CLIENTE: 'trazabilidad-web',
  OIDC_VALOR_JEFE: 'jefatura',
  OIDC_VALOR_PMO: 'pmo',
};
const URL_DE_ACCESO = ['OIDC_EMISOR', 'OIDC_URL_RETORNO', 'URL_WEB'];
const DE_ACCESO_OPCIONALES = [
  'OIDC_SECRETO_CLIENTE',
  'OIDC_ATRIBUTO_ROL',
  'OIDC_ATRIBUTO_CUENTA',
  'SESION_INACTIVIDAD_MINUTOS',
  'SESION_MAXIMA_HORAS',
];

const con = (cambios: Record<string, string | undefined>) => ({ ...VALIDAS, ...ACCESO, ...cambios });

// specs/003-contratos-puertos, contracts/puertos-salida.md «Configuración nueva».
const DIRECCIONES = ['URL_REDMINE', 'URL_GLPI', 'URL_GITLAB', 'URL_SONARQUBE'];
const CLAVES = ['CLAVE_REDMINE', 'CLAVE_GLPI', 'CLAVE_APLICACION_GLPI', 'CLAVE_GITLAB', 'CLAVE_SONARQUBE'];
const DE_ALERTAS = [
  'URL_CANAL_MENSAJERIA',
  'CLAVE_CANAL_MENSAJERIA',
  'URL_CORREO',
  'REMITENTE_CORREO',
  'DESTINATARIOS_ALERTAS',
];
const REALES: Record<string, string> = {
  FUENTES: 'reales',
  ...Object.fromEntries(DIRECCIONES.map((nombre) => [nombre, 'https://herramienta.example/api'])),
  ...Object.fromEntries(CLAVES.map((nombre) => [nombre, 'clave-ficticia'])),
};
const enProduccion = (cambios: Record<string, string | undefined> = {}) =>
  con({ ENTORNO: 'produccion', ...REALES, ...cambios });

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

describe('acceso institucional (specs/004)', () => {
  const acceso = (cambios: Record<string, string | undefined> = {}) =>
    cargarConfiguracion(con(cambios), 'api').acceso;

  it('entrega los valores con sus defectos', () => {
    expect(acceso()).toEqual({
      emisor: ACCESO.OIDC_EMISOR,
      urlRetorno: ACCESO.OIDC_URL_RETORNO,
      urlWeb: ACCESO.URL_WEB,
      idCliente: 'trazabilidad-web',
      secretoCliente: undefined,
      atributoRol: 'groups',
      atributoCuenta: 'preferred_username',
      valorJefe: 'jefatura',
      valorPmo: 'pmo',
      inactividadMinutos: 30,
      maximaHoras: 8,
    });
  });

  it('conserva lo opcional que sí llega', () => {
    expect(
      acceso({
        OIDC_SECRETO_CLIENTE: 'secreto-ficticio',
        OIDC_ATRIBUTO_ROL: 'realm_access.roles',
        OIDC_ATRIBUTO_CUENTA: 'upn',
        SESION_INACTIVIDAD_MINUTOS: '1',
        SESION_MAXIMA_HORAS: '1',
      }),
    ).toMatchObject({
      secretoCliente: 'secreto-ficticio',
      atributoRol: 'realm_access.roles',
      atributoCuenta: 'upn',
      inactividadMinutos: 1,
      maximaHoras: 1,
    });
  });

  it('lo opcional vacío (así lo entrega Compose) toma su defecto', () => {
    const vacias = Object.fromEntries(DE_ACCESO_OPCIONALES.map((nombre) => [nombre, '']));
    expect(acceso(vacias)).toEqual(acceso());
  });

  it.each(Object.keys(ACCESO))('%s ausente o vacía se rechaza', (variable) => {
    expect(rechazadas(con({ [variable]: undefined }))).toEqual([variable]);
    expect(rechazadas(con({ [variable]: '' }))).toEqual([variable]);
  });

  it.each(URL_DE_ACCESO)('%s admite http solo en local', (variable) => {
    const conHttp = { [variable]: 'http://localhost:9000' };
    expect(rechazadas(con(conHttp))).toEqual([]);
    expect(rechazadas(con({ ...conHttp, ENTORNO: 'pruebas' }))).toEqual([variable]);
    expect(rechazadas(enProduccion(conHttp))).toEqual([variable]);
  });

  it.each(URL_DE_ACCESO)('%s rechaza lo que no es una dirección web', (variable) => {
    for (const valor of ['trazabilidad.example', 'ftp://trazabilidad.example', 'https:']) {
      expect(rechazadas(con({ [variable]: valor }))).toEqual([variable]);
    }
  });

  it('los dos valores de rol deben ser distintos', () => {
    expect(rechazadas(con({ OIDC_VALOR_PMO: 'jefatura' }))).toEqual(['OIDC_VALOR_PMO']);
  });

  it.each([
    ['SESION_INACTIVIDAD_MINUTOS', '0'],
    ['SESION_INACTIVIDAD_MINUTOS', '31'],
    ['SESION_MAXIMA_HORAS', '0'],
    ['SESION_MAXIMA_HORAS', '9'],
    ['SESION_MAXIMA_HORAS', '1.5'],
  ])('%s rechaza «%s»', (variable, valor) => {
    expect(rechazadas(con({ [variable]: valor }))).toEqual([variable]);
  });

  it.each([
    ['SESION_INACTIVIDAD_MINUTOS', '30'],
    ['SESION_MAXIMA_HORAS', '8'],
  ])('%s admite %s', (variable, valor) => {
    expect(rechazadas(con({ [variable]: valor }))).toEqual([]);
  });

  it('el worker no necesita ninguna ni las recibe', () => {
    expect(cargarConfiguracion(VALIDAS, 'worker')).not.toHaveProperty('acceso');
    const conBasura = { ...VALIDAS, URL_WEB: 'no-es-una-direccion' };
    expect(cargarConfiguracion(conBasura, 'worker')).not.toHaveProperty('acceso');
  });

  it('informa a la vez las del acceso y las demás, sin mostrar valores', () => {
    const variables = con({ OIDC_EMISOR: 'ftp://marca-secreta', PUERTO_API: '0' });
    expect(rechazadas(variables)).toEqual(['PUERTO_API', 'OIDC_EMISOR']);
    expect(() => cargarConfiguracion(variables, 'api')).toThrow(
      'Configuración inválida: PUERTO_API, OIDC_EMISOR',
    );
  });
});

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
      FUENTES: 'simuladas',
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

  it.each(['local', 'pruebas'])('ENTORNO admite %s', (valor) => {
    expect(rechazadas(con({ ENTORNO: valor }))).toEqual([]);
  });

  it('ENTORNO admite produccion con las fuentes reales', () => {
    expect(rechazadas(enProduccion())).toEqual([]);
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
      expect(rechazadas(enProduccion({ [variable]: '5' }))).toEqual([]);
    });

    it('en producción rechaza 1', () => {
      expect(rechazadas(enProduccion({ [variable]: '1' }))).toEqual([variable]);
    });

    it('la regla de producción se informa junto con los demás errores', () => {
      expect(rechazadas(enProduccion({ [variable]: '1', REINTENTOS_EXTERNOS: '4' })).sort()).toEqual([
        variable,
        'REINTENTOS_EXTERNOS',
      ]);
    });
  });

  describe('fuentes externas (specs/003)', () => {
    it.each([undefined, ''])('FUENTES sin valor (%j) es «simuladas»', (valor) => {
      expect(cargarConfiguracion(con({ FUENTES: valor }), 'worker').FUENTES).toBe('simuladas');
    });

    it('FUENTES rechaza otro valor', () => {
      expect(rechazadas(con({ FUENTES: 'ambas' }))).toEqual(['FUENTES']);
    });

    it.each([undefined, 'simuladas'])('en producción rechaza FUENTES = %j', (valor) => {
      expect(rechazadas(enProduccion({ FUENTES: valor }))).toEqual(['FUENTES']);
    });

    it('con «reales» nombra a la vez todo lo que falta', () => {
      expect(rechazadas(con({ FUENTES: 'reales' })).sort()).toEqual([...DIRECCIONES, ...CLAVES].sort());
    });

    it.each([...DIRECCIONES, ...CLAVES])('con «reales», %s vacía se rechaza', (variable) => {
      expect(rechazadas(con({ ...REALES, [variable]: '' }))).toEqual([variable]);
    });

    it.each(DIRECCIONES)('%s exige https, también con las fuentes simuladas', (variable) => {
      expect(rechazadas(con({ [variable]: 'http://herramienta.example' }))).toEqual([variable]);
      expect(rechazadas(con({ [variable]: 'herramienta.example' }))).toEqual([variable]);
    });

    it('lo opcional vacío se entrega ausente', () => {
      const vacias = Object.fromEntries(
        [...DIRECCIONES, ...CLAVES, ...DE_ALERTAS, 'SIMULADOR_ESCENARIOS'].map((nombre) => [nombre, '']),
      );
      const configuracion = cargarConfiguracion(con(vacias), 'api');
      for (const nombre of Object.keys(vacias)) {
        expect(configuracion[nombre as keyof typeof configuracion]).toBeUndefined();
      }
    });

    it('conserva lo opcional que sí llega', () => {
      const configuracion = cargarConfiguracion(
        con({ SIMULADOR_ESCENARIOS: 'GitLab=vacio', DESTINATARIOS_ALERTAS: 'jefatura@entidad.example' }),
        'worker',
      );
      expect(configuracion.SIMULADOR_ESCENARIOS).toBe('GitLab=vacio');
      expect(configuracion.DESTINATARIOS_ALERTAS).toBe('jefatura@entidad.example');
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
