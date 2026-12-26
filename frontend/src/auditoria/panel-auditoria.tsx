'use client';

// Reservado para specs/013 (specs/005-ui-base/contracts/ui-base.md): conserve el nombre exportado y su firma.
import { textos } from '../textos/catalogo';
import { Vacio } from '../ui/estados';
import { PanelLateral } from '../ui/panel';
import { type Relacionado, usePaneles } from '../ui/paneles';

export function PanelAuditoria({ codigo, relacionados }: { codigo: string; relacionados: Relacionado[] }) {
  const { cerrar } = usePaneles();
  const { base, auditoria } = textos;
  // Los usa «013» para su selector de expedientes relacionados.
  void relacionados;
  return (
    <PanelLateral titulo={auditoria.titulo} ancho="auditoria" alCerrar={cerrar}>
      <p className="px-6 pt-5 font-code text-slate-800">{codigo}</p>
      <Vacio titulo={base.enPreparacion} detalle={base.enPreparacionDetalle} />
    </PanelLateral>
  );
}
