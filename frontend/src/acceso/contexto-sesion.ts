'use client';

// Lo que la puerta de acceso entrega a la vista: quién ingresó y cómo salir (specs/005, research R-07).
import { createContext, useContext } from 'react';
import type { Sesion } from '../contratos';

export interface SesionEnCurso {
  sesion: Sesion;
  cerrar: () => void;
  /** El último intento de cierre falló: la sesión sigue abierta. */
  sinCerrar: boolean;
}

export const ContextoSesion = createContext<SesionEnCurso | null>(null);

export function useSesion(): SesionEnCurso {
  const contexto = useContext(ContextoSesion);
  if (!contexto) throw new Error('«useSesion» solo funciona dentro de «PuertaDeAcceso»');
  return contexto;
}
