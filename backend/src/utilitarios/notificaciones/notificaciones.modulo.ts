import { Module } from '@nestjs/common';
import { ModuloEventos } from './eventos/eventos.modulo';

@Module({ imports: [ModuloEventos], exports: [ModuloEventos] })
export class ModuloNotificaciones {}
