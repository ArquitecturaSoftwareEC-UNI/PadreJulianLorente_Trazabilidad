// La sesión vista desde la web (specs/004-acceso-privacidad/contracts/acceso.md «Operaciones»).
import { Controller, Get, HttpCode, HttpException, Inject, Post } from '@nestjs/common';
import type { Sesion } from '../../contratos/sesion';
import { IAlmacenSesiones, venceEn } from '../sesion/almacen.puerto';
import { SesionActual, type SesionDeGestion } from '../sesion/decoradores';

const respuesta = (nombre: string, rol: string, vence: Date): Sesion => ({
  nombre,
  // La guardia solo deja pasar los roles autorizados.
  rol: rol as Sesion['rol'],
  venceEn: vence.toISOString(),
});

@Controller('api/sesion')
export class SesionControlador {
  constructor(@Inject(IAlmacenSesiones) private readonly almacen: IAlmacenSesiones) {}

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
}
