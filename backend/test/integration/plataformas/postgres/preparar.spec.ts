import { crearUsuarioAplicacion, USUARIO_APLICACION } from '../../../../src/plataformas/postgres/preparar';
import { type BaseDePruebas, cliente, crearBaseDePruebas, variable } from '../../apoyo/base-de-datos';

// R-09: la aplicación se conecta con un usuario propio y sin privilegios.
const CLAVE = variable('CLAVE_BASE_DATOS_APLICACION');

let base: BaseDePruebas;
beforeAll(async () => {
  base = await crearBaseDePruebas();
  await crearUsuarioAplicacion(base.url, CLAVE);
  await crearUsuarioAplicacion(base.url, CLAVE);
}, 120_000);
afterAll(async () => base.borrar(), 60_000);

/** Cliente conectado como la aplicación, con la clave indicada. */
function comoAplicacion(clave: string) {
  const url = new URL(base.url);
  url.username = USUARIO_APLICACION;
  url.password = encodeURIComponent(clave);
  return cliente(url.toString());
}

describe('usuario de la aplicación', () => {
  it('entra con la clave del entorno, sin privilegios, y no puede borrar', async () => {
    const db = comoAplicacion(CLAVE);
    try {
      const [sesion] = await db.$queryRaw<{ usuario: string; superusuario: string }[]>`
        SELECT current_user::text AS usuario, current_setting('is_superuser') AS superusuario`;
      expect(sesion).toEqual({ usuario: USUARIO_APLICACION, superusuario: 'off' });
      await db.moduloFinanciero.create({ data: { codigoModulo: 'MOD-NOM', nombreCore: 'Nomina' } });
      await expect(db.moduloFinanciero.deleteMany()).rejects.toThrow(/permission denied|denied access/);
      await expect(db.$executeRawUnsafe('CREATE TABLE intrusa (id int)')).rejects.toThrow(
        /permission denied/,
      );
    } finally {
      await db.$disconnect();
    }
  });

  it('otra clave no entra', async () => {
    const db = comoAplicacion(`${CLAVE}-otra`);
    try {
      await expect(db.$queryRaw`SELECT 1`).rejects.toThrow();
    } finally {
      await db.$disconnect();
    }
  });

  it('una clave con caracteres fuera de ASCII se rechaza sin mostrarla', async () => {
    await expect(crearUsuarioAplicacion(base.url, 'clave-ñ-ficticia')).rejects.toThrow(/ASCII/);
    await expect(crearUsuarioAplicacion(base.url, 'clave-ñ-ficticia')).rejects.not.toThrow(/ficticia/);
  });
});
