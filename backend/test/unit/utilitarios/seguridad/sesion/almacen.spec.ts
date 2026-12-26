import { AlmacenSesionesMemoria } from '../../../../../src/utilitarios/seguridad/sesion/almacen.memoria';
import { huella, venceEn } from '../../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import { contratoDelAlmacen, LIMITES, sesionNueva } from './contrato-almacen';

describe('AlmacenSesionesMemoria', () => {
  contratoDelAlmacen(({ ahora }) => new AlmacenSesionesMemoria(LIMITES, ahora));
});

it('la huella es SHA-256 y no contiene el valor del navegador', () => {
  expect(huella('valor')).toMatch(/^[0-9a-f]{64}$/);
  expect(huella('valor')).toBe(huella('valor'));
  expect(huella('valor')).not.toBe(huella('valor '));
});

it('vence con lo que ocurra antes: inactividad o máximo', () => {
  const datos = sesionNueva(0);
  expect(venceEn(datos, LIMITES)).toBe(30 * 60_000);
  expect(venceEn({ ...datos, actividadEn: 8 * 3_600_000 - 1 }, LIMITES)).toBe(8 * 3_600_000);
});
