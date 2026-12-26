'use client';

// Reservado para specs/032 (specs/005-ui-base/contracts/ui-base.md): conserve los nombres exportados y sus firmas.
import { textos } from '../textos/catalogo';
import { Vacio } from '../ui/estados';
import { IconoCampana } from '../ui/iconos';
import { PanelLateral } from '../ui/panel';
import { usePaneles } from '../ui/paneles';

export function BotonAlertas() {
  const { abrirAlertas } = usePaneles();
  return (
    <button
      type="button"
      onClick={abrirAlertas}
      aria-label={textos.alertasReportes.bandeja}
      title={textos.alertasReportes.bandeja}
      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 text-slate-700 transition-colors hover:bg-slate-50"
    >
      <IconoCampana />
    </button>
  );
}

export function PanelAlertas() {
  const { cerrar } = usePaneles();
  const { base, alertasReportes } = textos;
  return (
    <PanelLateral titulo={alertasReportes.tituloAlertas} ancho="alertas" alCerrar={cerrar}>
      <Vacio titulo={base.enPreparacion} detalle={base.enPreparacionDetalle} />
    </PanelLateral>
  );
}
