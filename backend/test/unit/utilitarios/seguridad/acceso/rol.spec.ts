import { identidadDe, type ReglasDeIdentidad } from '../../../../../src/utilitarios/seguridad/acceso/rol';

// data-model.md «usuario_gestion»: cuenta, nombre y rol salen de la credencial del proveedor.
const REGLAS: ReglasDeIdentidad = {
  atributoCuenta: 'preferred_username',
  atributoRol: 'groups',
  valorJefe: 'jefatura-desarrollo',
  valorPmo: 'pmo',
};
const datos = (cambios: Record<string, unknown> = {}) => ({
  preferred_username: 'jefatura.ficticia',
  name: 'Jefatura Ficticia',
  groups: ['jefatura-desarrollo'],
  ...cambios,
});
const identidad = (rolAutorizado: string, nombre = 'Jefatura Ficticia') => ({
  resultado: 'autorizada',
  usuarioInstitucional: 'jefatura.ficticia',
  nombre,
  rolAutorizado,
});

it.each([
  ['una lista', ['otro', 'jefatura-desarrollo'], 'Jefe de Desarrollo'],
  ['un texto', 'pmo', 'PMO'],
  ['ambos roles', ['pmo', 'jefatura-desarrollo'], 'Jefe de Desarrollo'],
])('lee el rol de %s', (_caso, groups, rol) => {
  expect(identidadDe(datos({ groups }), REGLAS)).toEqual(identidad(rol));
});

it('admite una ruta con puntos', () => {
  const reglas = { ...REGLAS, atributoRol: 'realm_access.roles' };
  expect(identidadDe(datos({ realm_access: { roles: ['pmo'] } }), reglas)).toEqual(identidad('PMO'));
});

it('admite un atributo cuyo nombre lleva puntos', () => {
  const atributoRol = 'https://identidad.example/roles';
  const resultado = identidadDe(datos({ [atributoRol]: ['pmo'] }), { ...REGLAS, atributoRol });
  expect(resultado).toEqual(identidad('PMO'));
});

it.each([
  ['sin el atributo', undefined],
  ['con otro rol', ['desarrollo']],
  ['con una lista vacía', []],
  ['con un valor que solo lo contiene', 'pmo-externa'],
  ['con otra escritura', 'PMO'],
  ['con un objeto', { pmo: true }],
])('no autoriza %s', (_caso, groups) => {
  expect(identidadDe(datos({ groups }), REGLAS)).toEqual({ resultado: 'sin-rol' });
});

it.each([undefined, '', 7, ['jefatura.ficticia']])('rechaza una cuenta %j', (preferred_username) => {
  expect(identidadDe(datos({ preferred_username }), REGLAS)).toEqual({ resultado: 'sin-cuenta' });
});

it.each([undefined, '', 7])('con un nombre %j muestra la cuenta', (name) => {
  expect(identidadDe(datos({ name }), REGLAS)).toEqual(identidad('Jefe de Desarrollo', 'jefatura.ficticia'));
});

it('no sigue rutas heredadas de los objetos', () => {
  const reglas = { ...REGLAS, atributoCuenta: 'constructor.name' };
  expect(identidadDe(datos(), reglas)).toEqual({ resultado: 'sin-cuenta' });
});
