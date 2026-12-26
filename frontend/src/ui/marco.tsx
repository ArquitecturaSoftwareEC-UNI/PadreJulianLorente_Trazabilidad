'use client';

// La vista única: cabecera de 56 px, tres secciones y contenido, según «screen-dashboard» del prototipo. Cada parte
// llega como propiedad: la base no conoce a los lotes. Las secciones son estado de la vista y no rutas, así cambiar
// no recarga nada (research R-02).
import { Fragment, type ReactNode, useState } from 'react';
import { textos } from '../textos/catalogo';
import { useFiltros } from './filtros-compartidos';
import { IconoEscudo } from './iconos';
import { MenuSesion } from './menu-sesion';
import { type Relacionado, usePanelAbierto } from './paneles';

export type Seccion = 'resumen' | 'equipo' | 'modulos';
const SECCIONES: Seccion[] = ['resumen', 'equipo', 'modulos'];

export interface Partes {
  vistas: Record<Seccion, ReactNode>;
  indicadorSincronizacion: ReactNode;
  avisoSincronizacion: ReactNode;
  referenciaGlobal: ReactNode;
  busqueda: ReactNode;
  botonFiltros: ReactNode;
  etiquetasActivas: ReactNode;
  botonAlertas: ReactNode;
  botonExportar: ReactNode;
  /** Se montan solo mientras están abiertos. */
  panelAlertas: ReactNode;
  modalReporte: ReactNode;
  panelAuditoria: (codigo: string, relacionados: Relacionado[]) => ReactNode;
}

function Pestanias({
  activa,
  elegir,
  movil = false,
}: {
  activa: Seccion;
  elegir: (seccion: Seccion) => void;
  movil?: boolean;
}) {
  const { base } = textos;
  return (
    <nav
      aria-label={base.secciones}
      className={
        movil
          ? 'grid grid-cols-3 rounded-lg bg-slate-100 p-0.5 text-center'
          : 'inline-flex shrink-0 items-center rounded-lg border border-slate-200/60 bg-slate-100/90 p-0.5 max-sm:hidden'
      }
    >
      {SECCIONES.map((seccion) => (
        <button
          key={seccion}
          type="button"
          aria-current={seccion === activa ? 'page' : undefined}
          onClick={() => elegir(seccion)}
          className={`cursor-pointer rounded-md text-[13px] font-medium transition-all ${movil ? 'py-1.5' : 'px-3 py-1'} ${
            seccion === activa ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          {movil && seccion === 'modulos' ? base.modulosCorto : base[seccion]}
        </button>
      ))}
    </nav>
  );
}

export function Marco(partes: Partes) {
  const { base } = textos;
  const [activa, setActiva] = useState<Seccion>('resumen');
  const { hayFiltros } = useFiltros();
  const panel = usePanelAbierto();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 flex h-14 items-center border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex shrink-0 items-center gap-2.5">
              <div className="relative flex h-7 w-7 items-center justify-center rounded-md bg-navy text-white">
                <IconoEscudo />
                <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-gold ring-2 ring-white" />
              </div>
              <span className="truncate text-sm font-semibold tracking-tight text-slate-950 max-sm:hidden">
                {base.marca}
              </span>
            </div>
            {/* Mientras no haya indicador no queda ni su separador. */}
            <div className="border-l border-slate-200 pl-3 empty:hidden max-xl:hidden">
              {partes.indicadorSincronizacion}
            </div>
          </div>

          <Pestanias activa={activa} elegir={setActiva} />

          <div className="flex shrink-0 items-center gap-1.5">
            <div className="flex items-center empty:hidden max-lg:hidden">{partes.busqueda}</div>
            {partes.botonFiltros}
            {partes.botonAlertas}
            {partes.botonExportar}
            <MenuSesion />
          </div>
        </div>
      </header>

      <div className="border-b border-slate-200/70 bg-white px-4 py-2 sm:hidden">
        <Pestanias activa={activa} elegir={setActiva} movil />
      </div>

      {partes.avisoSincronizacion}

      {hayFiltros && (
        <div data-fila="filtros" className="border-b border-slate-200/70 bg-canvas px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 text-[13px]">
            <div className="flex flex-wrap items-center gap-2">{partes.etiquetasActivas}</div>
            <div className="text-slate-600 tabular-nums">{partes.referenciaGlobal}</div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-7 pb-24 sm:px-6 sm:pt-9">
        <h1 className="sr-only">{base[activa]}</h1>
        {partes.vistas[activa]}
      </main>

      {panel?.tipo === 'alertas' && partes.panelAlertas}
      {panel?.tipo === 'reporte' && partes.modalReporte}
      {panel?.tipo === 'auditoria' && (
        // Otro expediente empieza de cero.
        <Fragment key={panel.codigo}>{partes.panelAuditoria(panel.codigo, panel.relacionados)}</Fragment>
      )}
    </div>
  );
}
