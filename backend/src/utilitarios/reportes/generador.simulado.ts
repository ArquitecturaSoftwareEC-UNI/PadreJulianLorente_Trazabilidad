// Sustituto para pruebas y desarrollo: el «documento» es texto plano con su contenido.
import type { Archivo } from './archivo';
import type { DocumentoTabular, IGeneradorReportes } from './generador.puerto';

export class GeneradorSimulado implements IGeneradorReportes {
  generar(nombreBase: string, documento: DocumentoTabular, formato: 'pdf' | 'xlsx'): Promise<Archivo> {
    const bloques = documento.secciones.map(({ titulo, columnas, filas }) =>
      [titulo, columnas.join(' | '), ...filas.map((fila) => fila.join(' | '))].join('\n'),
    );
    return Promise.resolve({
      nombre: `${nombreBase}.${formato}`,
      tipoContenido: 'text/plain; charset=utf-8',
      contenido: new TextEncoder().encode(`${[documento.titulo, ...bloques].join('\n\n')}\n`),
    });
  }
}
