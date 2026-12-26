// Único lugar donde se arma una dirección del servidor. Vacía = el mismo origen que la web.
export function urlApi(ruta: string): string {
  // La referencia va completa para que la compilación la sustituya.
  return `${(process.env.NEXT_PUBLIC_URL_API ?? '').replace(/\/$/, '')}${ruta}`;
}
