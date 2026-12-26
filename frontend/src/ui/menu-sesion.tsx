'use client';

// Menú «Sesión institucional» del prototipo, sin cambio de rol ni selector de perfil (D-02, FR-007).
import { useSesion } from '../acceso/contexto-sesion';
import { textos } from '../textos/catalogo';
import { Desplegable } from './desplegable';

const NO_INICIAN = new Set(['de', 'del', 'la', 'las', 'los', 'y']);

/** Iniciales de las dos primeras palabras del nombre, sin tratamientos («Ing.») ni preposiciones. */
function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter((palabra) => palabra && !palabra.endsWith('.') && !NO_INICIAN.has(palabra.toLowerCase()))
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0).toUpperCase())
    .join('');
}

export function MenuSesion() {
  const { base, acceso } = textos;
  const { sesion, cerrar, sinCerrar } = useSesion();

  return (
    <Desplegable
      etiqueta={base.sesion}
      boton={iniciales(sesion.nombre)}
      claseBoton="ml-0.5 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/80"
      clase="w-64"
    >
      {() => (
        <>
          <div className="border-b border-slate-100 pb-3 break-words">
            <div className="text-sm font-semibold text-slate-950">{sesion.nombre}</div>
            <div className="mt-0.5 text-slate-600">
              {sesion.rol} · {acceso.soloLectura}
            </div>
          </div>
          <dl className="space-y-1.5 border-b border-slate-100 py-2.5 text-slate-600">
            <div className="flex items-center justify-between">
              <dt>{base.sesionSegura}</dt>
              <dd className="font-code text-slate-800">{base.cifrado}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt>{base.datosSocios}</dt>
              <dd className="font-medium text-emerald-700">{base.anonimizados}</dd>
            </div>
          </dl>
          <div className="pt-2.5">
            <button
              type="button"
              onClick={cerrar}
              className="w-full cursor-pointer rounded-lg px-2.5 py-2 text-left font-medium text-red-600 hover:bg-red-50"
            >
              {acceso.cerrar}
            </button>
            {sinCerrar && (
              <p role="alert" data-aviso className="mt-1 px-2.5 text-red-700">
                {acceso.sinCerrar}
              </p>
            )}
          </div>
        </>
      )}
    </Desplegable>
  );
}
