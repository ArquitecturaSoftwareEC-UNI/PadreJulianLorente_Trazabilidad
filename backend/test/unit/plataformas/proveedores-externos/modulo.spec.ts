import { Inject, Injectable, Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { iniciar } from '../../../../src/iniciar';
import {
  cargarConfiguracion,
  type ConfiguracionEntorno,
  type Proceso,
} from '../../../../src/plataformas/proveedores-externos/configuracion';
import {
  CONFIGURACION,
  ModuloProveedoresExternos,
  PROCESO,
} from '../../../../src/plataformas/proveedores-externos/proveedores-externos.modulo';
import { puertoLibre } from '../../puertos';

const VALIDAS = {
  ENTORNO: 'pruebas',
  PUERTO_API: '3000',
  PUERTO_WORKER: '3002',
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

@Injectable()
class Consumidor {
  constructor(
    @Inject(CONFIGURACION) readonly configuracion: ConfiguracionEntorno,
    @Inject(PROCESO) readonly proceso: Proceso,
  ) {}
}

/** Un módulo cualquiera, que no importa nada: así lo usarán las demás capas. */
@Module({ providers: [Consumidor] })
class ModuloConsumidor {}

describe('ModuloProveedoresExternos', () => {
  it.each<Proceso>(['api', 'worker'])(
    'entrega la configuración y el nombre del proceso %s',
    async (proceso) => {
      const configuracion = cargarConfiguracion(VALIDAS, proceso);
      const contexto = await NestFactory.createApplicationContext(
        {
          module: class Raiz {},
          imports: [ModuloProveedoresExternos.registrar(configuracion), ModuloConsumidor],
        },
        { logger: false },
      );
      try {
        expect(contexto.get(Consumidor).configuracion).toBe(configuracion);
        expect(contexto.get(Consumidor).proceso).toBe(proceso);
      } finally {
        await contexto.close();
      }
    },
  );

  it('al iniciar un proceso quedan inyectables las variables recibidas, ya validadas', async () => {
    Logger.overrideLogger(false);
    const aplicacion = await iniciar('worker', {
      ...VALIDAS,
      PUERTO_API: String(await puertoLibre()),
      PUERTO_WORKER: String(await puertoLibre()),
      LIMITE_ESPERA_EXTERNA_MS: '1234',
    });
    try {
      expect(aplicacion.get<ConfiguracionEntorno>(CONFIGURACION).LIMITE_ESPERA_EXTERNA_MS).toBe(1234);
      expect(aplicacion.get(PROCESO)).toBe('worker');
    } finally {
      await aplicacion.close();
    }
  });
});
