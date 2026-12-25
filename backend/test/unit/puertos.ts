// Utilidades de puertos para las pruebas de arranque.
import { type AddressInfo, createServer } from 'node:net';

export function puertoLibre(): Promise<number> {
  return new Promise((resolve, reject) => {
    const servidor = createServer().once('error', reject);
    servidor.listen(0, () => {
      const { port } = servidor.address() as AddressInfo;
      servidor.close(() => resolve(port));
    });
  });
}

/** Verdadero si nadie escucha en el puerto. */
export function estaLibre(puerto: number): Promise<boolean> {
  return new Promise((resolve) => {
    const servidor = createServer().once('error', () => resolve(false));
    servidor.listen(puerto, () => servidor.close(() => resolve(true)));
  });
}
