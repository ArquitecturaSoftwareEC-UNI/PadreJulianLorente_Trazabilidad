import { Module } from '@nestjs/common';
import { ConexionesValkey } from './conexiones';

/** Necesita la configuración que registra «ModuloProveedoresExternos» al arrancar. */
@Module({ providers: [ConexionesValkey], exports: [ConexionesValkey] })
export class ModuloValkeyRedis {}
