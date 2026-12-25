import type { NextConfig } from 'next';

// Sitio estático (R-04). El estilo y los tipos los informan sus propios controles.
const configuracion: NextConfig = {
  output: 'export',
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
};

export default configuracion;
