// Arranca el proveedor de identidad simulado («backend/scripts/idp-simulado.mjs») en un puerto libre.
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const GUION = join(__dirname, '..', '..', '..', '..', 'scripts', 'idp-simulado.mjs');

export const VALOR_JEFE = 'jefatura-desarrollo';
export const VALOR_PMO = 'pmo';

export interface Proveedor {
  emisor: string;
  parar: () => void;
}

export async function arrancarProveedor(cambios: Record<string, string> = {}): Promise<Proveedor> {
  const proceso = spawn(process.execPath, [GUION], {
    env: {
      ...process.env,
      IDP_PUERTO: '0',
      OIDC_VALOR_JEFE: VALOR_JEFE,
      OIDC_VALOR_PMO: VALOR_PMO,
      OIDC_ATRIBUTO_ROL: 'groups',
      OIDC_ATRIBUTO_CUENTA: 'preferred_username',
      IDP_SIN_CIERRE: '',
      ...cambios,
    },
  });
  const emisor = await new Promise<string>((listo, fallo) => {
    proceso.stdout.on('data', (trozo: Buffer) => {
      const direccion = /http:\/\/localhost:\d+/.exec(String(trozo))?.[0];
      if (direccion) listo(direccion);
    });
    proceso.on('exit', (codigo) => fallo(new Error(`El proveedor simulado terminó con ${codigo}`)));
  });
  return { emisor, parar: () => void proceso.kill() };
}
