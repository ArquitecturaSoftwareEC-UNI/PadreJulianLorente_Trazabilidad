import { expect, test } from '@playwright/test';
import { textos } from '../src/textos/catalogo';

// FR-005: página inicial en español, completa en los 3 tamaños y sin controles de demostración. Sin sesión es la
// pantalla de acceso (specs/004).
test.beforeEach(async ({ page }) => {
  const respuesta = await page.goto('/');
  expect(respuesta?.status()).toBe(200);
  await expect(page.getByRole('button', { name: textos.acceso.boton })).toBeVisible();
});

test('muestra la página inicial en español', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page).toHaveTitle(`${textos.inicio.titulo} — ${textos.inicio.institucion}`);
  await expect(page.getByRole('heading', { level: 1, name: textos.acceso.titulo })).toBeVisible();
});

test('no tiene desplazamiento horizontal', async ({ page }) => {
  const sobrante = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobrante).toBeLessThanOrEqual(0);
});

test('no muestra códigos técnicos', async ({ page }) => {
  const visible = await page.locator('body').innerText();
  expect(visible).not.toMatch(/\b(CU|RF|RNF|HU|EP)-?\d/);
});

test('no tiene controles de demostración ni scripts externos', async ({ page, baseURL }) => {
  // El único control es el de ingreso.
  await expect(page.locator('button')).toHaveText([textos.acceso.boton]);
  await expect(page.locator('input, select, textarea')).toHaveCount(0);
  const origenes = await page
    .locator('script[src]')
    .evaluateAll((scripts) => scripts.map((script) => new URL((script as HTMLScriptElement).src).origin));
  for (const origen of origenes) expect(origen).toBe(new URL(baseURL ?? '').origin);
});
