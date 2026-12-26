// Apoyo de las pruebas de la web (specs/005-ui-base/contracts/ui-base.md): sesión ficticia, API interceptada y un
// canal de eventos que la prueba controla. No necesita la API ni datos reales.
import type { Page, Request } from '@playwright/test';

export interface Respuesta {
  estado?: number;
  cuerpo?: unknown;
  /** Cuerpo sin formato JSON, como la página de error de un proxy. */
  texto?: string;
  /** La petición falla como sin red. */
  sinRed?: boolean;
}

export type Ruta = Respuesta | ((peticion: Request) => Respuesta | Promise<Respuesta>);

export interface SesionFicticia {
  nombre: string;
  rol: 'Jefe de Desarrollo' | 'PMO';
  venceEn: string;
}

export interface ApiSimulada {
  /** «MÉTODO /ruta» de cada petición, en orden. */
  pedidas: string[];
  /** Por «MÉTODO /ruta», con o sin consulta. Se pueden cambiar durante la prueba. */
  rutas: Record<string, Ruta>;
  sesion: SesionFicticia;
}

export const SIN_SESION: Respuesta = { estado: 401, cuerpo: { codigo: 'sesion-requerida' } };
const NO_DISPONIBLE: Respuesta = { estado: 503, cuerpo: { codigo: 'servicio-no-disponible' } };

export async function simularApi(
  page: Page,
  rutas: Record<string, Ruta> = {},
  sesion: Partial<SesionFicticia> = {},
): Promise<ApiSimulada> {
  const api: ApiSimulada = {
    pedidas: [],
    rutas: {},
    sesion: {
      nombre: 'Jefatura Ficticia',
      rol: 'Jefe de Desarrollo',
      venceEn: new Date(Date.now() + 30 * 60_000).toISOString(),
      ...sesion,
    },
  };
  const vigente = () => ({ cuerpo: api.sesion });
  api.rutas = {
    'GET /api/sesion': vigente,
    'POST /api/sesion/actividad': vigente,
    'POST /api/sesion/cierre': () => {
      // Ya cerrada, la consulta deja de valer.
      api.rutas['GET /api/sesion'] = SIN_SESION;
      api.rutas['POST /api/sesion/actividad'] = SIN_SESION;
      return { cuerpo: { urlCierreProveedor: null } };
    },
    ...rutas,
  };

  await page.addInitScript(sustituirEventSource);
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    async (ruta) => {
      const peticion = ruta.request();
      const { pathname, search } = new URL(peticion.url());
      const pedida = `${peticion.method()} ${pathname}`;
      api.pedidas.push(pedida + search);
      const elegida = api.rutas[pedida + search] ?? api.rutas[pedida] ?? NO_DISPONIBLE;
      const respuesta = typeof elegida === 'function' ? await elegida(peticion) : elegida;
      if (respuesta.sinRed) return ruta.abort();
      // En desarrollo la web y la API tienen orígenes distintos.
      const cabeceras = {
        'access-control-allow-origin': new URL(page.url()).origin,
        'access-control-allow-credentials': 'true',
      };
      await ruta.fulfill({
        status: respuesta.estado ?? 200,
        headers: cabeceras,
        ...(respuesta.texto === undefined
          ? { json: respuesta.cuerpo ?? {} }
          : { body: respuesta.texto, contentType: 'text/html' }),
      });
    },
  );
  return api;
}

export interface FlujoSimulado extends EventTarget {
  url: string;
  withCredentials: boolean;
  readyState: number;
  /** «performance.now()» de cuando la web lo cerró; «null» si sigue abierto. */
  cerradoEn: number | null;
  abrir(): void;
  emitir(evento: string, datos: string): void;
  /** Corte de red: el navegador lo reintenta solo. */
  cortar(): void;
  /** Respuesta que no es 200: el canal queda cerrado. */
  rechazar(): void;
}

declare global {
  interface Window {
    flujos: FlujoSimulado[];
  }
}

// Se ejecuta en la página: no puede usar nada de este archivo.
function sustituirEventSource(): void {
  window.flujos = [];
  class Flujo extends EventTarget {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 2;
    readyState = 0;
    cerradoEn: number | null = null;
    onopen: ((evento: Event) => void) | null = null;
    onmessage: ((evento: Event) => void) | null = null;
    onerror: ((evento: Event) => void) | null = null;
    readonly url: string;
    readonly withCredentials: boolean;

    constructor(url: string, opciones?: EventSourceInit) {
      super();
      this.url = url;
      this.withCredentials = opciones?.withCredentials ?? false;
      window.flujos.push(this);
    }

    private avisar(evento: Event) {
      if (this.cerradoEn !== null) return;
      this.dispatchEvent(evento);
      if (evento.type === 'open') this.onopen?.(evento);
      if (evento.type === 'message') this.onmessage?.(evento);
      if (evento.type === 'error') this.onerror?.(evento);
    }
    abrir() {
      this.readyState = 1;
      this.avisar(new Event('open'));
    }
    emitir(evento: string, datos: string) {
      this.avisar(new MessageEvent(evento, { data: datos }));
    }
    cortar() {
      this.readyState = 0;
      this.avisar(new Event('error'));
    }
    rechazar() {
      this.readyState = 2;
      this.avisar(new Event('error'));
    }
    close() {
      this.readyState = 2;
      this.cerradoEn ??= performance.now();
    }
  }
  window.EventSource = Flujo as unknown as typeof EventSource;
}
