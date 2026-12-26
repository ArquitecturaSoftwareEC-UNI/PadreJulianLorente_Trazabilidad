import { NestFactory } from '@nestjs/core';
import { iniciar } from '../../src/iniciar';
import type { Proceso } from '../../src/plataformas/proveedores-externos/configuracion';
import { estaLibre, puertoLibre } from './puertos';

// contracts/estado-http.md, «Arranque y parada» (FR-010, SC-004).
const VALIDAS = {
  ENTORNO: 'pruebas',
  URL_BASE_DATOS: 'postgresql://usuario:clave-ficticia@localhost:5432/trazabilidad',
  URL_COLAS: 'redis://localhost:6379',
  INTERVALO_SINCRONIZACION_MINUTOS: '5',
  LIMITE_ESPERA_EXTERNA_MS: '10000',
  REINTENTOS_EXTERNOS: '3',
  OIDC_EMISOR: 'https://identidad.example',
  OIDC_URL_RETORNO: 'https://trazabilidad.example/api/acceso/retorno',
  URL_WEB: 'https://trazabilidad.example',
  OIDC_ID_CLIENTE: 'trazabilidad-web',
  OIDC_VALOR_JEFE: 'jefatura',
  OIDC_VALOR_PMO: 'pmo',
};
const ENCABEZADO = 'No se puede iniciar: revise estas variables de entorno.\n';

/** Sustituye a «process.exit», que terminaría la propia prueba. */
class Salida extends Error {
  constructor(readonly codigo: unknown) {
    super(`salida del proceso con código ${String(codigo)}`);
  }
}

describe.each<Proceso>(['api', 'worker'])('configuración inválida en el proceso %s', (proceso) => {
  let escrito: string;
  let puertos: number[];
  let crear: jest.SpyInstance;

  beforeEach(async () => {
    puertos = [await puertoLibre(), await puertoLibre()];
    escrito = '';
    const anotar = (texto: unknown) => {
      escrito += String(texto);
      return true;
    };
    jest.spyOn(process.stdout, 'write').mockImplementation(anotar);
    jest.spyOn(process.stderr, 'write').mockImplementation(anotar);
    for (const nivel of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      jest.spyOn(console, nivel).mockImplementation((...textos: unknown[]) => void anotar(textos.join(' ')));
    }
    jest.spyOn(process, 'exit').mockImplementation((codigo) => {
      throw new Salida(codigo);
    });
    crear = jest.spyOn(NestFactory, 'create');
  });

  afterEach(() => jest.restoreAllMocks());

  const arrancar = (cambios: Record<string, string | undefined>) =>
    iniciar(proceso, {
      ...VALIDAS,
      PUERTO_API: String(puertos[0]),
      PUERTO_WORKER: String(puertos[1]),
      ...cambios,
    });

  it('nombra en un solo mensaje las dos variables ausentes y termina con código 1', async () => {
    await expect(
      arrancar({ URL_BASE_DATOS: undefined, REINTENTOS_EXTERNOS: undefined }),
    ).rejects.toBeInstanceOf(Salida);
    expect(process.exit).toHaveBeenCalledWith(1);
    expect(escrito).toBe(
      ENCABEZADO +
        '- URL_BASE_DATOS: falta o no es una dirección de PostgreSQL válida\n' +
        '- REINTENTOS_EXTERNOS: debe ser un entero de 0 a 3\n',
    );
  });

  it('no muestra ningún valor recibido, tampoco las credenciales', async () => {
    await expect(
      arrancar({
        URL_BASE_DATOS: 'mysql://usuario:marca-secreta-uno@equipo-interno/base',
        URL_COLAS: 'http://:marca-secreta-dos@equipo-interno',
        LIMITE_ESPERA_EXTERNA_MS: '987654',
      }),
    ).rejects.toBeInstanceOf(Salida);
    for (const variable of ['URL_BASE_DATOS', 'URL_COLAS', 'LIMITE_ESPERA_EXTERNA_MS']) {
      expect(escrito).toContain(`- ${variable}: `);
    }
    expect(escrito).not.toMatch(/marca-secreta|equipo-interno|mysql|987654/);
  });

  it('no crea la aplicación ni abre ningún puerto', async () => {
    await expect(arrancar({ ENTORNO: undefined })).rejects.toBeInstanceOf(Salida);
    expect(crear).not.toHaveBeenCalled();
    for (const puerto of puertos) expect(await estaLibre(puerto)).toBe(true);
  });
});
