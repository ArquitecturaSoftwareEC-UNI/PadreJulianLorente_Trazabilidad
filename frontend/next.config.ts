import type { NextConfig } from 'next';

// El banco de pruebas de la base («*.banco.tsx») solo existe con BANCO_UI=si (specs/005, research R-08).
const banco = process.env.BANCO_UI === 'si' ? ['banco.tsx'] : [];

// Sitio estático (R-04). El estilo y los tipos los informan sus propios controles.
const configuracion: NextConfig = {
  output: 'export',
  pageExtensions: [...banco, 'tsx', 'ts', 'jsx', 'js'],
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
};

export default configuracion;
