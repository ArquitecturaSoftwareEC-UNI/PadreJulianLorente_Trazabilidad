// Catálogo único de textos visibles (Principio V). Cada área agrega los suyos en su propio textos.ts.
import { textosAcceso } from '../acceso/textos';
import { textosAlertasReportes } from '../alertas-reportes/textos';
import { textosAuditoria } from '../auditoria/textos';
import { textosFiltros } from '../filtros/textos';
import { textosTablero } from '../tablero/textos';
import { textosBase } from '../ui/textos';

export const textos = {
  inicio: {
    titulo: 'Trazabilidad TI',
    institucion: 'COAC Padre Julián Lorente',
    descripcion: 'Seguimiento de los proyectos, la carga de trabajo y el avance del área de tecnología.',
    estado: 'La plataforma está en preparación. Las vistas estarán disponibles próximamente.',
  },
  acceso: textosAcceso,
  base: textosBase,
  tablero: textosTablero,
  filtros: textosFiltros,
  auditoria: textosAuditoria,
  alertasReportes: textosAlertasReportes,
} as const;
