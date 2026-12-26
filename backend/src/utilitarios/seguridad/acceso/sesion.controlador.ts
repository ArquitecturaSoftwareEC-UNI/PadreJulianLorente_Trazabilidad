// La sesión vista desde la web (specs/004-acceso-privacidad/contracts/acceso.md «Operaciones»).
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Controller, Get, HttpCode, HttpException, Inject, Logger, Post, Req, Res } from '@nestjs/common';
import type { ConfiguracionEntorno } from '../../../plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../../plataformas/proveedores-externos/proveedores-externos.modulo';
import type { CierreSesion, Sesion } from '../../contratos/sesion';
import { huella, IAlmacenSesiones, venceEn } from '../sesion/almacen.puerto';
import { ConexionesAbiertas } from '../sesion/conexiones-abiertas';
import { cabeceraDeCookie, leerCookie } from '../sesion/cookies';
import { Publico, SesionActual, type SesionDeGestion } from '../sesion/decoradores';
import { ProveedorIdentidad } from './proveedor-identidad';

const respuesta = (nombre: string, rol: string, vence: Date): Sesion => ({
  nombre,
  // La guardia solo deja pasar los roles autorizados.
  rol: rol as Sesion['rol'],
  venceEn: vence.toISOString(),
});

@Controller('api/sesion')
export class SesionControlador {
  private readonly registro = new Logger('Sesiones');
  private readonly local: boolean;

  constructor(
    @Inject(CONFIGURACION) configuracion: ConfiguracionEntorno,
    @Inject(IAlmacenSesiones) private readonly almacen: IAlmacenSesiones,
    private readonly conexiones: ConexionesAbiertas,
    private readonly proveedor: ProveedorIdentidad,
  ) {
    this.local = configuracion.ENTORNO === 'local';
  }

  /** No renueva: la web la consulta sola y eso no es actividad de la persona. */
  @Get()
  consultar(@SesionActual() sesion: SesionDeGestion): Sesion {
    return respuesta(sesion.nombre, sesion.rolAutorizado, sesion.venceEn);
  }

  @Post('actividad')
  @HttpCode(200)
  async avisar(@SesionActual() sesion: SesionDeGestion): Promise<Sesion> {
    const renovada = await this.almacen.renovar(sesion.referencia);
    if (!renovada) throw new HttpException({ codigo: 'sesion-requerida' }, 401);
    const vence = new Date(venceEn(renovada, this.almacen.limites));
    return respuesta(renovada.nombre, renovada.rolAutorizado, vence);
  }

  /** Pública para que repetirla no falle; aun así exige venir de la web. */
  @Publico()
  @Post('cierre')
  @HttpCode(200)
  async cerrar(
    @Req() peticion: IncomingMessage,
    @Res({ passthrough: true }) salida: ServerResponse,
  ): Promise<CierreSesion> {
    const valor = leerCookie(peticion.headers.cookie, 'sesion', this.local);
    if (valor) {
      await this.conexiones.cerrar(huella(valor));
      this.registro.log('Sesión cerrada');
    }
    salida.setHeader('set-cookie', cabeceraDeCookie('sesion', '', { local: this.local, duracionS: 0 }));
    return { urlCierreProveedor: await this.proveedor.urlCierre() };
  }
}
