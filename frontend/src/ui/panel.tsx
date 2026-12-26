'use client';

// Panel lateral y ventana del prototipo sobre «<dialog>», que ya da foco contenido, Esc y fondo inerte (research
// R-06). Reciben «alCerrar», así no dependen de quién los abre; se muestran mientras están montados.
import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';
import { textos } from '../textos/catalogo';
import { AvisoEnDialogo } from './aviso';

interface Comunes {
  titulo: string;
  alCerrar: () => void;
  pie?: ReactNode;
  children: ReactNode;
}

function BotonCerrar({ alCerrar }: { alCerrar: () => void }) {
  const { base } = textos;
  return (
    <button
      type="button"
      onClick={alCerrar}
      aria-label={base.cerrar}
      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    >
      <span aria-hidden="true" className="font-code text-[11px] text-slate-400 max-sm:hidden">
        {base.teclaCerrar}
      </span>
      <span aria-hidden="true">✕</span>
    </button>
  );
}

function Dialogo({
  alCerrar,
  clase,
  etiquetadoPor,
  children,
}: {
  alCerrar: () => void;
  clase: string;
  etiquetadoPor: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  // De «layout»: al desmontar, el diálogo se cierra aún en la página y el navegador devuelve el foco.
  useLayoutEffect(() => {
    const dialogo = ref.current!;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={etiquetadoPor}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
      // Algunos navegadores cierran sin preguntar al repetir Esc.
      onClose={() => {
        if (!ref.current?.open) alCerrar();
      }}
      // El fondo pertenece al propio diálogo; lo de dentro lo cubren sus hijos.
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) alCerrar();
      }}
      className={`flex-col overflow-hidden bg-white p-0 text-ink shadow-2xl backdrop:bg-slate-950/30 backdrop:backdrop-blur-[1px] open:flex ${clase}`}
    >
      {children}
      <AvisoEnDialogo />
    </dialog>
  );
}

const ANCHOS = {
  auditoria: 'sm:max-w-[580px] lg:max-w-[650px]',
  alertas: 'sm:max-w-[500px] lg:max-w-[560px]',
};

export function PanelLateral({
  titulo,
  ancho,
  alCerrar,
  antetitulo,
  subtitulo,
  encabezado,
  pie,
  children,
}: Comunes & {
  ancho: keyof typeof ANCHOS;
  /** Línea sobre el título. */
  antetitulo?: ReactNode;
  subtitulo?: ReactNode;
  /** Zona fija bajo la cabecera: barra propia del panel. */
  encabezado?: ReactNode;
}) {
  const idTitulo = useId();
  return (
    <Dialogo
      alCerrar={alCerrar}
      etiquetadoPor={idTitulo}
      clase={`fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-full max-w-full border-l border-slate-200 ${ANCHOS[ancho]}`}
    >
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200/80 px-6 py-4">
        <div className="min-w-0">
          {antetitulo && <div className="mb-1 text-[13px] text-slate-600">{antetitulo}</div>}
          <h2 id={idTitulo} className="text-base leading-snug font-semibold tracking-tight text-slate-950">
            {titulo}
          </h2>
          {subtitulo && <p className="mt-0.5 text-[13px] text-slate-600">{subtitulo}</p>}
        </div>
        <BotonCerrar alCerrar={alCerrar} />
      </div>
      {encabezado && <div className="shrink-0">{encabezado}</div>}
      <div className="flex-1 overflow-y-auto">{children}</div>
      {pie && <div className="shrink-0 border-t border-slate-200/80 bg-white px-6 py-3.5">{pie}</div>}
    </Dialogo>
  );
}

export function Ventana({ titulo, subtitulo, alCerrar, pie, children }: Comunes & { subtitulo?: ReactNode }) {
  const idTitulo = useId();
  return (
    <Dialogo
      alCerrar={alCerrar}
      etiquetadoPor={idTitulo}
      clase="fixed inset-0 m-auto h-fit max-h-[88vh] w-[calc(100%-2rem)] max-w-3xl rounded-2xl border border-slate-200"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 px-6 py-4">
        <div className="min-w-0">
          <h2 id={idTitulo} className="text-base font-semibold tracking-tight text-slate-950">
            {titulo}
          </h2>
          {subtitulo && <p className="mt-0.5 text-[13px] text-slate-600">{subtitulo}</p>}
        </div>
        <BotonCerrar alCerrar={alCerrar} />
      </div>
      <div className="overflow-y-auto p-6 text-sm">{children}</div>
      {pie && <div className="shrink-0 border-t border-slate-200/70 bg-canvas px-6 py-4">{pie}</div>}
    </Dialogo>
  );
}
