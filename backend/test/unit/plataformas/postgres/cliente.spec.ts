import { ClientePostgres } from '../../../../src/plataformas/postgres/cliente';

// T028: los procesos arrancan sin base y la aplicación nunca usa la conexión del propietario.
const URL_APLICACION = 'postgresql://usuario:clave-ficticia@localhost:1/trazabilidad';

describe('ClientePostgres', () => {
  const entorno = { ...process.env };
  afterEach(() => {
    process.env = { ...entorno };
  });

  it('se crea sin conectarse y se cierra aunque nunca se haya usado', async () => {
    process.env.URL_BASE_DATOS = URL_APLICACION;
    const cliente = new ClientePostgres();
    await expect(cliente.onModuleDestroy()).resolves.toBeUndefined();
  });

  it('crea un solo cliente, al primer uso', () => {
    process.env.URL_BASE_DATOS = URL_APLICACION;
    const cliente = new ClientePostgres();
    expect(cliente.db).toBe(cliente.db);
  });

  it('sin URL_BASE_DATOS falla al usarse, aunque exista la del propietario', () => {
    delete process.env.URL_BASE_DATOS;
    process.env.URL_BASE_DATOS_MIGRACION = URL_APLICACION;
    const cliente = new ClientePostgres();
    expect(() => cliente.db).toThrow('URL_BASE_DATOS');
  });
});
