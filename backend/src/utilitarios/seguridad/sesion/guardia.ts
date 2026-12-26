// Niega por defecto: toda ruta no declarada pública exige sesión vigente y autorizada, y lo que cambia algo debe
// originarse en la web (specs/004-acceso-privacidad, research R-05 y R-06).
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ConfiguracionEntorno } from '../../../plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../../plataformas/proveedores-externos/proveedores-externos.modulo';
import { type CodigoError, ERRORES_COMUNES } from '../../contratos/comun';
import { huella, IAlmacenSesiones, venceEn } from './almacen.puerto';
import { ConexionesAbiertas } from './conexiones-abiertas';
import { leerCookie } from './cookies';
import { ES_PUBLICA, type PeticionConSesion } from './decoradores';
import { rolAutorizado, SesionDeGestion } from './sesion-de-gestion';

/** Los métodos que no cambian nada. */
const SOLO_LECTURA = ['GET', 'HEAD', 'OPTIONS'];

const rechazo = (codigo: keyof typeof ERRORES_COMUNES & CodigoError) =>
  new HttpException({ codigo }, ERRORES_COMUNES[codigo]);

@Injectable()
export class GuardiaSesion implements CanActivate {
  private readonly registro = new Logger('Sesiones');
  private readonly local: boolean;
  private readonly origen?: string;

  constructor(
    private readonly reflector: Reflector,
    @Inject(CONFIGURACION) configuracion: ConfiguracionEntorno,
    @Inject(IAlmacenSesiones) private readonly almacen: IAlmacenSesiones,
    private readonly conexiones: ConexionesAbiertas,
  ) {
    this.local = configuracion.ENTORNO === 'local';
    this.origen = configuracion.acceso && new URL(configuracion.acceso.urlWeb).origin;
  }

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const peticion = contexto.switchToHttp().getRequest<IncomingMessage & PeticionConSesion>();
    // También en las públicas: el cierre no exige sesión, pero sí venir de la web.
    if (!SOLO_LECTURA.includes(peticion.method!) && !this.vieneDeLaWeb(peticion)) {
      throw rechazo('acceso-no-autorizado');
    }
    if (this.reflector.getAllAndOverride<boolean>(ES_PUBLICA, [contexto.getHandler(), contexto.getClass()])) {
      return true;
    }
    const respuesta = contexto.switchToHttp().getResponse<ServerResponse>();
    peticion.sesion = await this.sesionDe(peticion, respuesta);
    return true;
  }

  private vieneDeLaWeb(peticion: IncomingMessage): boolean {
    return this.origen !== undefined && peticion.headers.origin === this.origen;
  }

  private async sesionDe(peticion: IncomingMessage, respuesta: ServerResponse): Promise<SesionDeGestion> {
    const valor = leerCookie(peticion.headers.cookie, 'sesion', this.local);
    if (!valor) {
      this.registro.warn('Petición sin sesión');
      throw rechazo('sesion-requerida');
    }
    const referencia = huella(valor);
    // Ante la duda no se entregan datos.
    const sinComprobar = (): never => {
      throw rechazo('servicio-no-disponible');
    };
    // Antes de leer, para que un cierre posterior a la lectura ya encuentre la respuesta.
    await this.conexiones.anotar(referencia, respuesta).catch(sinComprobar);
    const datos = await this.almacen.leer(referencia).catch(sinComprobar);
    if (!datos) {
      this.registro.warn('Intento con una sesión que ya no vale');
      throw rechazo('sesion-requerida');
    }
    if (!rolAutorizado(datos.rolAutorizado)) {
      this.registro.warn('Sesión con un rol no autorizado');
      throw rechazo('acceso-no-autorizado');
    }
    this.conexiones.vigilar(referencia, venceEn(datos, this.almacen.limites));
    return new SesionDeGestion(this.almacen, referencia, datos);
  }
}
