import { crearUsuarioAplicacion, USUARIO_APLICACION } from '../../../../src/plataformas/postgres/preparar';
import { RepositorioConsolidadoPrisma } from '../../../../src/utilitarios/persistencia/prisma/repositorio-prisma';
import { probarContrato } from '../../../unit/utilitarios/persistencia/contrato';
import { cliente, crearBaseDePruebas, variable } from '../../apoyo/base-de-datos';

// Con el usuario de la aplicación: los puertos funcionan con sus permisos, sin borrar ni reescribir historial.
probarContrato('PostgreSQL', async () => {
  const base = await crearBaseDePruebas();
  const clave = variable('CLAVE_BASE_DATOS_APLICACION');
  await crearUsuarioAplicacion(base.url, clave);
  const url = new URL(base.url);
  url.username = USUARIO_APLICACION;
  url.password = encodeURIComponent(clave);
  const db = cliente(url.toString());
  return {
    almacen: new RepositorioConsolidadoPrisma(() => db),
    cerrar: async () => {
      await db.$disconnect();
      await base.borrar();
    },
  };
});
