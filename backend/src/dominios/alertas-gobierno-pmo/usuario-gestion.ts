import type { AlertaOperativa } from './alerta-operativa';
import type { ExpedienteTrazabilidad } from '../trazabilidad-metricas/expediente-trazabilidad';
import type { ReporteTrimestral } from './reporte-trimestral';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosUsuarioGestion {
  usuarioInstitucional: string;
  rolAutorizado: string;
  filtrosCombinadosActivos?: string;
  expedientes?: ExpedienteTrazabilidad[];
  alertas?: AlertaOperativa[];
  reportes?: ReporteTrimestral[];
}

/** Sesión del Jefe de Desarrollo o PMO sobre la vista única de solo lectura. Sin contraseñas (D-02). */
export class UsuarioGestion {
  constructor(private readonly datos: DatosUsuarioGestion) {}

  get usuarioInstitucional(): string {
    return this.datos.usuarioInstitucional;
  }

  get rolAutorizado(): string {
    return this.datos.rolAutorizado;
  }

  get vistaUnicaSoloLectura(): boolean {
    return true;
  }

  get filtrosCombinadosActivos(): string | undefined {
    return this.datos.filtrosCombinadosActivos;
  }

  get cierreSesionMenos200ms(): boolean {
    return true;
  }

  get expedientes(): ExpedienteTrazabilidad[] {
    return this.datos.expedientes ?? [];
  }

  get alertas(): AlertaOperativa[] {
    return this.datos.alertas ?? [];
  }

  get reportes(): ReporteTrimestral[] {
    return this.datos.reportes ?? [];
  }

  async autenticarSesionTLS13(): Promise<boolean> {
    throw new ErrorOperacionNoImplementada('UsuarioGestion', 'autenticarSesionTLS13');
  }

  async consultarYFiltrarTablero(): Promise<ExpedienteTrazabilidad[]> {
    throw new ErrorOperacionNoImplementada('UsuarioGestion', 'consultarYFiltrarTablero');
  }

  async gestionarAlertaOperativa(): Promise<boolean> {
    throw new ErrorOperacionNoImplementada('UsuarioGestion', 'gestionarAlertaOperativa');
  }
}
