// La API del acceso sobre un puerto libre, con sesiones y usuarios en memoria y el proveedor simulado.
import 'reflect-metadata';
import { type INestApplication, Module, type ModuleMetadata, type Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { ConfiguracionEntorno } from '../../../../src/plataformas/proveedores-externos/configuracion';
import { CONFIGURACION } from '../../../../src/plataformas/proveedores-externos/proveedores-externos.modulo';
import { RepositorioConsolidadoMemoria } from '../../../../src/utilitarios/persistencia/memoria/repositorio-memoria';
import { IRepositorioConsolidado } from '../../../../src/utilitarios/persistencia/repositorio.puerto';
import { AccesoControlador } from '../../../../src/utilitarios/seguridad/acceso/acceso.controlador';
import { ProveedorIdentidad } from '../../../../src/utilitarios/seguridad/acceso/proveedor-identidad';
import { PROTECCION } from '../../../../src/utilitarios/seguridad/seguridad.modulo';
import { AlmacenSesionesMemoria } from '../../../../src/utilitarios/seguridad/sesion/almacen.memoria';
import { ICanalDeCierres } from '../../../../src/utilitarios/seguridad/sesion/canal.puerto';
import { ConexionesAbiertas } from '../../../../src/utilitarios/seguridad/sesion/conexiones-abiertas';
import { IAlmacenSesiones } from '../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import { puertoLibre } from '../../puertos';
import { VALOR_JEFE, VALOR_PMO } from './apoyo-idp';
import { CanalDeCierresMemoria } from './sesion/canal-memoria';

export const URL_WEB = 'http://localhost:3001';
export const URL_RETORNO = 'http://localhost:3000/api/acceso/retorno';

export function configuracionDeAcceso(
  emisor: string,
  cambios: Partial<ConfiguracionEntorno> = {},
): ConfiguracionEntorno {
  return {
    ENTORNO: 'local',
    LIMITE_ESPERA_EXTERNA_MS: 2000,
    proceso: 'api',
    acceso: {
      emisor,
      urlRetorno: URL_RETORNO,
      urlWeb: URL_WEB,
      idCliente: 'trazabilidad-web',
      atributoRol: 'groups',
      atributoCuenta: 'preferred_username',
      valorJefe: VALOR_JEFE,
      valorPmo: VALOR_PMO,
      inactividadMinutos: 30,
      maximaHoras: 8,
    },
    ...cambios,
  } as ConfiguracionEntorno;
}

export interface Aplicacion {
  base: string;
  aplicacion: INestApplication;
  almacen: IAlmacenSesiones;
  repositorio: RepositorioConsolidadoMemoria;
  cerrar: () => Promise<void>;
}

export interface Extras {
  controladores?: Type[];
  proveedores?: ModuleMetadata['providers'];
  /** Para probar el vencimiento. */
  ahora?: () => number;
  /** En lugar del de memoria. */
  almacen?: IAlmacenSesiones;
}

export async function crearAplicacion(
  configuracion: ConfiguracionEntorno,
  { controladores = [], proveedores = [], ahora = Date.now, ...extras }: Extras = {},
): Promise<Aplicacion> {
  const almacen =
    extras.almacen ?? new AlmacenSesionesMemoria({ inactividadMinutos: 30, maximaHoras: 8 }, ahora);
  const repositorio = new RepositorioConsolidadoMemoria();

  @Module({
    controllers: [AccesoControlador, ...controladores],
    providers: [
      ProveedorIdentidad,
      { provide: CONFIGURACION, useValue: configuracion },
      { provide: IAlmacenSesiones, useValue: almacen },
      { provide: IRepositorioConsolidado, useValue: repositorio },
      { provide: ICanalDeCierres, useValue: new CanalDeCierresMemoria() },
      ConexionesAbiertas,
      // La misma protección global que registra «ModuloSeguridad».
      ...PROTECCION,
      ...proveedores,
    ],
  })
  class Raiz {}

  const aplicacion = await NestFactory.create(Raiz, { logger: false, abortOnError: false });
  const puerto = await puertoLibre();
  await aplicacion.listen(puerto);
  return {
    base: `http://127.0.0.1:${puerto}`,
    aplicacion,
    almacen,
    repositorio,
    cerrar: () => aplicacion.close(),
  };
}

/** Las cookies de una respuesta, por nombre, con su cabecera completa. */
export function cookiesDe(respuesta: Response): Map<string, string> {
  return new Map(respuesta.headers.getSetCookie().map((linea) => [linea.split('=')[0], linea]));
}

export const parDe = (linea: string): string => linea.split(';')[0];

export interface Intento {
  /** Respuesta de «/api/acceso/retorno». */
  respuesta: Response;
  /** Dirección pedida al proveedor. */
  peticion: URL;
  retorno: string;
  cookieIngreso: string;
}

/** Recorre el ingreso como el navegador, eligiendo cuenta en el proveedor simulado. */
export async function ingresar(
  base: string,
  cuenta: string,
  extra: Record<string, string> = {},
): Promise<Intento> {
  const inicio = await fetch(`${base}/api/acceso/inicio`, { redirect: 'manual' });
  const peticion = new URL(inicio.headers.get('location')!);
  const cookieIngreso = parDe(cookiesDe(inicio).get('ingreso')!);
  const elegida = new URL(peticion);
  for (const [nombre, valor] of Object.entries({ cuenta, ...extra })) elegida.searchParams.set(nombre, valor);
  const autorizado = await fetch(elegida, { redirect: 'manual' });
  const { pathname, search } = new URL(autorizado.headers.get('location')!);
  const retorno = `${base}${pathname}${search}`;
  const respuesta = await fetch(retorno, { redirect: 'manual', headers: { cookie: cookieIngreso } });
  return { respuesta, peticion, retorno, cookieIngreso };
}
