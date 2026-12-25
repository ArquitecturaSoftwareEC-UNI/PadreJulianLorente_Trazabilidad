// Fronteras de capas (specs/001-monorepo-calidad/contracts/reglas-capas.md, Principio VII).
// Se ejecuta sobre «src», incluidas las dependencias solo de tipos. Todas las reglas son errores.
const { join } = require('node:path');

const DOMINIOS = '^src/dominios/';

/** Regla que prohíbe a «desde» depender de «hacia». */
const prohibir = (name, desde, hacia) => ({
  name,
  severity: 'error',
  from: { path: desde },
  to: { path: hacia },
});

/** Orden permitido: alertas → trazabilidad → ejecución → planificación; nunca al revés. */
const orden = (name, dominio, superiores) =>
  prohibir(name, `${DOMINIOS}${dominio}/`, `${DOMINIOS}(${superiores.join('|')})/`);

module.exports = {
  forbidden: [
    { name: 'sin-ciclos', severity: 'error', from: {}, to: { circular: true } },
    prohibir('dominio-sin-plataforma', DOMINIOS, '^src/plataformas/'),
    {
      name: 'dominio-solo-bibliotecas-permitidas',
      severity: 'error',
      from: { path: DOMINIOS },
      // Lista de permitidas: el propio código y «@nestjs/common». Ampliarla lo decide el Líder.
      to: { pathNot: ['^src/', '(^|/)node_modules/@nestjs/common/'] },
    },
    prohibir('utilitario-sin-dominio', '^src/utilitarios/', DOMINIOS),
    prohibir('plataforma-es-la-base', '^src/plataformas/', '^src/(dominios|utilitarios)/'),
    orden('orden-planificacion', 'planificacion-poa', [
      'ejecucion-tecnica',
      'trazabilidad-metricas',
      'alertas-gobierno-pmo',
    ]),
    orden('orden-ejecucion', 'ejecucion-tecnica', ['trazabilidad-metricas', 'alertas-gobierno-pmo']),
    orden('orden-trazabilidad', 'trazabilidad-metricas', ['alertas-gobierno-pmo']),
  ],
  options: {
    tsPreCompilationDeps: true,
    tsConfig: { fileName: join(__dirname, 'tsconfig.json') },
    doNotFollow: { path: 'node_modules' },
  },
};
