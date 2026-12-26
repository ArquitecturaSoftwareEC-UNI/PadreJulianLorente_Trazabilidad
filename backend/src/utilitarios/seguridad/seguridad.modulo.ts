import { Module } from '@nestjs/common';
import type { ConfiguracionEntorno } from '../../plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../plataformas/proveedores-externos/proveedores-externos.modulo';
import { ConexionesValkey } from '../../plataformas/valkey-redis/conexiones';
import { ModuloValkeyRedis } from '../../plataformas/valkey-redis/valkey-redis.modulo';
import { IServicioPrivacidad } from './privacidad.puerto';
import { ServicioPrivacidad } from './privacidad.servicio';
import { IAlmacenSesiones } from './sesion/almacen.puerto';
import { AlmacenSesionesValkey } from './sesion/almacen.valkey';

@Module({
  imports: [ModuloValkeyRedis],
  providers: [
    // Una función pura y sin estado: la usan la API y el worker.
    { provide: IServicioPrivacidad, useFactory: () => new ServicioPrivacidad() },
    {
      provide: IAlmacenSesiones,
      inject: [CONFIGURACION, ConexionesValkey],
      useFactory: ({ acceso }: ConfiguracionEntorno, conexiones: ConexionesValkey) =>
        new AlmacenSesionesValkey(conexiones, {
          inactividadMinutos: acceso?.inactividadMinutos ?? 30,
          maximaHoras: acceso?.maximaHoras ?? 8,
        }),
    },
  ],
  exports: [IAlmacenSesiones, IServicioPrivacidad],
})
export class ModuloSeguridad {}
