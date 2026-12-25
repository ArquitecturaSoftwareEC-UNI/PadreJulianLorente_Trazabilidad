import { NestFactory } from '@nestjs/core';
import { ModuloPersistencia } from '../../../../src/utilitarios/persistencia/persistencia.modulo';
import { RepositorioConsolidadoPrisma } from '../../../../src/utilitarios/persistencia/prisma/repositorio-prisma';
import { IRepositorioConsolidado } from '../../../../src/utilitarios/persistencia/repositorio.puerto';

describe('ModuloPersistencia', () => {
  it('entrega la implementación real sin necesitar la base al arrancar', async () => {
    const anterior = process.env.URL_BASE_DATOS;
    delete process.env.URL_BASE_DATOS;
    const contexto = await NestFactory.createApplicationContext(ModuloPersistencia, { logger: false });
    try {
      expect(contexto.get(IRepositorioConsolidado)).toBeInstanceOf(RepositorioConsolidadoPrisma);
    } finally {
      await contexto.close();
      if (anterior !== undefined) process.env.URL_BASE_DATOS = anterior;
    }
  });
});
