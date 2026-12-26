import { NestFactory } from '@nestjs/core';
import { cargarConfiguracion } from '../../../../src/plataformas/proveedores-externos/configuracion';
import { ModuloProveedoresExternos } from '../../../../src/plataformas/proveedores-externos/proveedores-externos.modulo';
import {
  EXTRACTOR_GITLAB,
  EXTRACTOR_GLPI,
  EXTRACTOR_REDMINE,
  EXTRACTOR_SONARQUBE,
  type IExtractorSoloLectura,
} from '../../../../src/utilitarios/integracion-externa/contratos/puerto';
import { ModuloIntegracionExterna } from '../../../../src/utilitarios/integracion-externa/integracion-externa.modulo';

const VALIDAS = {
  ENTORNO: 'pruebas',
  PUERTO_API: '3000',
  PUERTO_WORKER: '3002',
  URL_BASE_DATOS: 'postgresql://usuario:clave-ficticia@localhost:5432/trazabilidad',
  URL_COLAS: 'redis://localhost:6379',
  INTERVALO_SINCRONIZACION_MINUTOS: '5',
  LIMITE_ESPERA_EXTERNA_MS: '10000',
  REINTENTOS_EXTERNOS: '2',
};
const TOKENS = [EXTRACTOR_REDMINE, EXTRACTOR_GLPI, EXTRACTOR_GITLAB, EXTRACTOR_SONARQUBE];
const CREDENCIALES = { clave: 'clave-ficticia' };

const arrancar = (cambios: Record<string, string> = {}) =>
  NestFactory.createApplicationContext(
    {
      module: class Raiz {},
      imports: [
        ModuloProveedoresExternos.registrar(cargarConfiguracion({ ...VALIDAS, ...cambios }, 'worker')),
        ModuloIntegracionExterna,
      ],
    },
    { logger: false, abortOnError: false },
  );

describe('ModuloIntegracionExterna', () => {
  it('con las fuentes simuladas enlaza cada token a su simulador y su escenario', async () => {
    const contexto = await arrancar({ SIMULADOR_ESCENARIOS: 'GitLab=esperaAgotada' });
    try {
      const extractores = TOKENS.map((token) => contexto.get<IExtractorSoloLectura<unknown>>(token));
      expect(extractores.map((e) => e.fuente)).toEqual(['Redmine', 'GLPI', 'GitLab', 'SonarQube']);
      const resultados = await Promise.all(
        extractores.map((e) => e.extraerRegistrosSoloLectura(CREDENCIALES)),
      );
      expect(resultados.map((r) => r.exito)).toEqual([true, true, false, true]);
      // Los reintentos salen de la configuración.
      await expect(extractores[0].reintentarExtraccionSoloLectura(3)).rejects.toThrow(RangeError);
    } finally {
      await contexto.close();
    }
  });

  it('un escenario desconocido impide arrancar', async () => {
    await expect(arrancar({ SIMULADOR_ESCENARIOS: 'GitLab=roto' })).rejects.toThrow(/SIMULADOR_ESCENARIOS/);
  });

  it('con las fuentes reales arranca, y extraer falla hasta que existan los adaptadores (010)', async () => {
    const reales = Object.fromEntries(
      ['REDMINE', 'GLPI', 'GITLAB', 'SONARQUBE'].flatMap((n) => [
        [`URL_${n}`, 'https://herramienta.example'],
        [`CLAVE_${n}`, 'clave-ficticia'],
      ]),
    );
    const contexto = await arrancar({
      ...reales,
      CLAVE_APLICACION_GLPI: 'clave-ficticia',
      FUENTES: 'reales',
    });
    try {
      for (const token of TOKENS) {
        const extractor = contexto.get<IExtractorSoloLectura<unknown>>(token);
        await expect(extractor.extraerRegistrosSoloLectura(CREDENCIALES)).rejects.toThrow(/010/);
        await expect(extractor.reintentarExtraccionSoloLectura(1)).rejects.toThrow(/010/);
      }
    } finally {
      await contexto.close();
    }
  });
});
