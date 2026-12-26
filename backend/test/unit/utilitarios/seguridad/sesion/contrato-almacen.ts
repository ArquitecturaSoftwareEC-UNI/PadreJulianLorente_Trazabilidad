// «Estado temporal en Valkey» (specs/004-acceso-privacidad/data-model.md): la misma batería para memoria y Valkey.
import {
  type DatosSesion,
  huella,
  type IAlmacenSesiones,
  type LimitesSesion,
} from '../../../../../src/utilitarios/seguridad/sesion/almacen.puerto';

export interface Reloj {
  ahora: () => number;
  avanzar: (ms: number) => void;
}

export function reloj(): Reloj {
  let actual = Date.now();
  return { ahora: () => actual, avanzar: (ms) => (actual += ms) };
}

export const LIMITES: LimitesSesion = { inactividadMinutos: 30, maximaHoras: 8 };
const MINUTO = 60_000;
const HORA = 60 * MINUTO;

export function sesionNueva(ahora: number): DatosSesion {
  return {
    usuarioInstitucional: 'jefatura.ficticia',
    nombre: 'Jefatura Ficticia',
    rolAutorizado: 'Jefe de Desarrollo',
    ingresoEn: ahora,
    actividadEn: ahora,
  };
}

export function contratoDelAlmacen(crear: (reloj: Reloj) => IAlmacenSesiones): void {
  let tiempo: Reloj;
  let almacen: IAlmacenSesiones;
  const ref = huella('valor-del-navegador');
  const ingreso = { state: 'estado', nonce: 'unico', verificador: 'verificador' };

  beforeEach(() => {
    tiempo = reloj();
    almacen = crear(tiempo);
  });

  it('entrega la sesión guardada y nada para una desconocida', async () => {
    const datos = sesionNueva(tiempo.ahora());
    await almacen.crear(ref, datos);
    await expect(almacen.leer(ref)).resolves.toEqual(datos);
    await expect(almacen.leer(huella('otro'))).resolves.toBeNull();
  });

  it('vence justo a los 30 minutos sin actividad', async () => {
    await almacen.crear(ref, sesionNueva(tiempo.ahora()));
    tiempo.avanzar(30 * MINUTO - 1);
    await expect(almacen.leer(ref)).resolves.not.toBeNull();
    tiempo.avanzar(1);
    await expect(almacen.leer(ref)).resolves.toBeNull();
  });

  it('leer no renueva', async () => {
    await almacen.crear(ref, sesionNueva(tiempo.ahora()));
    tiempo.avanzar(29 * MINUTO);
    await almacen.leer(ref);
    tiempo.avanzar(MINUTO);
    await expect(almacen.leer(ref)).resolves.toBeNull();
  });

  it('renovar reinicia la inactividad', async () => {
    await almacen.crear(ref, sesionNueva(tiempo.ahora()));
    tiempo.avanzar(29 * MINUTO);
    await expect(almacen.renovar(ref)).resolves.toMatchObject({ actividadEn: tiempo.ahora() });
    tiempo.avanzar(29 * MINUTO);
    await expect(almacen.leer(ref)).resolves.not.toBeNull();
  });

  it('vence justo a las 8 horas del ingreso aunque haya actividad', async () => {
    await almacen.crear(ref, sesionNueva(tiempo.ahora()));
    const fin = tiempo.ahora() + 8 * HORA;
    while (fin - tiempo.ahora() > 20 * MINUTO) {
      tiempo.avanzar(20 * MINUTO);
      await expect(almacen.renovar(ref)).resolves.not.toBeNull();
    }
    tiempo.avanzar(fin - tiempo.ahora() - 1);
    await expect(almacen.leer(ref)).resolves.not.toBeNull();
    tiempo.avanzar(1);
    await expect(almacen.leer(ref)).resolves.toBeNull();
    await expect(almacen.renovar(ref)).resolves.toBeNull();
  });

  it('renovar no revive una sesión cerrada, vencida ni inexistente', async () => {
    await almacen.crear(ref, sesionNueva(tiempo.ahora()));
    await almacen.borrar(ref);
    await expect(almacen.renovar(ref)).resolves.toBeNull();
    await expect(almacen.leer(ref)).resolves.toBeNull();

    await almacen.crear(ref, sesionNueva(tiempo.ahora()));
    tiempo.avanzar(31 * MINUTO);
    await expect(almacen.renovar(ref)).resolves.toBeNull();
    await expect(almacen.renovar(huella('nunca'))).resolves.toBeNull();
  });

  it('borrar dos veces no falla', async () => {
    await almacen.crear(ref, sesionNueva(tiempo.ahora()));
    await almacen.borrar(ref);
    await expect(almacen.borrar(ref)).resolves.toBeUndefined();
  });

  it('un ingreso en curso se entrega una sola vez', async () => {
    await almacen.guardarIngreso(ref, ingreso);
    const dos = await Promise.all([almacen.consumirIngreso(ref), almacen.consumirIngreso(ref)]);
    expect(dos.filter(Boolean)).toEqual([ingreso]);
    await expect(almacen.consumirIngreso(ref)).resolves.toBeNull();
  });

  it('un ingreso en curso vence a los 5 minutos', async () => {
    await almacen.guardarIngreso(ref, ingreso);
    tiempo.avanzar(5 * MINUTO);
    await expect(almacen.consumirIngreso(ref)).resolves.toBeNull();
  });
}
