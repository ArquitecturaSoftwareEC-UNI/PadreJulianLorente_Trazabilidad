import { RepositorioConsolidadoMemoria } from '../../../../src/utilitarios/persistencia/memoria/repositorio-memoria';
import { probarContrato } from './contrato';

probarContrato('memoria', async () => ({
  almacen: new RepositorioConsolidadoMemoria(),
  cerrar: async () => undefined,
}));
