import { Module } from '@nestjs/common';
import { ClientePostgres } from './cliente';

@Module({ providers: [ClientePostgres], exports: [ClientePostgres] })
export class ModuloPostgres {}
