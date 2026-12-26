'use client';

// La combinación de filtros y la búsqueda: el área de filtros las escribe y las demás las leen (FR-017,
// data-model «Filtros compartidos»). Solo en memoria. El rango de fechas lo valida «023» antes de aplicar.
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import type { ConsultaFiltrado } from '../contratos';

export interface Filtros {
  filtros: ConsultaFiltrado;
  busqueda: string;
  hayFiltros: boolean;
  /** Une con lo anterior; un valor «undefined» o vacío quita esa dimensión. */
  aplicar: (cambios: ConsultaFiltrado) => void;
  quitar: (dimension: keyof ConsultaFiltrado) => void;
  buscar: (texto: string) => void;
  limpiar: () => void;
}

const Contexto = createContext<Filtros | null>(null);

const sinVacios = (filtros: ConsultaFiltrado): ConsultaFiltrado =>
  Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor));

export function ProveedorFiltros({ children }: { children: ReactNode }) {
  const [filtros, setFiltros] = useState<ConsultaFiltrado>({});
  const [busqueda, setBusqueda] = useState('');

  const acciones = useMemo(
    () => ({
      aplicar: (cambios: ConsultaFiltrado) => setFiltros((previos) => sinVacios({ ...previos, ...cambios })),
      quitar: (dimension: keyof ConsultaFiltrado) =>
        setFiltros((previos) => sinVacios({ ...previos, [dimension]: undefined })),
      buscar: setBusqueda,
      limpiar: () => {
        setFiltros({});
        setBusqueda('');
      },
    }),
    [],
  );

  const hayFiltros = Object.keys(filtros).length > 0 || busqueda.trim() !== '';

  return (
    <Contexto.Provider value={{ filtros, busqueda, hayFiltros, ...acciones }}>{children}</Contexto.Provider>
  );
}

export function useFiltros(): Filtros {
  const filtros = useContext(Contexto);
  if (!filtros) throw new Error('«useFiltros» solo funciona dentro de «ProveedorBase»');
  return filtros;
}
