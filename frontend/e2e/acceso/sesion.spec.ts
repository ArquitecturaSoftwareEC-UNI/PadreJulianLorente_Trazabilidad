import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/catalogo';
import { type ApiSimulada, SIN_SESION, simularApi } from '../base/apoyo';

// Spec 004, historia 4: cerrar, vencer y actividad. Toda la API se intercepta (specs/005, research R-07).
const { acceso, base } = textos;
const AHORA = new Date('2027-01-11T09:00:00Z');
const enMinutos = (minutos: number) => new Date(AHORA.getTime() + minutos * 60_000).toISOString();

const botonIngresar = (page: Page) => page.getByRole('button', { name: acceso.boton });
const botonSesion = (page: Page) => page.getByRole('button', { name: base.sesion });
const botonCerrar = (page: Page) => page.getByRole('button', { name: acceso.cerrar });
const datos = (page: Page) => page.getByText('Jefatura Ficticia');
const vista = (page: Page) => page.getByRole('heading', { level: 1, name: base.resumen });
const cuantas = (api: ApiSimulada, pedida: string) => api.pedidas.filter((una) => una === pedida).length;

async function entrar(page: Page): Promise<ApiSimulada> {
  await page.clock.install({ time: AHORA });
  const api = await simularApi(page, {}, { venceEn: enMinutos(30) });
  await page.goto('/');
  await expect(botonSesion(page)).toBeVisible();
  return api;
}

async function cerrarDesdeElMenu(page: Page) {
  await botonSesion(page).click();
  await botonCerrar(page).click();
}

async function sinSesion(page: Page) {
  await expect(botonIngresar(page)).toBeVisible();
  await expect(datos(page)).toHaveCount(0);
  await expect(vista(page)).toHaveCount(0);
  await expect(botonSesion(page)).toHaveCount(0);
}

test('con sesión muestra quién ingresó, sin desplazamiento horizontal', async ({ page }) => {
  await entrar(page);
  await expect(vista(page)).toBeVisible();
  await botonSesion(page).click();
  await expect(datos(page)).toBeVisible();
  await expect(botonIngresar(page)).toHaveCount(0);
  const sobrante = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobrante).toBeLessThanOrEqual(0);
});

test('al cerrar vuelve al acceso y «atrás» no muestra datos', async ({ page }) => {
  await page.goto('/?antes=1');
  const api = await entrar(page);
  await cerrarDesdeElMenu(page);
  await sinSesion(page);
  expect(cuantas(api, 'POST /api/sesion/cierre')).toBe(1);
  await page.goBack();
  await sinSesion(page);
});

test('si el proveedor ofrece cierre, va allí', async ({ page }) => {
  const api = await entrar(page);
  api.rutas['POST /api/sesion/cierre'] = {
    cuerpo: { urlCierreProveedor: 'http://proveedor.example/cierre' },
  };
  await page.route('http://proveedor.example/**', (ruta) => ruta.fulfill({ body: 'cierre del proveedor' }));
  await cerrarDesdeElMenu(page);
  await page.waitForURL('http://proveedor.example/cierre');
});

test('si no se pudo cerrar, lo dice y no da la sesión por cerrada', async ({ page }) => {
  const api = await entrar(page);
  api.rutas['POST /api/sesion/cierre'] = { estado: 503, cuerpo: { codigo: 'servicio-no-disponible' } };
  await cerrarDesdeElMenu(page);
  await expect(page.locator('[data-aviso]')).toHaveText(acceso.sinCerrar);
  await expect(botonCerrar(page)).toBeVisible();
});

test('cuando la API ya no acepta la sesión, retira los datos', async ({ page }) => {
  const api = await entrar(page);
  api.rutas['GET /api/sesion'] = SIN_SESION;
  api.rutas['POST /api/sesion/actividad'] = SIN_SESION;
  await page.mouse.click(5, 300);
  await sinSesion(page);
});

test('a la hora de vencer lo comprueba', async ({ page }) => {
  const api = await entrar(page);
  await page.clock.runFor(29 * 60_000);
  expect(cuantas(api, 'GET /api/sesion')).toBe(1);

  api.sesion.venceEn = enMinutos(59);
  await page.clock.runFor(61_000);
  await expect.poll(() => cuantas(api, 'GET /api/sesion')).toBe(2);
  await expect(vista(page)).toBeVisible();

  api.rutas['GET /api/sesion'] = SIN_SESION;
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
  await cerrarDesdeElMenu(page);
  await sinSesion(otra);
});

test('al volver a ver la pestaña comprueba la sesión', async ({ page }) => {
  const api = await entrar(page);
  api.rutas['GET /api/sesion'] = SIN_SESION;
  // La pestaña de las pruebas siempre está visible: basta con el aviso del navegador.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await sinSesion(page);
});

// El aviso de actividad se respondió bien, pero su contenido llega cuando la sesión ya se perdió (specs/005, FR-009).
test('una respuesta atrasada del aviso de actividad no devuelve la sesión', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (...argumentos) => {
      const respuesta = await original(...argumentos);
      if (String(argumentos[0]).endsWith('/api/sesion/actividad')) {
        const leer = respuesta.json.bind(respuesta);
        respuesta.json = async () => {
          await new Promise<void>((listo) => Object.assign(window, { soltar: listo }));
          return leer();
        };
      }
      return respuesta;
    };
  });
  const api = await entrar(page);
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => 'soltar' in window);

  api.rutas['GET /api/sesion'] = SIN_SESION;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await sinSesion(page);
  await page.evaluate(() => (window as unknown as { soltar: () => void }).soltar());
  await page.waitForTimeout(300);
  await sinSesion(page);
});
