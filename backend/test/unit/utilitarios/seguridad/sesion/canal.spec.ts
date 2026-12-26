import { EventEmitter } from 'node:events';
import type { ConexionesValkey } from '../../../../../src/plataformas/valkey-redis/conexiones';
import { CanalDeCierresValkey } from '../../../../../src/utilitarios/seguridad/sesion/canal.valkey';

// research R-04: con las colas caídas cada petición protegida reintenta la suscripción; no deben acumularse escuchas.
class Escucha extends EventEmitter {
  fallos = 2;
  subscribe = jest.fn(() => (this.fallos-- > 0 ? Promise.reject(new Error('caída')) : Promise.resolve(1)));
}

it('los reintentos no acumulan escuchas, y cada cierre se entrega una sola vez', async () => {
  const escucha = new Escucha();
  const canal = new CanalDeCierresValkey({ para: () => escucha } as unknown as ConexionesValkey);
  const cerradas: string[] = [];
  const suscribir = () =>
    canal.suscribir(
      (referencia) => cerradas.push(referencia),
      () => undefined,
    );

  await expect(suscribir()).rejects.toThrow();
  await expect(suscribir()).rejects.toThrow();
  await suscribir();

  for (const evento of ['close', 'ready', 'message']) expect(escucha.listenerCount(evento)).toBe(1);
  escucha.emit('message', 'sesiones:cerradas', 'huella');
  expect(cerradas).toEqual(['huella']);
});
