import { Module } from '@nestjs/common';
import { ConexionesValkey } from '../../../plataformas/valkey-redis/conexiones';
import { ModuloValkeyRedis } from '../../../plataformas/valkey-redis/valkey-redis.modulo';
import { IBusEventosDominio } from './bus.puerto';
import { BusValkey } from './bus-valkey';

/** No conecta hasta que alguien publica o se suscribe: los procesos arrancan sin colas. */
@Module({
  imports: [ModuloValkeyRedis],
  providers: [
    {
      provide: IBusEventosDominio,
      useFactory: (conexiones: ConexionesValkey) => new BusValkey(conexiones),
      inject: [ConexionesValkey],
    },
  ],
  exports: [IBusEventosDominio],
})
export class ModuloEventos {}
