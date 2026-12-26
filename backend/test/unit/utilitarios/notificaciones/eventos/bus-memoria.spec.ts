import { Logger } from '@nestjs/common';
import { BusEnMemoria } from '../../../../../src/utilitarios/notificaciones/eventos/bus-memoria';
import { contratoDelBus } from './contrato-bus';

// En memoria, todas las «instancias» son el mismo objeto: cada suscripción hace de proceso.
describe('BusEnMemoria', () => {
  beforeAll(() => Logger.overrideLogger(false));

  contratoDelBus(() => {
    const bus = new BusEnMemoria();
    return Promise.resolve({
      instancia: () => bus,
      asentar: () => Promise.resolve(),
      cortar: () => bus.recuperarDifusion(),
      cerrar: () => Promise.resolve(),
    });
  });
});
