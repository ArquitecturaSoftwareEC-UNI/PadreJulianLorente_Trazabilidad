import { UsuarioGestion } from '../../../../src/dominios/alertas-gobierno-pmo/usuario-gestion';
import { ErrorOperacionNoImplementada } from '../../../../src/utilitarios/validaciones/operacion-no-implementada';

// specs/004 FR-027: los lotes implementan estas operaciones desde sus carpetas, sin tocar el dominio congelado.
const datos = {
  usuarioInstitucional: 'jefatura.ficticia',
  rolAutorizado: 'Jefe de Desarrollo',
  filtrosCombinadosActivos: '{"modulo":"SWI"}',
};

it('consultar y filtrar usa su puerto, que recibe al usuario con sus filtros', async () => {
  const tablero = { consultarYFiltrarTablero: jest.fn().mockResolvedValue([]) };
  const usuario = new UsuarioGestion(datos, { tablero });
  await expect(usuario.consultarYFiltrarTablero()).resolves.toEqual([]);
  expect(tablero.consultarYFiltrarTablero).toHaveBeenCalledWith(usuario);
});

it('gestionar una alerta usa su puerto', async () => {
  const alertas = { gestionarAlertaOperativa: jest.fn().mockResolvedValue(true) };
  const usuario = new UsuarioGestion(datos, { alertas });
  await expect(usuario.gestionarAlertaOperativa()).resolves.toBe(true);
  expect(alertas.gestionarAlertaOperativa).toHaveBeenCalledWith(usuario);
});

it.each(['consultarYFiltrarTablero', 'gestionarAlertaOperativa'] as const)(
  'sin puerto, «%s» sigue fallando a la vista',
  async (operacion) => {
    const error = await new UsuarioGestion(datos)[operacion]().catch((motivo: unknown) => motivo);
    expect(error).toBeInstanceOf(ErrorOperacionNoImplementada);
    expect(error).toMatchObject({ clase: 'UsuarioGestion', operacion });
  },
);
