// La sesión en la web: consultarla, avisar la actividad y cerrarla (specs/004-acceso-privacidad, research R-03).
import type { CierreSesion, Sesion } from '../contratos';
import { pedirApi } from '../contratos/api';

const MINUTO_MS = 60_000;
/** Con el reloj del equipo adelantado, «venceEn» ya pasó: no se vuelve a preguntar sin pausa. */
const ESPERA_MINIMA_MS = 5_000;
const ACTIVIDAD = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;

/** «null» si no hay sesión o no se puede comprobar: ante la duda no se muestran datos. */
export async function consultarSesion(): Promise<Sesion | null> {
  try {
    const respuesta = await pedirApi('/api/sesion');
    return respuesta.ok ? ((await respuesta.json()) as Sesion) : null;
  } catch {
    return null;
  }
}

/** Rechaza si la sesión no quedó cerrada. */
export async function cerrarSesion(): Promise<CierreSesion> {
  const respuesta = await pedirApi('/api/sesion/cierre', { method: 'POST' });
  if (!respuesta.ok) throw new Error('La sesión no se cerró');
  return (await respuesta.json()) as CierreSesion;
}

/** Comprueba la sesión a la hora en que vence. Devuelve cómo dejar de esperar. */
export function alVencer(venceEn: string, comprobar: () => void): () => void {
  const espera = Math.max(Date.parse(venceEn) - Date.now(), ESPERA_MINIMA_MS);
  const temporizador = setTimeout(comprobar, espera);
  return () => clearTimeout(temporizador);
}

/**
 * Avisa a la API cuando la persona interactúa, como máximo una vez por minuto y sin perder la última vez. Solo esto
 * renueva la sesión. Devuelve cómo dejar de avisar.
 */
export function vigilarActividad(alRenovar: (sesion: Sesion) => void): () => void {
  let espera: ReturnType<typeof setTimeout> | undefined;
  let pendiente = false;
  let vigente = true;

  async function avisar(): Promise<void> {
    espera = setTimeout(() => {
      espera = undefined;
      if (!pendiente) return;
      pendiente = false;
      void avisar();
    }, MINUTO_MS);
    try {
      const respuesta = await pedirApi('/api/sesion/actividad', { method: 'POST' });
      if (respuesta.ok && vigente) alRenovar((await respuesta.json()) as Sesion);
    } catch {
      // Sin red: se intenta con la siguiente actividad.
    }
  }

  const alInteractuar = () => {
    if (espera) pendiente = true;
    else void avisar();
  };

  for (const evento of ACTIVIDAD) window.addEventListener(evento, alInteractuar, { passive: true });
  return () => {
    vigente = false;
    clearTimeout(espera);
    for (const evento of ACTIVIDAD) window.removeEventListener(evento, alInteractuar);
  };
}
