// Único lugar donde se arma una dirección del servidor y se llama a la API. Vacía = el mismo origen que la web.
export function urlApi(ruta: string): string {
  // La referencia va completa para que la compilación la sustituya.
  return `${(process.env.NEXT_PUBLIC_URL_API ?? '').replace(/\/$/, '')}${ruta}`;
}

// Sesión (specs/004-acceso-privacidad/contracts/acceso.md «En la web»): toda llamada a la API va por aquí.
const oyentes = new Set<() => void>();

/** Avisa cuando la API deja de aceptar la sesión. Devuelve cómo dejar de escuchar. */
export function alPerderSesion(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => void oyentes.delete(oyente);
}

/** «fetch» a la API con la sesión; ante 401 o 403 avisa y la web vuelve a la pantalla de acceso. */
export async function pedirApi(ruta: string, opciones: RequestInit = {}): Promise<Response> {
  const respuesta = await fetch(urlApi(ruta), { ...opciones, credentials: 'include' });
  if (respuesta.status === 401 || respuesta.status === 403) for (const oyente of oyentes) oyente();
  return respuesta;
}

/** Flujo de eventos con la sesión. No use «onerror»: comprueba la sesión, porque el flujo no informa el motivo. */
export function abrirEventos(ruta: string): EventSource {
  const flujo = new EventSource(urlApi(ruta), { withCredentials: true });
  // Sin red no se sabe si hay sesión: el propio flujo se reintenta.
  flujo.onerror = () => void pedirApi('/api/sesion').catch(() => undefined);
  return flujo;
}
