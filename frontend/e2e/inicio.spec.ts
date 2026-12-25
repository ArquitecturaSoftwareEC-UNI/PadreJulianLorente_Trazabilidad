import { expect, test } from '@playwright/test';
import { textos } from '../src/textos/catalogo';

// FR-005: página inicial neutra, en español, completa en los 3 tamaños y sin controles de demostración.
test.beforeEach(async ({ page }) => {
  const respuesta = await page.goto('/');
  expect(respuesta?.status()).toBe(200);
});

test('muestra la página inicial en español', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page).toHaveTitle(`${textos.inicio.titulo} — ${textos.inicio.institucion}`);
  await expect(page.getByRole('heading', { level: 1, name: textos.inicio.titulo })).toBeVisible();
  await expect(page.getByText(textos.inicio.estado)).toBeVisible();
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
  await expect(page.locator('button, input, select, textarea')).toHaveCount(0);
  const origenes = await page
    .locator('script[src]')
    .evaluateAll((scripts) => scripts.map((script) => new URL((script as HTMLScriptElement).src).origin));
  for (const origen of origenes) expect(origen).toBe(new URL(baseURL ?? '').origin);
});
