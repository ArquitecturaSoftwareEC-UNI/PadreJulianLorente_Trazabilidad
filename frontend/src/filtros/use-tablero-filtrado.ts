// Reservado para specs/023 (specs/005-ui-base/contracts/ui-base.md): conserve el nombre exportado y su firma. Es
// lo único que el área del tablero importa de la de filtros.
import type { CodigoError, TableroFiltrado } from '../contratos';

export interface TableroConFiltros {
  /** «null» sin filtros, o si aún no llegó la primera respuesta. */
  datos: TableroFiltrado | null;
  cargando: boolean;
  /** Con error se conservan los últimos datos (CU-05 «4c»). */
  error: CodigoError | null;
  recargar: () => void;
}

const SIN_FILTRADO: TableroConFiltros = { datos: null, cargando: false, error: null, recargar: () => {} };

/** «ciclo» es el «generadoEn» de lo último que recibió el tablero: al cambiar se vuelve a filtrar (`4b`). */
export function useTableroFiltrado(ciclo: string | null): TableroConFiltros {
  void ciclo;
  return SIN_FILTRADO;
}
