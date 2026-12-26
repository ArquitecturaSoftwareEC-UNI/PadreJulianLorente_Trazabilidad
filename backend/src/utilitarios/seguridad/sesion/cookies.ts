// Cookies del acceso (specs/004-acceso-privacidad, research R-02). Fuera de «local» llevan «__Host-» y «Secure»; en
// «local» se sirve sin cifrado y no todos los navegadores aceptan «Secure» ahí.

export type Cookie = 'sesion' | 'ingreso';

export const nombreDeCookie = (cookie: Cookie, local: boolean): string =>
  local ? cookie : `__Host-${cookie}`;

/** «duracionS» 0 la retira; sin duración, vive lo que el navegador abierto. */
export function cabeceraDeCookie(
  cookie: Cookie,
  valor: string,
  { local, duracionS }: { local: boolean; duracionS?: number },
): string {
  const partes = [`${nombreDeCookie(cookie, local)}=${valor}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (!local) partes.push('Secure');
  if (duracionS !== undefined) partes.push(`Max-Age=${duracionS}`);
  return partes.join('; ');
}

/** El valor de la cookie en la cabecera «Cookie» de una petición. */
export function leerCookie(cabecera: string | undefined, cookie: Cookie, local: boolean): string | undefined {
  const nombre = `${nombreDeCookie(cookie, local)}=`;
  const par = cabecera?.split(';').find((parte) => parte.trim().startsWith(nombre));
  return par?.trim().slice(nombre.length) || undefined;
}
