'use client';

// El canal en vivo (specs/005, research R-05), sobre «abrirEventos», que ya comprueba la sesión si falla. Se cierra al
// desmontar: al terminar la sesión no queda ninguno abierto (RNF-011).
import { useEffect, useRef } from 'react';
import { abrirEventos } from '../contratos/api';

const ESPERA_INICIAL_MS = 5_000;
const ESPERA_MAXIMA_MS = 60_000;

export function useEnVivo<T = unknown>(
  ruta: string | null,
  manejadores: {
    /** Nombre del evento del servidor. */
    evento: string;
    /** En cada apertura y reapertura: aquí se pide el estado completo. */
    alAbrir: () => void;
    alRecibir: (datos: T) => void;
  },
): void {
  const { evento } = manejadores;
  // Cambiar las funciones no debe reabrir el canal.
  const actuales = useRef(manejadores);
  useEffect(() => {
    actuales.current = manejadores;
  });

  useEffect(() => {
    if (ruta === null) return;
    let flujo: EventSource;
    let reapertura: ReturnType<typeof setTimeout> | undefined;
    let espera = ESPERA_INICIAL_MS;

    const abrir = () => {
      flujo = abrirEventos(ruta);
      flujo.addEventListener('open', () => {
        espera = ESPERA_INICIAL_MS;
        actuales.current.alAbrir();
      });
      flujo.addEventListener(evento, (mensaje) => {
        let datos: T;
        try {
          datos = JSON.parse((mensaje as MessageEvent<string>).data) as T;
        } catch {
          return;
        }
        actuales.current.alRecibir(datos);
      });
      flujo.addEventListener('error', () => {
        // Ante un corte reintenta el navegador; tras una respuesta de error el canal queda cerrado.
        if (flujo.readyState !== EventSource.CLOSED) return;
        reapertura = setTimeout(abrir, espera);
        espera = Math.min(espera * 2, ESPERA_MAXIMA_MS);
      });
    };

    abrir();
    return () => {
      clearTimeout(reapertura);
      flujo.close();
    };
  }, [ruta, evento]);
}
