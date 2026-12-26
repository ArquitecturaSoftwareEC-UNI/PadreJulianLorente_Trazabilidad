'use client';

// Lo que comparten las áreas. Se monta solo con sesión: al terminar esta, todo se pierde (FR-009).
import type { ReactNode } from 'react';
import { ProveedorAviso } from './aviso';
import { ProveedorFiltros } from './filtros-compartidos';
import { ProveedorPaneles } from './paneles';

export function ProveedorBase({ children }: { children: ReactNode }) {
  return (
    <ProveedorAviso>
      <ProveedorFiltros>
        <ProveedorPaneles>{children}</ProveedorPaneles>
      </ProveedorFiltros>
    </ProveedorAviso>
  );
}
