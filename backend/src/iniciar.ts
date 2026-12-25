// Arranque común de la API y del worker (R-02).
import 'reflect-metadata';
import { type INestApplication, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ModuloRaiz } from './modulo-raiz';
import {
  cargarConfiguracion,
  type ConfiguracionEntorno,
  type Proceso,
} from './plataformas/proveedores-externos/configuracion';

const NOMBRES: Record<Proceso, string> = {
  api: 'trazabilidad-api',
  worker: 'trazabilidad-etl-worker',
};

function puerto(configuracion: ConfiguracionEntorno): number {
  return configuracion.proceso === 'api' ? configuracion.PUERTO_API : configuracion.PUERTO_WORKER;
}

/** Deja de aceptar peticiones, cierra y termina con código 0 (FR-004). */
function detenerOrdenadamente(aplicacion: INestApplication): void {
  const detener = () => {
    aplicacion.close().then(
      () => process.exit(0),
      () => process.exit(1),
    );
  };
  process.once('SIGTERM', detener);
  process.once('SIGINT', detener);
}

export async function iniciar(
  proceso: Proceso,
  variables: Readonly<Record<string, string | undefined>> = process.env,
): Promise<INestApplication> {
  const configuracion = cargarConfiguracion(variables, proceso);
  const aplicacion = await NestFactory.create<NestExpressApplication>(ModuloRaiz);
  aplicacion.disable('x-powered-by');
  detenerOrdenadamente(aplicacion);
  await aplicacion.listen(puerto(configuracion));
  new Logger(NOMBRES[proceso]).log('Proceso operativo');
  return aplicacion;
}
