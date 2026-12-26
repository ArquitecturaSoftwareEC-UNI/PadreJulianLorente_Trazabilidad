// Flujo de eventos del servidor para «@Sse», que exige un «Observable»: los dominios no pueden importar «rxjs».
import type { MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';

/** «suscribir» se llama al abrir la conexión y devuelve cómo soltarla; se suelta al cerrarla. */
export function flujoDeEventos<T extends object>(
  nombre: string,
  suscribir: (emitir: (datos: T) => void) => () => void,
): Observable<MessageEvent> {
  return new Observable<MessageEvent>((suscriptor) => {
    const cancelar = suscribir((data) => suscriptor.next({ type: nombre, data }));
    return () => cancelar();
  });
}
