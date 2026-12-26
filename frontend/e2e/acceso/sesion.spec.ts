import { expect, type Page, type Route, test } from '@playwright/test';
import { textos } from '../../src/textos/catalogo';

// Spec 004, historia 4: cerrar, vencer y actividad. La API se intercepta.
const { acceso, inicio } = textos;
const AHORA = new Date('2027-01-11T09:00:00Z');
const enMinutos = (minutos: number) => new Date(AHORA.getTime() + minutos * 60_000).toISOString();
const sesion = (venceEn = enMinutos(30)) => ({
  nombre: 'Jefatura Ficticia',
  rol: 'Jefe de Desarrollo',
  venceEn,
});

interface Api {
  pedidas: string[];
  consulta: { estado: number; cuerpo: unknown };
  cierre: { estado: number; cuerpo: unknown };
}

async function simular(page: Page): Promise<Api> {
  const api: Api = {
    pedidas: [],
    consulta: { estado: 200, cuerpo: sesion() },
    cierre: { estado: 200, cuerpo: { urlCierreProveedor: null } },
  };
  const responder = (ruta: Route, { estado, cuerpo }: Api['consulta']) =>
    ruta.fulfill({
      status: estado,
      json: cuerpo,
      headers: {
        'access-control-allow-origin': new URL(page.url()).origin,
        'access-control-allow-credentials': 'true',
      },
    });
  await page.route('**/api/sesion**', (ruta) => {
    const camino = new URL(ruta.request().url()).pathname;
    api.pedidas.push(`${ruta.request().method()} ${camino}`);
    if (camino.endsWith('/cierre')) {
      const cierre = api.cierre;
      // Ya cerrada, la consulta deja de valer.
      if (cierre.estado === 200) api.consulta = { estado: 401, cuerpo: { codigo: 'sesion-requerida' } };
      return responder(ruta, cierre);
    }
    return responder(ruta, api.consulta);
  });
  return api;
}

const botonIngresar = (page: Page) => page.getByRole('button', { name: acceso.boton });
const botonCerrar = (page: Page) => page.getByRole('button', { name: acceso.cerrar });
const datos = (page: Page) => page.getByText('Jefatura Ficticia');
const cuantas = (api: Api, pedida: string) => api.pedidas.filter((una) => una === pedida).length;

async function entrar(page: Page): Promise<Api> {
  await page.clock.install({ time: AHORA });
  const api = await simular(page);
  await page.goto('/');
  await expect(botonCerrar(page)).toBeVisible();
  return api;
}

async function sinSesion(page: Page) {
  await expect(botonIngresar(page)).toBeVisible();
  await expect(datos(page)).toHaveCount(0);
  await expect(botonCerrar(page)).toHaveCount(0);
}

test('con sesión muestra quién ingresó, sin desplazamiento horizontal', async ({ page }) => {
  await entrar(page);
  await expect(datos(page)).toBeVisible();
  await expect(page.getByText(inicio.estado)).toBeVisible();
  await expect(botonIngresar(page)).toHaveCount(0);
  const sobrante = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobrante).toBeLessThanOrEqual(0);
});

test('al cerrar vuelve al acceso y «atrás» no muestra datos', async ({ page }) => {
  await page.goto('/?antes=1');
  const api = await entrar(page);
  await botonCerrar(page).click();
  await sinSesion(page);
  expect(cuantas(api, 'POST /api/sesion/cierre')).toBe(1);
  await page.goBack();
  await sinSesion(page);
});

test('si el proveedor ofrece cierre, va allí', async ({ page }) => {
  const api = await entrar(page);
  api.cierre = { estado: 200, cuerpo: { urlCierreProveedor: 'http://proveedor.example/cierre' } };
  await page.route('http://proveedor.example/**', (ruta) => ruta.fulfill({ body: 'cierre del proveedor' }));
  await botonCerrar(page).click();
  await page.waitForURL('http://proveedor.example/cierre');
});

test('si no se pudo cerrar, lo dice y no da la sesión por cerrada', async ({ page }) => {
  const api = await entrar(page);
  api.cierre = { estado: 503, cuerpo: { codigo: 'servicio-no-disponible' } };
  await botonCerrar(page).click();
  await expect(page.locator('[data-aviso]')).toHaveText(acceso.sinCerrar);
  await expect(botonCerrar(page)).toBeVisible();
});

test('cuando la API ya no acepta la sesión, retira los datos', async ({ page }) => {
  const api = await entrar(page);
  api.consulta = { estado: 401, cuerpo: { codigo: 'sesion-requerida' } };
  await page.mouse.click(5, 300);
  await sinSesion(page);
});

test('a la hora de vencer lo comprueba', async ({ page }) => {
  const api = await entrar(page);
  await page.clock.runFor(29 * 60_000);
  expect(cuantas(api, 'GET /api/sesion')).toBe(1);

  api.consulta = { estado: 200, cuerpo: sesion(enMinutos(59)) };
  await page.clock.runFor(61_000);
  await expect.poll(() => cuantas(api, 'GET /api/sesion')).toBe(2);
  await expect(botonCerrar(page)).toBeVisible();

  api.consulta = { estado: 401, cuerpo: { codigo: 'sesion-requerida' } };
  await page.clock.runFor(30 * 60_000);
  await sinSesion(page);
});

test('avisa la actividad como máximo una vez por minuto, incluida la última', async ({ page }) => {
  const api = await entrar(page);
  const avisos = () => cuantas(api, 'POST /api/sesion/actividad');
  await page.clock.runFor(5 * 60_000);
  expect(avisos()).toBe(0);

  await page.keyboard.press('Tab');
  await expect.poll(avisos).toBe(1);
  await page.keyboard.press('Tab');
  // «wheel» no espera a que la página lo reciba: sin esto podría llegar ya en la ventana siguiente.
  const recibida = await page.evaluateHandle(() => ({
    rueda: new Promise<void>((listo) => window.addEventListener('wheel', () => listo(), { once: true })),
  }));
  await page.mouse.wheel(0, 100);
  await recibida.evaluate(({ rueda }) => rueda);
  await page.clock.runFor(59_000);
  expect(avisos()).toBe(1);
  await page.clock.runFor(2_000);
  await expect.poll(avisos).toBe(2);
  await page.clock.runFor(5 * 60_000);
  expect(avisos()).toBe(2);
});

test('al cerrar en una pestaña, las demás retiran los datos', async ({ context, page }) => {
  await entrar(page);
  const otra = await context.newPage();
  await entrar(otra);
  await botonCerrar(page).click();
  await sinSesion(otra);
});

test('al volver a ver la pestaña comprueba la sesión', async ({ page }) => {
  const api = await entrar(page);
  api.consulta = { estado: 401, cuerpo: { codigo: 'sesion-requerida' } };
  // La pestaña de las pruebas siempre está visible: basta con el aviso del navegador.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await sinSesion(page);
});
