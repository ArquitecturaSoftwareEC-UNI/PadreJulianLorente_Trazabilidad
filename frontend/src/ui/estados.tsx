// Carga, vacío y fallo, iguales en toda la web (FR-014), según «zero-matches-view» del prototipo.
import type { CodigoError } from '../contratos';
import { IconoBuscar } from './iconos';
import { textosBase } from './textos';

export function Cargando() {
  return (
    <p role="status" className="py-20 text-center text-sm text-slate-600">
      {textosBase.cargando}
    </p>
  );
}

export function Vacio({
  titulo,
  detalle,
  accion,
}: {
  titulo: string;
  detalle?: string;
  accion?: { texto: string; alPulsar: () => void };
}) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <IconoBuscar clase="w-5 h-5" />
      </div>
      <h2 className="text-base font-semibold text-slate-950">{titulo}</h2>
      {detalle && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{detalle}</p>}
      {accion && (
        <button
          type="button"
          onClick={accion.alPulsar}
          className="mt-5 h-9 cursor-pointer rounded-lg bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy-hover"
        >
          {accion.texto}
        </button>
      )}
    </div>
  );
}

export function Fallo({ codigo, reintentar }: { codigo: CodigoError; reintentar?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 border-l-[3px] border-red-500 py-1 pl-3 text-[13px] text-red-700"
    >
      <span>{textosBase.errores(codigo)}</span>
      {reintentar && (
        <button
          type="button"
          onClick={reintentar}
          className="cursor-pointer font-medium text-navy hover:underline"
        >
          {textosBase.reintentar}
        </button>
      )}
    </div>
  );
}
