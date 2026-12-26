import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/catalogo';
import { type SesionFicticia, simularApi } from './apoyo';

// Spec 005, historia 1: la vista única con su estructura y su sesión. No depende de las partes de los lotes.
const { base, acceso } = textos;

async function entrar(page: Page, sesion: Partial<SesionFicticia> = {}) {
  await simularApi(page, {}, sesion);
  await page.goto('/');
  await expect(botonSesion(page)).toBeVisible();
}

const botonSesion = (page: Page) => page.getByRole('button', { name: base.sesion });
const menu = (page: Page) => page.getByRole('group', { name: base.sesion });
const esMovil = (page: Page) => page.viewportSize()!.width < 640;
const pestania = (page: Page, nombre: string) =>
  page.getByRole('navigation', { name: base.secciones }).getByRole('button', { name: nombre, exact: true });
const titulo = (page: Page) => page.getByRole('heading', { level: 1 });

async function sobranteHorizontal(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test('al entrar muestra la cabecera y «Resumen»', async ({ page }) => {
  await entrar(page);
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('banner').getByText(base.marca)).toBeVisible({ visible: !esMovil(page) });
  await expect(titulo(page)).toHaveText(base.resumen);
  await expect(pestania(page, base.resumen)).toHaveAttribute('aria-current', 'page');
});

test('cambia de sección sin recargar y marca la activa', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => Object.assign(window, { sinRecargar: true }));
  const modulos = esMovil(page) ? base.modulosCorto : base.modulos;
  for (const [boton, nombre] of [
    [base.equipo, base.equipo],
    [modulos, base.modulos],
    [base.resumen, base.resumen],
  ]) {
    await pestania(page, boton).click();
    await expect(titulo(page)).toHaveText(nombre);
    await expect(pestania(page, boton)).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('[aria-current]')).toHaveCount(2); // una por cada juego de pestañas
  }
  expect(await page.evaluate(() => 'sinRecargar' in window)).toBe(true);
});

test('Jefatura y PMO ven lo mismo', async ({ browser, baseURL, viewport }) => {
  const vistas: string[] = [];
  for (const rol of ['Jefe de Desarrollo', 'PMO'] as const) {
    const contexto = await browser.newContext({ baseURL, viewport });
    const page = await contexto.newPage();
    await entrar(page, { rol });
    vistas.push(await page.locator('body').innerText());
    await contexto.close();
  }
  expect(vistas[1]).toBe(vistas[0]);
});

test('el menú de sesión dice quién ingresó y cómo salir, sin cambio de rol', async ({ page }) => {
  await entrar(page, { rol: 'PMO', nombre: 'Analista Ficticia' });
  await expect(menu(page)).toHaveCount(0);
  await botonSesion(page).click();
  await expect(botonSesion(page)).toHaveAttribute('aria-expanded', 'true');
  for (const texto of [
    'Analista Ficticia',
    `PMO · ${acceso.soloLectura}`,
    base.sesionSegura,
    base.cifrado,
    base.datosSocios,
    base.anonimizados,
  ]) {
    await expect(menu(page)).toContainText(texto);
  }
  await expect(menu(page).getByRole('button')).toHaveText([acceso.cerrar]);
  await expect(page.locator('select, input')).toHaveCount(0);
});

for (const [nombre, iniciales] of [
  ['Ing. Marco Cueva', 'MC'],
  ['Jefatura', 'J'],
  ['María del Carmen Rodríguez Fernández de la Torre y Villavicencio', 'MC'],
]) {
  test(`las iniciales de «${nombre}» son ${iniciales}`, async ({ page }) => {
    await entrar(page, { nombre });
    await expect(botonSesion(page)).toHaveText(iniciales);
    await botonSesion(page).click();
    await expect(menu(page)).toContainText(nombre);
    expect(await sobranteHorizontal(page)).toBeLessThanOrEqual(0);
  });
}

test('el menú se cierra con Esc y al pulsar fuera', async ({ page }) => {
  await entrar(page);
  await botonSesion(page).click();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await expect(botonSesion(page)).toBeFocused();

  await botonSesion(page).click();
  await menu(page).getByText(base.sesionSegura).click();
  await expect(menu(page)).toBeVisible();
  await page.mouse.click(5, 300);
  await expect(menu(page)).toHaveCount(0);
});

test('el menú cabe en la pantalla y en móvil ocupa el ancho', async ({ page }) => {
  await entrar(page);
  await botonSesion(page).click();
  const caja = (await menu(page).boundingBox())!;
  const ancho = page.viewportSize()!.width;
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
  if (esMovil(page)) expect(caja.width).toBeGreaterThanOrEqual(ancho - 32);
});

test('no hay desplazamiento, controles de demostración, códigos ni recursos ajenos', async ({
  page,
  baseURL,
}) => {
  const ajenas: string[] = [];
  page.on('request', (peticion) => {
    const url = new URL(peticion.url());
    // En desarrollo la API puede estar en otro origen.
    if (!url.pathname.startsWith('/api/') && url.origin !== new URL(baseURL!).origin) ajenas.push(url.href);
  });
  await entrar(page);
  expect(await sobranteHorizontal(page)).toBeLessThanOrEqual(0);
  const visible = await page.locator('body').innerText();
  expect(visible).not.toMatch(/\b(CU|RF|RNF|HU|EP|D)-?\d|\b(401|403|503)\b|demostración|Cambiar a/);
  expect(ajenas).toEqual([]);
});

// Con una parte en cada sitio (FR-003): las de la vista real y las de prueba del banco.
for (const ruta of ['/', '/banco-ui/marco']) {
  test(`con todas las partes colocadas, «${ruta}» no se desplaza a lo ancho`, async ({ page }) => {
    await simularApi(page);
    await page.goto(ruta);
    await expect(botonSesion(page)).toBeInViewport();
    expect(await sobranteHorizontal(page)).toBeLessThanOrEqual(0);
    const filtrar = page.getByRole('button', { name: 'Filtrar', exact: true });
    if (await filtrar.count()) {
      await filtrar.click();
      expect(await sobranteHorizontal(page)).toBeLessThanOrEqual(0);
    }
    for (const nombre of [base.equipo, esMovil(page) ? base.modulosCorto : base.modulos]) {
      await pestania(page, nombre).click();
      expect(await sobranteHorizontal(page)).toBeLessThanOrEqual(0);
    }
  });
}
