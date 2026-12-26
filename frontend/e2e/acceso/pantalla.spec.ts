import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/catalogo';

// Spec 004, historia 1: la pantalla de acceso en los 3 tamaños (RNF-012), sin campos de credenciales (D-02).
const { acceso } = textos;
const AVISOS = Object.entries(acceso.avisos);

async function abrir(page: Page, consulta = '') {
  const respuesta = await page.goto(`/${consulta}`);
  expect(respuesta?.status()).toBe(200);
  await expect(page.getByRole('button', { name: acceso.boton })).toBeVisible();
}

const sinDesplazamiento = async (page: Page) => {
  const sobrante = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobrante).toBeLessThanOrEqual(0);
};

test('tiene un solo botón y ningún campo ni selector', async ({ page }) => {
  await abrir(page);
  await expect(page.getByRole('heading', { level: 1, name: acceso.titulo })).toBeVisible();
  await expect(page.locator('button')).toHaveCount(1);
  await expect(page.locator('input, select, textarea, form')).toHaveCount(0);
  await expect(page.locator('[data-aviso]')).toHaveCount(0);
  await sinDesplazamiento(page);
});

for (const [resultado, aviso] of AVISOS) {
  test(`explica el resultado «${resultado}» sin códigos`, async ({ page }) => {
    await abrir(page, `?acceso=${resultado}`);
    const alerta = page.locator('[data-aviso]');
    await expect(alerta).toContainText(aviso.titulo);
    await expect(alerta).toContainText(aviso.detalle);
    const visible = await page.locator('body').innerText();
    expect(visible).not.toContain(resultado);
    expect(visible).not.toMatch(/\b(CU|RF|RNF|HU|EP)-?\d|\b(401|403|503)\b/);
    await expect(page.locator('button')).toHaveCount(1);
    await sinDesplazamiento(page);
  });
}

test('un resultado desconocido no muestra ningún aviso', async ({ page }) => {
  await abrir(page, '?acceso=constructor');
  await expect(page.locator('[data-aviso]')).toHaveCount(0);
});

test('todo cabe a lo ancho', async ({ page, viewport }) => {
  await abrir(page, '?acceso=no-autorizado');
  for (const elemento of [page.getByRole('button'), page.locator('[data-aviso]'), page.locator('footer')]) {
    const caja = (await elemento.boundingBox())!;
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(viewport!.width);
  }
});

test('el botón lleva al ingreso de la API', async ({ page }) => {
  await abrir(page);
  await page.route('**/api/acceso/inicio', (ruta) => ruta.fulfill({ body: 'ingreso' }));
  const pedido = page.waitForRequest('**/api/acceso/inicio');
  await page.getByRole('button', { name: acceso.boton }).click();
  expect((await pedido).isNavigationRequest()).toBe(true);
});

// Con los contenedores, la web reenvía «/api/» a la API (research R-10).
test('el ingreso responde desde la dirección de la web', async ({ request }) => {
  const respuesta = await request.get('/api/acceso/inicio', { maxRedirects: 0 });
  expect(respuesta.status()).toBe(302);
});
