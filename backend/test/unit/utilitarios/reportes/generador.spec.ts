import { GeneradorSimulado } from '../../../../src/utilitarios/reportes/generador.simulado';

// contracts/puertos-salida.md «Documentos»: el sustituto devuelve un archivo de texto con el contenido.
const DOCUMENTO = {
  titulo: 'Informe ficticio 2026-T4',
  secciones: [
    {
      titulo: 'Totales',
      columnas: ['Concepto', 'Cantidad'],
      filas: [
        ['Requerimientos', 4],
        ['Incidentes', 9],
      ],
    },
  ],
};

it.each(['pdf', 'xlsx'] as const)(
  'entrega el archivo «%s» con todo el contenido del documento',
  async (formato) => {
    const archivo = await new GeneradorSimulado().generar('informe-trimestral-2026-T4', DOCUMENTO, formato);
    expect(archivo.nombre).toBe(`informe-trimestral-2026-T4.${formato}`);
    expect(archivo.tipoContenido).toBe('text/plain; charset=utf-8');
    expect(new TextDecoder().decode(archivo.contenido)).toBe(
      'Informe ficticio 2026-T4\n\nTotales\nConcepto | Cantidad\nRequerimientos | 4\nIncidentes | 9\n',
    );
  },
);
