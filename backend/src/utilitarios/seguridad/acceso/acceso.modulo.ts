import { Module } from '@nestjs/common';
import { ModuloPersistencia } from '../../persistencia/persistencia.modulo';
import { ModuloSeguridad } from '../seguridad.modulo';
import { AccesoControlador } from './acceso.controlador';
import { ProveedorIdentidad } from './proveedor-identidad';

/** El ingreso. La raíz lo registra solo en la API: el worker no atiende a personas. */
@Module({
  imports: [ModuloSeguridad, ModuloPersistencia],
  controllers: [AccesoControlador],
  providers: [ProveedorIdentidad],
})
export class ModuloAcceso {}
