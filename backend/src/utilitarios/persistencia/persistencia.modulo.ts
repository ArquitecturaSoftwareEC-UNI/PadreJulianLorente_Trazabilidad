import { Module } from '@nestjs/common';
import { ClientePostgres } from '../../plataformas/postgres/cliente';
import { ModuloPostgres } from '../../plataformas/postgres/postgres.modulo';
import { RepositorioConsolidadoPrisma } from './prisma/repositorio-prisma';
import { IRepositorioConsolidado } from './repositorio.puerto';

@Module({
  imports: [ModuloPostgres],
  providers: [
    {
      provide: IRepositorioConsolidado,
      inject: [ClientePostgres],
      useFactory: (postgres: ClientePostgres) => new RepositorioConsolidadoPrisma(() => postgres.db),
    },
  ],
  exports: [IRepositorioConsolidado],
})
export class ModuloPersistencia {}
