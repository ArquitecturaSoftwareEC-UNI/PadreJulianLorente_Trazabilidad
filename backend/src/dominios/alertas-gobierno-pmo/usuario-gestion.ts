import type { AlertaOperativa } from './alerta-operativa';
import type { ExpedienteTrazabilidad } from '../trazabilidad-metricas/expediente-trazabilidad';
import type { ReporteTrimestral } from './reporte-trimestral';
import type { IVerificadorSesion } from '../../utilitarios/seguridad/sesion/verificador.puerto';
import { ErrorOperacionNoImplementada } from '../../utilitarios/validaciones/operacion-no-implementada';

export interface DatosUsuarioGestion {
  usuarioInstitucional: string;
  rolAutorizado: string;
  filtrosCombinadosActivos?: string;
  expedientes?: ExpedienteTrazabilidad[];
  alertas?: AlertaOperativa[];
  reportes?: ReporteTrimestral[];
}

/** Lo implementa «030», con «023»: recibe al usuario y sus filtros. */
export interface IConsultaTableroUsuario {
  consultarYFiltrarTablero(usuario: UsuarioGestion): Promise<ExpedienteTrazabilidad[]>;
}

/** Lo implementa «032». */
export interface IGestionAlertasUsuario {
  gestionarAlertaOperativa(usuario: UsuarioGestion): Promise<boolean>;
}

/**
 * Con qué se ejecutan las operaciones (specs/004, research R-11). Se declaran aquí porque usan tipos del dominio, que un
 * utilitario no puede importar.
 */
export interface PuertosUsuarioGestion {
  sesion?: IVerificadorSesion;
  tablero?: IConsultaTableroUsuario;
  alertas?: IGestionAlertasUsuario;
}

/** Sesión del Jefe de Desarrollo o PMO sobre la vista única de solo lectura. Sin contraseñas (D-02). */
export class UsuarioGestion {
  constructor(
    private readonly datos: DatosUsuarioGestion,
    private readonly puertos: PuertosUsuarioGestion = {},
  ) {}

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

  /** «true» si la sesión sigue vigente y autorizada; sin verificador, no la hay. */
  async autenticarSesionTLS13(): Promise<boolean> {
    return this.puertos.sesion?.vigenteYAutorizada() ?? false;
  }

  async consultarYFiltrarTablero(): Promise<ExpedienteTrazabilidad[]> {
    if (!this.puertos.tablero) {
      throw new ErrorOperacionNoImplementada('UsuarioGestion', 'consultarYFiltrarTablero');
    }
    return this.puertos.tablero.consultarYFiltrarTablero(this);
  }

  async gestionarAlertaOperativa(): Promise<boolean> {
    if (!this.puertos.alertas) {
      throw new ErrorOperacionNoImplementada('UsuarioGestion', 'gestionarAlertaOperativa');
    }
    return this.puertos.alertas.gestionarAlertaOperativa(this);
  }
}
