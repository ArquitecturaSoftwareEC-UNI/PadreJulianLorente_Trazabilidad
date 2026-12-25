import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { textos } from '../textos/catalogo';
import './base.css';

export const metadata: Metadata = {
  title: `${textos.inicio.titulo} — ${textos.inicio.institucion}`,
  description: textos.inicio.descripcion,
};

export default function Disposicion({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
