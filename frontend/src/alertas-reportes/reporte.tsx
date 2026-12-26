'use client';

// Reservado para specs/033 (specs/005-ui-base/contracts/ui-base.md): conserve los nombres exportados y sus firmas.
import { textos } from '../textos/catalogo';
import { Vacio } from '../ui/estados';
import { IconoExportar } from '../ui/iconos';
import { Ventana } from '../ui/panel';
import { usePaneles } from '../ui/paneles';

export function BotonExportar() {
  const { abrirReporte } = usePaneles();
  const { exportar } = textos.alertasReportes;
  return (
    <button
      type="button"
      onClick={abrirReporte}
      aria-label={exportar}
      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-3 text-[13px] font-medium text-white transition-colors hover:bg-navy-hover"
    >
      <IconoExportar />
      <span className="max-sm:hidden">{exportar}</span>
    </button>
  );
}

export function ModalReporte() {
  const { cerrar } = usePaneles();
  const { base, alertasReportes } = textos;
  return (
    <Ventana titulo={alertasReportes.tituloReporte} alCerrar={cerrar}>
      <Vacio titulo={base.enPreparacion} detalle={base.enPreparacionDetalle} />
    </Ventana>
  );
}
