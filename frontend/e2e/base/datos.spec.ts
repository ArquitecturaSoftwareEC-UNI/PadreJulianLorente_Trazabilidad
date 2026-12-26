import { expect, type Page, test } from '@playwright/test';
import { textosDominio } from '../../src/textos/dominio';
import { textos } from '../../src/textos/catalogo';
import { type ApiSimulada, type Ruta, SIN_SESION, simularApi } from './apoyo';

// Spec 005, historia 4: pedir datos, esperar y fallar de una sola forma, y el canal en vivo.
const { base, acceso } = textos;
const NO_DISPONIBLE = 'servicio-no-disponible';
// Los dos códigos de acceso retiran la vista entera: se prueban aparte.
const CODIGOS = Object.keys(textosDominio.errores).filter(
  (codigo) => !['sesion-requerida', 'acceso-no-autorizado'].includes(codigo),
);

async function abrir(page: Page, rutas: Record<string, Ruta> = {}): Promise<ApiSimulada> {
  const api = await simularApi(page, rutas);
  await page.goto('/banco-ui');
  await expect(consulta(page)).toBeVisible();
  return api;
}

const consulta = (page: Page) => page.locator('[data-consulta]');
const pulsar = (page: Page, nombre: string) =>
  page.getByRole('button', { name: nombre, exact: true }).click();
const estado = (datos: unknown, cargando: boolean, error: string | null) =>
  JSON.stringify({ datos, cargando, error });
const esperar = (page: Page, datos: unknown, cargando = false, error: string | null = null) =>
  expect(consulta(page)).toHaveText(estado(datos, cargando, error));

/** Una respuesta que la prueba suelta cuando quiere. */
function retenida(cuerpo: unknown) {
  let soltar!: () => void;
  const espera = new Promise<void>((listo) => (soltar = listo));
  const ruta: Ruta = async () => {
    await espera;
    return { cuerpo };
  };
  return { ruta, soltar };
}

test.describe('consulta', () => {
  test('sin ruta no pide nada', async ({ page }) => {
    const api = await abrir(page);
    await esperar(page, null);
    expect(api.pedidas.filter((una) => una.includes('/api/muestra'))).toEqual([]);
  });

  test('muestra la carga y luego los datos', async ({ page }) => {
    const lenta = retenida({ n: 1 });
    await abrir(page, { 'GET /api/muestra/a': lenta.ruta });
    await pulsar(page, 'Pedir A');
    await esperar(page, null, true);
    lenta.soltar();
    await esperar(page, { n: 1 });
  });

  for (const codigo of CODIGOS) {
    test(`ante «${codigo}» informa ese código`, async ({ page }) => {
      await abrir(page, { 'GET /api/muestra/a': { estado: 400, cuerpo: { codigo } } });
      await pulsar(page, 'Pedir A');
      await esperar(page, null, false, codigo);
    });
  }

  for (const [caso, ruta] of Object.entries({
    'sin red': { sinRed: true },
    'una página de error del proxy': { estado: 502, texto: '<html>Bad Gateway</html>' },
    'una respuesta correcta que no es JSON': { texto: '<html></html>' },
    'un código que no está en el contrato': { estado: 500, cuerpo: { codigo: 'algo-nuevo' } },
    'un nombre heredado como código': { estado: 500, cuerpo: { codigo: 'constructor' } },
  } satisfies Record<string, Ruta>)) {
    test(`${caso} es «no disponible»`, async ({ page }) => {
      await abrir(page, { 'GET /api/muestra/a': ruta });
      await pulsar(page, 'Pedir A');
      await esperar(page, null, false, NO_DISPONIBLE);
    });
  }

  test('una recarga conserva los datos, y si falla también', async ({ page }) => {
    const api = await abrir(page, { 'GET /api/muestra/a': { cuerpo: { n: 1 } } });
    await pulsar(page, 'Pedir A');
    await esperar(page, { n: 1 });

    const lenta = retenida({ n: 2 });
    api.rutas['GET /api/muestra/a'] = lenta.ruta;
    await pulsar(page, 'Recargar');
    await esperar(page, { n: 1 }, true);
    lenta.soltar();
    await esperar(page, { n: 2 });

    api.rutas['GET /api/muestra/a'] = { estado: 503, cuerpo: { codigo: NO_DISPONIBLE } };
    await pulsar(page, 'Recargar');
    await esperar(page, { n: 2 }, false, NO_DISPONIBLE);
  });

  test('al pedir otra cosa no deja los datos de la anterior', async ({ page }) => {
    await abrir(page, {
      'GET /api/muestra/a': { cuerpo: { n: 1 } },
      'GET /api/muestra/b': { sinRed: true },
    });
    await pulsar(page, 'Pedir A');
    await esperar(page, { n: 1 });
    await pulsar(page, 'Pedir B');
    await esperar(page, null, false, NO_DISPONIBLE);
  });

  test('ignora la respuesta atrasada de una petición reemplazada', async ({ page }) => {
    const lenta = retenida({ de: 'a' });
    await abrir(page, { 'GET /api/muestra/a': lenta.ruta, 'GET /api/muestra/b': { cuerpo: { de: 'b' } } });
    await pulsar(page, 'Pedir A');
    await esperar(page, null, true);
    await pulsar(page, 'Pedir B');
    await esperar(page, { de: 'b' });
    lenta.soltar();
    await page.waitForTimeout(300);
    await esperar(page, { de: 'b' });
  });

  test('si la sesión ya no vale, vuelve al acceso', async ({ page }) => {
    const api = await abrir(page);
    api.rutas['GET /api/muestra/a'] = SIN_SESION;
    api.rutas['GET /api/sesion'] = SIN_SESION;
    await pulsar(page, 'Pedir A');
    await expect(page.getByRole('button', { name: acceso.boton })).toBeVisible();
    await expect(consulta(page)).toHaveCount(0);
  });
});

