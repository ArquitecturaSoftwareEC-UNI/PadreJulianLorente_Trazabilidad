import { Module, type Provider } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import type { ConfiguracionEntorno } from '../../plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../plataformas/proveedores-externos/proveedores-externos.modulo';
import { ConexionesValkey } from '../../plataformas/valkey-redis/conexiones';
import { ModuloValkeyRedis } from '../../plataformas/valkey-redis/valkey-redis.modulo';
import { IServicioPrivacidad } from './privacidad.puerto';
import { ServicioPrivacidad } from './privacidad.servicio';
import { IAlmacenSesiones } from './sesion/almacen.puerto';
import { AlmacenSesionesValkey } from './sesion/almacen.valkey';
import { ICanalDeCierres } from './sesion/canal.puerto';
import { CanalDeCierresValkey } from './sesion/canal.valkey';
import { ConexionesAbiertas } from './sesion/conexiones-abiertas';
import { FiltroErrores } from './sesion/filtro-errores';
import { GuardiaSesion } from './sesion/guardia';

/** Para toda la aplicación, la declare el módulo que la declare: ninguna ruta nueva queda abierta. */
export const PROTECCION: Provider[] = [
  { provide: APP_GUARD, useClass: GuardiaSesion },
  { provide: APP_FILTER, useClass: FiltroErrores },
];

@Module({
  imports: [ModuloValkeyRedis],
  providers: [
    ...PROTECCION,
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
    {
      provide: ICanalDeCierres,
      inject: [ConexionesValkey],
      useFactory: (conexiones: ConexionesValkey) => new CanalDeCierresValkey(conexiones),
    },
    ConexionesAbiertas,
  ],
  exports: [IAlmacenSesiones, IServicioPrivacidad, ConexionesAbiertas],
})
export class ModuloSeguridad {}
