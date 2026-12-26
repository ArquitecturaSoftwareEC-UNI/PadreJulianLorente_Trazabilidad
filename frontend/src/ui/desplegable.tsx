'use client';

// Desplegable de cabecera: se cierra con Esc, al pulsar fuera o desde dentro (research R-06).
import { type ReactNode, useEffect, useRef, useState } from 'react';

const BOTON =
  'h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50';

export function Desplegable({
  boton,
  etiqueta,
  claseBoton = BOTON,
  clase = 'w-80',
  alineado = 'derecha',
  children,
}: {
  /** Lo que se ve dentro del botón. */
  boton: ReactNode;
  /** Nombre del botón y de lo que abre. */
  etiqueta: string;
  claseBoton?: string;
  /** Ancho desde 640 px; por debajo ocupa la pantalla. */
  clase?: string;
  /** Borde del botón con el que se alinea lo que abre. */
  alineado?: 'izquierda' | 'derecha';
  children: (cerrar: () => void) => ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (evento: PointerEvent) => {
      if (!raiz.current?.contains(evento.target as Node)) setAbierto(false);
    };
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      setAbierto(false);
      disparador.current?.focus();
    };
    document.addEventListener('pointerdown', alPulsar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alPulsar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto]);

  return (
    <div ref={raiz} className="relative">
      <button
        ref={disparador}
        type="button"
        aria-label={etiqueta}
        title={etiqueta}
        aria-expanded={abierto}
        onClick={() => setAbierto((previo) => !previo)}
        className={`cursor-pointer ${claseBoton}`}
      >
        {boton}
      </button>
      {abierto && (
        <div
          role="group"
          aria-label={etiqueta}
          className={`absolute top-10 ${alineado === 'izquierda' ? 'left-0' : 'right-0'} z-40 rounded-xl border border-slate-200 bg-white p-4 text-[13px] shadow-xl max-sm:fixed max-sm:inset-x-3 max-sm:top-14 max-sm:w-auto ${clase}`}
        >
          {children(() => setAbierto(false))}
        </div>
      )}
    </div>
  );
}
