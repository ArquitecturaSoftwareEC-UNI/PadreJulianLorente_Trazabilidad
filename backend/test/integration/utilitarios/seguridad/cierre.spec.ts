// specs/004, RNF-011: tras cerrar sesión no queda nada abierto en ninguna instancia, en menos de 200 ms.
// Necesita Valkey en URL_COLAS.
import 'reflect-metadata';
import type { ServerResponse } from 'node:http';
import { Controller, Get, Logger, Res } from '@nestjs/common';
import { ConexionesValkey } from '../../../../src/plataformas/valkey-redis/conexiones';
import { SesionControlador } from '../../../../src/utilitarios/seguridad/acceso/sesion.controlador';
import { huella } from '../../../../src/utilitarios/seguridad/sesion/almacen.puerto';
import { AlmacenSesionesValkey } from '../../../../src/utilitarios/seguridad/sesion/almacen.valkey';
import { ICanalDeCierres } from '../../../../src/utilitarios/seguridad/sesion/canal.puerto';
import { CanalDeCierresValkey } from '../../../../src/utilitarios/seguridad/sesion/canal.valkey';
import {
  type Aplicacion,
  configuracionDeAcceso,
  crearAplicacion,
  URL_WEB,
} from '../../../unit/utilitarios/seguridad/apoyo-acceso';
import { LIMITES, sesionNueva } from '../../../unit/utilitarios/seguridad/sesion/contrato-almacen';
import { variable } from '../../apoyo/base-de-datos';

/** Un flujo de eventos como el del tablero: se queda abierto hasta que alguien lo corte. */
@Controller('api/prueba-flujo')
class FlujoDePrueba {
  @Get()
  abrir(@Res() salida: ServerResponse): void {
    salida.writeHead(200, { 'content-type': 'text/event-stream' });
    salida.write('data: listo\n\n');
  }
}

const prefijo = `pruebas-cierre-${process.pid}:`;
const conexiones: ConexionesValkey[] = [];
const instancias: Aplicacion[] = [];

async function instancia(): Promise<Aplicacion> {
  const valkey = new ConexionesValkey(
    configuracionDeAcceso('http://localhost:1', { URL_COLAS: variable('URL_COLAS') }),
  );
  conexiones.push(valkey);
  const almacen = new AlmacenSesionesValkey(valkey, LIMITES, Date.now, prefijo);
  const api = await crearAplicacion(configuracionDeAcceso('http://localhost:1'), {
    controladores: [SesionControlador, FlujoDePrueba],
    // Sustituyen a los de memoria: el último registro es el que vale.
    proveedores: [{ provide: ICanalDeCierres, useValue: new CanalDeCierresValkey(valkey) }],
    almacen,
  });
  instancias.push(api);
  return api;
}

const cabeceras = (valor: string) => ({ cookie: `sesion=${valor}`, origin: URL_WEB });

/** Abre el flujo y entrega cuándo lo soltó el servidor. */
async function abrirFlujo(api: Aplicacion, valor: string) {
  const respuesta = await fetch(`${api.base}/api/prueba-flujo`, { headers: cabeceras(valor) });
  expect(respuesta.status).toBe(200);
  const lector = respuesta.body!.getReader();
  await lector.read();
  const estado = { cortadoEn: 0 };
  const fin = (async () => {
    try {
      while (!(await lector.read()).done);
    } catch {
      // Cortado sin terminar la respuesta.
    }
    estado.cortadoEn = performance.now();
  })();
  return { estado, fin, soltar: () => lector.cancel() };
}

let a: Aplicacion;
let b: Aplicacion;

beforeAll(async () => {
  Logger.overrideLogger(false);
  a = await instancia();
  b = await instancia();
});
afterAll(async () => {
  for (const api of instancias) await api.cerrar();
  for (const valkey of conexiones) await valkey.onApplicationShutdown();
});

it('cerrar en una instancia suelta en menos de 200 ms lo abierto en las dos, y nada más', async () => {
  await a.almacen.crear(huella('este-equipo'), sesionNueva(Date.now()));
  await a.almacen.crear(huella('otro-equipo'), sesionNueva(Date.now()));
  const propios = [await abrirFlujo(a, 'este-equipo'), await abrirFlujo(b, 'este-equipo')];
  const ajeno = await abrirFlujo(b, 'otro-equipo');

  const inicio = performance.now();
  const cierre = await fetch(`${a.base}/api/sesion/cierre`, {
    method: 'POST',
    headers: cabeceras('este-equipo'),
  });
  expect(cierre.status).toBe(200);
  await Promise.all(propios.map((flujo) => flujo.fin));
  const tardanza = Math.max(...propios.map((flujo) => flujo.estado.cortadoEn)) - inicio;

  console.log(`Cierre: flujos sueltos en ${tardanza.toFixed(0)} ms`);
  expect(tardanza).toBeLessThan(200);
  expect(ajeno.estado.cortadoEn).toBe(0);
  for (const api of [a, b]) {
    const respuesta = await fetch(`${api.base}/api/sesion`, { headers: cabeceras('este-equipo') });
    expect(respuesta.status).toBe(401);
    const otra = await fetch(`${api.base}/api/sesion`, { headers: cabeceras('otro-equipo') });
    expect(otra.status).toBe(200);
  }

  const repetido = await fetch(`${b.base}/api/sesion/cierre`, {
    method: 'POST',
    headers: cabeceras('este-equipo'),
  });
  expect(repetido.status).toBe(200);
  await ajeno.soltar();
});
