// Iconos del prototipo. Decorativos: el texto o el nombre accesible lo pone quien los usa.
import type { ReactNode } from 'react';

function Icono({ clase, trazo, children }: { clase: string; trazo: number; children: ReactNode }) {
  return (
    <svg
      className={clase}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={trazo}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconoEscudo = ({ clase = 'w-3.5 h-3.5' }: { clase?: string }) => (
  <Icono clase={clase} trazo={2.2}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M9 12l2 2 4-4" />
  </Icono>
);

export const IconoBuscar = ({ clase = 'w-3.5 h-3.5' }: { clase?: string }) => (
  <Icono clase={clase} trazo={2}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </Icono>
);

export const IconoFiltro = ({ clase = 'w-3.5 h-3.5 text-slate-600' }: { clase?: string }) => (
  <Icono clase={clase} trazo={1.9}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="7" y1="12" x2="17" y2="12" />
    <line x1="10" y1="18" x2="14" y2="18" />
  </Icono>
);

export const IconoCampana = ({ clase = 'w-4 h-4 text-slate-700' }: { clase?: string }) => (
  <Icono clase={clase} trazo={1.9}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </Icono>
);

export const IconoExportar = ({ clase = 'w-3.5 h-3.5' }: { clase?: string }) => (
  <Icono clase={clase} trazo={2}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </Icono>
);

export const IconoEnlace = ({ clase = 'w-3.5 h-3.5 inline ml-1' }: { clase?: string }) => (
  <Icono clase={clase} trazo={1.9}>
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </Icono>
);