test.describe('pedirDatos y codigoDeError', () => {
  test('envía el cuerpo como JSON', async ({ page }) => {
    let enviado: unknown;
    let tipo: string | undefined;
    await abrir(page, {
      'POST /api/muestra/envio': (peticion) => {
        enviado = peticion.postDataJSON();
        tipo = peticion.headers()['content-type'];
        return { cuerpo: { n: 3 } };
      },
    });
    await pulsar(page, 'Enviar');
    await expect(page.locator('[data-envio]')).toHaveText(JSON.stringify({ datos: { n: 3 } }));
    expect(enviado).toEqual({ estado: 'Atendida' });
    expect(tipo).toContain('application/json');
  });

  test('una descarga fallida da su código', async ({ page }) => {
    await abrir(page, {
      'GET /api/muestra/archivo': { estado: 400, cuerpo: { codigo: 'periodo-invalido' } },
    });
    await pulsar(page, 'Descargar');
    await expect(page.locator('[data-descarga]')).toHaveText('periodo-invalido');
  });
});

test.describe('canal en vivo', () => {
  const canal = (page: Page) => page.locator('[data-canal]');
  // En desarrollo React monta dos veces: el primer canal se cierra al momento y no cuenta.
  const cuantos = (page: Page) =>
    page.evaluate(() => window.flujos.filter((flujo) => flujo.cerradoEn === null).length);
  const creados = (page: Page) => page.evaluate(() => window.flujos.length);
  const enElUltimo = (page: Page, accion: 'abrir' | 'cortar' | 'rechazar') =>
    page.evaluate((cual) => window.flujos.at(-1)![cual](), accion);
  const emitir = (page: Page, evento: string, datos: string) =>
    page.evaluate(([nombre, cuerpo]) => window.flujos.at(-1)!.emitir(nombre, cuerpo), [evento, datos]);

  async function escuchar(page: Page): Promise<ApiSimulada> {
    const api = await abrir(page);
    await pulsar(page, 'Abrir canal');
    await expect.poll(() => cuantos(page)).toBe(1);
    return api;
  }

  test('se abre con la sesión y avisa en cada apertura', async ({ page }) => {
    await escuchar(page);
    const [url, conSesion] = await page.evaluate(
      () => [window.flujos.at(-1)!.url, window.flujos.at(-1)!.withCredentials] as const,
    );
    expect(new URL(url, page.url()).pathname).toBe('/api/muestra/eventos');
    expect(conSesion).toBe(true);
    await enElUltimo(page, 'abrir');
    await expect(canal(page)).toHaveText('["abierto"]');
    await enElUltimo(page, 'cortar');
    await enElUltimo(page, 'abrir');
    await expect(canal(page)).toHaveText('["abierto","abierto"]');
  });

  test('entrega el evento nombrado e ignora uno ilegible u otro', async ({ page }) => {
    await escuchar(page);
    await enElUltimo(page, 'abrir');
    await emitir(page, 'actualizacion', 'esto no es JSON');
    await emitir(page, 'otra-cosa', '{"n":1}');
    await emitir(page, 'actualizacion', '{"n":2}');
    await expect(canal(page)).toHaveText('["abierto",{"n":2}]');
  });

  test('rechazado se reabre a los 5, 10, 20, 40 y 60 s; al abrir vuelve a 5', async ({ page }) => {
    await page.clock.install();
    await escuchar(page);
    let abiertos = 1;
    const reapertura = async (segundos: number) => {
      await enElUltimo(page, 'rechazar');
      await page.clock.runFor(segundos * 1000 - 100);
      expect(await cuantos(page)).toBe(abiertos);
      await page.clock.runFor(200);
      expect(await cuantos(page)).toBe(++abiertos);
    };
    for (const segundos of [5, 10, 20, 40, 60, 60]) await reapertura(segundos);
    await enElUltimo(page, 'abrir');
    await reapertura(5);
  });

  test('cortado no abre otro: lo reintenta el navegador', async ({ page }) => {
    await page.clock.install();
    await escuchar(page);
    await enElUltimo(page, 'abrir');
    await enElUltimo(page, 'cortar');
    await page.clock.runFor(5 * 60_000);
    expect(await cuantos(page)).toBe(1);
  });

  test('al cerrar sesión queda cerrado en menos de 200 ms y nada pinta datos (RNF-011)', async ({ page }) => {
    const lenta = retenida({ n: 9 });
    const api = await escuchar(page);
    api.rutas['GET /api/muestra/a'] = lenta.ruta;
    await enElUltimo(page, 'abrir');
    await pulsar(page, 'Pedir A');
    await page.evaluate(() =>
      document.addEventListener('click', () => Object.assign(window, { inicio: performance.now() }), true),
    );
    const antes = await creados(page);
    await pulsar(page, 'Cerrar sesión de prueba');
    await expect(page.getByRole('button', { name: acceso.boton })).toBeVisible();
    const demora = await page.evaluate(
      () => window.flujos.at(-1)!.cerradoEn! - (window as unknown as { inicio: number }).inicio,
    );
    expect(demora).toBeGreaterThanOrEqual(0);
    expect(demora).toBeLessThan(200);
    lenta.soltar();
    await page.waitForTimeout(300);
    await expect(consulta(page)).toHaveCount(0);
    expect(await creados(page)).toBe(antes);
  });

  test('si se cierra en otra pestaña, también, sin reaperturas pendientes', async ({ context, page }) => {
    // Antes que la web, para oír primero el aviso entre pestañas.
    await page.addInitScript(() => {
      new BroadcastChannel('sesion-cerrada').onmessage = () =>
        Object.assign(window, { inicio: performance.now() });
    });
    await page.clock.install();
    await escuchar(page);
    await enElUltimo(page, 'abrir');
    await enElUltimo(page, 'rechazar');
    await page.clock.runFor(5000);
    await expect.poll(() => cuantos(page)).toBe(2);
    await enElUltimo(page, 'rechazar');
    const antes = await creados(page);

    const otra = await context.newPage();
    await simularApi(otra);
    await otra.goto('/');
    await otra.getByRole('button', { name: base.sesion }).click();
    await otra.getByRole('button', { name: acceso.cerrar }).click();
    await expect(page.getByRole('button', { name: acceso.boton })).toBeVisible();
    await page.clock.runFor(5 * 60_000);
    expect(await creados(page)).toBe(antes);
  });

  test('cerrado desde otra pestaña, el canal abierto se cierra en menos de 200 ms', async ({
    context,
    page,
  }) => {
    await page.addInitScript(() => {
      new BroadcastChannel('sesion-cerrada').onmessage = () =>
        Object.assign(window, { inicio: performance.now() });
    });
    await escuchar(page);
    await enElUltimo(page, 'abrir');
    const otra = await context.newPage();
    await simularApi(otra);
    await otra.goto('/');
    await otra.getByRole('button', { name: base.sesion }).click();
    await otra.getByRole('button', { name: acceso.cerrar }).click();
    await expect(page.getByRole('button', { name: acceso.boton })).toBeVisible();
    const demora = await page.evaluate(
      () => window.flujos.at(-1)!.cerradoEn! - (window as unknown as { inicio: number }).inicio,
    );
    expect(demora).toBeLessThan(200);
  });
});
