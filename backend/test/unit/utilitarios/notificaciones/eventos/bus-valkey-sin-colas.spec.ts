import { Logger } from '@nestjs/common';
import type { ConfiguracionEntorno } from '../../../../../src/plataformas/proveedores-externos/configuracion';
import { ConexionesValkey } from '../../../../../src/plataformas/valkey-redis/conexiones';
import { BusValkey } from '../../../../../src/utilitarios/notificaciones/eventos/bus-valkey';
import { puertoLibre } from '../../../puertos';
import { aviso, reposo } from './contrato-bus';

// Con Valkey caído, quien consolida no se entera más que por un «false» (contracts/eventos.md).
it('sin colas: publicar responde «false» antes de 2 s y el apagado no se cuelga', async () => {
  const avisos = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  const consola = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const URL_COLAS = `redis://127.0.0.1:${await puertoLibre()}`;
  const conexiones = new ConexionesValkey({ URL_COLAS } as ConfiguracionEntorno);
  const bus = new BusValkey(conexiones);
  bus.suscribir('alertas', () => Promise.resolve());
  bus.suscribir('tablero', () => Promise.resolve());

  const inicio = Date.now();
  await expect(bus.publicar(aviso('c1'))).resolves.toBe(false);
  expect(Date.now() - inicio).toBeLessThan(2000);

  await reposo(300);
  const cierre = Date.now();
  await bus.onModuleDestroy();
  await conexiones.onApplicationShutdown();
  expect(Date.now() - cierre).toBeLessThan(4000);
  expect(String(avisos.mock.calls)).not.toContain('127.0.0.1');
  expect(consola).not.toHaveBeenCalled();
  jest.restoreAllMocks();
}, 15_000);
