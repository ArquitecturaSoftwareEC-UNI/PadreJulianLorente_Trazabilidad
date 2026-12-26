import { Logger } from '@nestjs/common';
import type { ConfiguracionEntorno } from '../../../../src/plataformas/proveedores-externos/configuracion';
import { ConexionesValkey } from '../../../../src/plataformas/valkey-redis/conexiones';
import { puertoLibre } from '../../puertos';

// specs/003-contratos-puertos, contracts/puertos-salida.md «Configuración nueva» (FR-024).
const crear = (URL_COLAS: string) => new ConexionesValkey({ URL_COLAS } as ConfiguracionEntorno);
const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('ConexionesValkey', () => {
  afterEach(() => jest.restoreAllMocks());

  it('no conecta al pedir la conexión', async () => {
    const conexiones = crear('redis://localhost:6379');
    expect(conexiones.para('difusion').status).toBe('wait');
    await conexiones.onApplicationShutdown();
  });

  it('entrega una conexión por uso, con la dirección configurada', async () => {
    const conexiones = crear('redis://equipo.example:6390');
    const difusion = conexiones.para('difusion');
    expect(conexiones.para('difusion')).toBe(difusion);
    expect(conexiones.para('cola')).not.toBe(difusion);
    expect(difusion.options).toMatchObject({ host: 'equipo.example', port: 6390 });
    expect(
      conexiones.para('consumo', { maxRetriesPerRequest: null }).options.maxRetriesPerRequest,
    ).toBeNull();
    await conexiones.onApplicationShutdown();
  });

  it('al apagar cierra todas, también las que no se usaron', async () => {
    const conexiones = crear('redis://localhost:6379');
    const abiertas = [conexiones.para('difusion'), conexiones.para('cola')];
    await conexiones.onApplicationShutdown();
    expect(abiertas.map((conexion) => conexion.status)).toEqual(['end', 'end']);
  });

  it('sin servidor avisa una sola vez, sin la dirección, y se cierra sin esperar', async () => {
    const aviso = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const consola = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const conexiones = crear(`redis://:clave-ficticia${'@'}127.0.0.1:${await puertoLibre()}`);
    const conexion = conexiones.para('cola');
    const orden = conexion.ping().catch(() => 'rechazada');

    await esperar(400);
    const inicio = Date.now();
    await conexiones.onApplicationShutdown();

    expect(Date.now() - inicio).toBeLessThan(2000);
    await expect(orden).resolves.toBe('rechazada');
    expect(aviso).toHaveBeenCalledTimes(1);
    expect(String(aviso.mock.calls[0])).not.toMatch(/clave-ficticia|127\.0\.0\.1/);
    expect(consola).not.toHaveBeenCalled();
  });
});
