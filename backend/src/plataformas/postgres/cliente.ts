import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Cliente único de PostgreSQL. Se crea al primer uso y conecta en la primera consulta, así los procesos arrancan sin
 * base. Usa solo «URL_BASE_DATOS» (usuario sin privilegios): nunca la conexión del propietario.
 */
@Injectable()
export class ClientePostgres implements OnModuleDestroy {
  private cliente?: PrismaClient;

  get db(): PrismaClient {
    if (!this.cliente) {
      const url = process.env.URL_BASE_DATOS;
      if (!url) throw new Error('Falta la variable de entorno URL_BASE_DATOS');
      // Errores sin el detalle de la consulta: podría llevar valores de los datos.
      this.cliente = new PrismaClient({ datasourceUrl: url, errorFormat: 'minimal' });
    }
    return this.cliente;
  }

  async onModuleDestroy(): Promise<void> {
    await this.cliente?.$disconnect();
  }
}
