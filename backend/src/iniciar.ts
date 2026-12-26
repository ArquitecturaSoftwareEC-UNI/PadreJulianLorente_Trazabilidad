// Arranque común de la API y del worker (R-02).
import 'reflect-metadata';
import type { ServerResponse } from 'node:http';
import { type INestApplication, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ModuloRaiz } from './modulo-raiz';
import {
  cargarConfiguracion,
  type ConfiguracionEntorno,
  ErrorConfiguracion,
  type Proceso,
} from './plataformas/proveedores-externos/configuracion';

const NOMBRES: Record<Proceso, string> = {
  api: 'trazabilidad-api',
  worker: 'trazabilidad-etl-worker',
};

function puerto(configuracion: ConfiguracionEntorno): number {
  return configuracion.proceso === 'api' ? configuracion.PUERTO_API : configuracion.PUERTO_WORKER;
}

/**
 * Solo la web puede llamar con la sesión de la persona; fuera de «local», el navegador queda obligado a usar canal
 * cifrado (specs/004, research R-06). El worker no tiene web que lo llame.
 */
function protegerNavegador(
  aplicacion: NestExpressApplication,
  { acceso, ENTORNO }: ConfiguracionEntorno,
): void {
  if (!acceso) return;
  aplicacion.enableCors({ origin: [new URL(acceso.urlWeb).origin], credentials: true });
  if (ENTORNO === 'local') return;
  aplicacion.use((_: unknown, respuesta: ServerResponse, siguiente: () => void) => {
    respuesta.setHeader('Strict-Transport-Security', 'max-age=31536000');
    siguiente();
  });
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

/** Lee la configuración; si no es válida, nombra todas las variables, sin valores, y termina con código 1. */
function exigirConfiguracion(
  variables: Readonly<Record<string, string | undefined>>,
  proceso: Proceso,
): ConfiguracionEntorno {
  try {
    return cargarConfiguracion(variables, proceso);
  } catch (error) {
    if (!(error instanceof ErrorConfiguracion)) throw error;
    const lineas = error.problemas.map(({ variable, motivo }) => `- ${variable}: ${motivo}\n`);
    process.stderr.write(`No se puede iniciar: revise estas variables de entorno.\n${lineas.join('')}`);
    process.exit(1);
  }
}

export async function iniciar(
  proceso: Proceso,
  variables: Readonly<Record<string, string | undefined>> = process.env,
): Promise<INestApplication> {
  const configuracion = exigirConfiguracion(variables, proceso);
  const aplicacion = await NestFactory.create<NestExpressApplication>(ModuloRaiz.registrar(configuracion));
  aplicacion.disable('x-powered-by');
  protegerNavegador(aplicacion, configuracion);
  detenerOrdenadamente(aplicacion);
  await aplicacion.listen(puerto(configuracion));
  new Logger(NOMBRES[proceso]).log('Proceso operativo');
  return aplicacion;
}
