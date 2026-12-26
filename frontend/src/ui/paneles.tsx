'use client';

// Qué panel o ventana está a la vista: uno a la vez, y cualquier área puede abrirlo (FR-018, data-model «Panel
// abierto»). Al cerrar, el foco vuelve a quien abrió el primero.
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';

export interface Relacionado {
  codigo: string;
  etiqueta: string;
}

export type PanelAbierto =
  | { tipo: 'auditoria'; codigo: string; relacionados: Relacionado[] }
  | { tipo: 'alertas' }
  | { tipo: 'reporte' };

export interface Paneles {
  abrirAuditoria: (codigo: string, relacionados?: Relacionado[]) => void;
  abrirAlertas: () => void;
  abrirReporte: () => void;
  cerrar: () => void;
}

const Acciones = createContext<Paneles | null>(null);
const Abierto = createContext<PanelAbierto | null>(null);

export function ProveedorPaneles({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<PanelAbierto | null>(null);
  const origen = useRef<HTMLElement | null>(null);

  const acciones = useMemo<Paneles>(() => {
    const abrir = (nuevo: PanelAbierto) => {
      // Con un panel ya abierto, el foco está dentro de él: no es el origen.
      origen.current ??= document.activeElement as HTMLElement | null;
      setPanel(nuevo);
    };
    return {
      abrirAuditoria: (codigo, relacionados = []) => abrir({ tipo: 'auditoria', codigo, relacionados }),
      abrirAlertas: () => abrir({ tipo: 'alertas' }),
      abrirReporte: () => abrir({ tipo: 'reporte' }),
      cerrar: () => setPanel(null),
    };
  }, []);

  useEffect(() => {
    if (panel) return;
    origen.current?.focus();
    origen.current = null;
  }, [panel]);

  return (
    <Acciones.Provider value={acciones}>
      <Abierto.Provider value={panel}>{children}</Abierto.Provider>
    </Acciones.Provider>
  );
}

export function usePaneles(): Paneles {
  const acciones = useContext(Acciones);
  if (!acciones) throw new Error('«usePaneles» solo funciona dentro de «ProveedorBase»');
  return acciones;
}

/** Para el marco, que dibuja el panel. */
export const usePanelAbierto = (): PanelAbierto | null => useContext(Abierto);
