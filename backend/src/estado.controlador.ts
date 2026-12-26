// specs/001-monorepo-calidad/contracts/estado-http.md: solo informa del propio proceso.
import { Controller, Get } from '@nestjs/common';
import { Publico } from './utilitarios/seguridad/sesion/decoradores';

@Publico()
@Controller('estado')
export class EstadoControlador {
  @Get()
  consultar(): { estado: 'operativo' } {
    return { estado: 'operativo' };
  }
}
