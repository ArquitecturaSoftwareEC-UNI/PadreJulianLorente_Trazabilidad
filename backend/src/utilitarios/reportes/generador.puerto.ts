// Armado de documentos descargables (CU-08). La implementación real es de «033».
import type { Archivo } from './archivo';

export interface DocumentoTabular {
  titulo: string;
  secciones: { titulo: string; columnas: string[]; filas: (string | number)[][] }[];
}

export interface IGeneradorReportes {
  generar(nombreBase: string, documento: DocumentoTabular, formato: 'pdf' | 'xlsx'): Promise<Archivo>;
}
export const IGeneradorReportes = Symbol('IGeneradorReportes');
