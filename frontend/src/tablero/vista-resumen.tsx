// Reservado para specs/030 (specs/005-ui-base/contracts/ui-base.md): conserve el nombre exportado y su firma.
import { textos } from '../textos/catalogo';
import { Vacio } from '../ui/estados';

export function VistaResumen() {
  return <Vacio titulo={textos.base.enPreparacion} detalle={textos.base.enPreparacionDetalle} />;
}
