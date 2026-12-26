import { UsuarioGestion } from '../../../../src/dominios/alertas-gobierno-pmo/usuario-gestion';

// vista-logica §4.15 «autenticarSesionTLS13»: responde si esa sesión está vigente y autorizada (FR-007).
const datos = { usuarioInstitucional: 'pmo.ficticia', rolAutorizado: 'PMO' };

it.each([true, false])('responde lo que dice el verificador de la sesión (%s)', async (vigente) => {
  const sesion = { vigenteYAutorizada: jest.fn().mockResolvedValue(vigente) };
  await expect(new UsuarioGestion(datos, { sesion }).autenticarSesionTLS13()).resolves.toBe(vigente);
  expect(sesion.vigenteYAutorizada).toHaveBeenCalledTimes(1);
});

it('sin verificador no hay sesión', async () => {
  await expect(new UsuarioGestion(datos).autenticarSesionTLS13()).resolves.toBe(false);
});
