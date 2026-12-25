import { Module } from '@nestjs/common';
import { ModuloFiltradoTablero } from './filtrado-tablero/filtrado-tablero.modulo';

@Module({ imports: [ModuloFiltradoTablero] })
export class ModuloAlertasYGobiernoPMO {}
