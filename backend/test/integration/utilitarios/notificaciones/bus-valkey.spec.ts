import { connect, createServer, type Server, type Socket } from 'node:net';
import { Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import type { ConfiguracionEntorno } from '../../../../src/plataformas/proveedores-externos/configuracion';
import { ConexionesValkey } from '../../../../src/plataformas/valkey-redis/conexiones';
import { BusValkey } from '../../../../src/utilitarios/notificaciones/eventos/bus-valkey';
import {
  aviso,
  contratoDelBus,
  hasta,
  reposo,
} from '../../../unit/utilitarios/notificaciones/eventos/contrato-bus';
import { puertoLibre } from '../../../unit/puertos';
import { variable } from '../../apoyo/base-de-datos';

// Necesita Valkey en URL_COLAS. Cada prueba usa su propio prefijo y borra lo que dejó.
let serie = 0;

function medio(url = variable('URL_COLAS')) {
  const prefijo = `pruebas-bus-${process.pid}-${serie++}`;
  const canal = `${prefijo}:tablero`;
  const admin = new Redis(variable('URL_COLAS'));
  const abiertas: { bus: BusValkey; conexiones: ConexionesValkey }[] = [];
  const suscritos = async () => Number(((await admin.pubsub('NUMSUB', canal)) as unknown[])[1]);
  const instancia = () => {
    const conexiones = new ConexionesValkey({ URL_COLAS: url } as ConfiguracionEntorno);
    const bus = new BusValkey(conexiones, { prefijo, esperaEntreIntentosMs: 50 });
    abiertas.push({ bus, conexiones });
    return bus;
  };
  return {
    instancia,
    asentar: (deTablero: number) => hasta(async () => (await suscritos()) === deTablero),
    cortar: async () => {
      const antes = await suscritos();
      await admin.client('KILL', 'TYPE', 'pubsub');
      await hasta(async () => (await suscritos()) === antes);
    },
    cerrar: async () => {
      for (const { bus, conexiones } of abiertas.splice(0)) {
        await bus.onModuleDestroy();
        await conexiones.onApplicationShutdown();
      }
      const cola = new Queue('alertas', { connection: admin, prefix: prefijo });
      await cola.obliterate({ force: true });
      await cola.close();
      await admin.quit();
    },
  };
}

beforeAll(() => Logger.overrideLogger(false));

describe('BusValkey', () => {
  contratoDelBus(() => Promise.resolve(medio()));
});

it('una instancia apagada deja de consumir y el aviso lo recibe la siguiente', async () => {
  const banco = medio();
  const primera = banco.instancia();
  const recibidos: string[] = [];
  primera.suscribir('alertas', ({ idCiclo }) => {
    recibidos.push(`primera ${idCiclo}`);
    return Promise.resolve();
  });
  await primera.publicar(aviso('c1'));
  await hasta(() => recibidos.length === 1);
  await primera.onModuleDestroy();

  await banco.instancia().publicar(aviso('c2'));
  await reposo(200);
  banco.instancia().suscribir('alertas', ({ idCiclo }) => {
    recibidos.push(`segunda ${idCiclo}`);
    return Promise.resolve();
  });
  await hasta(() => recibidos.length === 2);
  expect(recibidos).toEqual(['primera c1', 'segunda c2']);
  await banco.cerrar();
});

it('arranca sin colas y funciona cuando aparecen, sin reiniciar', async () => {
  const destino = new URL(variable('URL_COLAS'));
  const puerto = await puertoLibre();
  const url = new URL(destino);
  url.hostname = '127.0.0.1';
  url.port = String(puerto);

  const banco = medio(url.toString());
  const bus = banco.instancia();
  const recibidos: string[] = [];
  let recuperaciones = 0;
  bus.suscribir('alertas', ({ idCiclo }) => {
    recibidos.push(`alertas ${idCiclo}`);
    return Promise.resolve();
  });
  bus.suscribir(
    'tablero',
    ({ idCiclo }) => {
      recibidos.push(`tablero ${idCiclo}`);
      return Promise.resolve();
    },
    () => {
      recuperaciones += 1;
      return Promise.resolve();
    },
  );
  await expect(bus.publicar(aviso('sin-colas'))).resolves.toBe(false);

  // Valkey «aparece»: un reenvío desde el puerto que no atendía nadie.
  const conexiones: Socket[] = [];
  const reenvio: Server = createServer((entrada) => {
    const salida = connect(Number(destino.port || 6379), destino.hostname);
    conexiones.push(entrada, salida);
    entrada.pipe(salida).pipe(entrada);
    entrada.on('error', () => salida.destroy());
    salida.on('error', () => entrada.destroy());
  });
  await new Promise<void>((listo) => reenvio.listen(puerto, '127.0.0.1', listo));

  await hasta(() => recuperaciones === 1);
  await expect(bus.publicar(aviso('con-colas'))).resolves.toBe(true);
  await hasta(() => recibidos.includes('alertas con-colas') && recibidos.includes('tablero con-colas'));

  await banco.cerrar();
  conexiones.forEach((conexion) => conexion.destroy());
  await new Promise((listo) => reenvio.close(listo));
}, 30_000);
