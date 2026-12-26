import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/catalogo';
import { type ApiSimulada, SIN_SESION, simularApi } from './apoyo';

// Spec 005, historia 3: cómo se hablan las áreas. Se prueba con partes de prueba en el banco (FR-021).
const { base, acceso } = textos;

async function abrir(page: Page, ruta: string): Promise<ApiSimulada> {
  const api = await simularApi(page);
  await page.goto(ruta);
  await expect(
    page.getByRole('button', { name: base.sesion }).or(page.locator('[data-estado]')),
  ).toBeVisible();
  return api;
}

test('lo que un componente filtra lo lee otro, y se retira', async ({ page }) => {
  await abrir(page, '/banco-ui');
  const estado = page.locator('[data-estado]');
  const pulsar = (nombre: string) => page.getByRole('button', { name: nombre, exact: true }).click();
  const esperar = (filtros: object, busqueda: string, hayFiltros: boolean) =>
    expect(estado).toHaveText(JSON.stringify({ filtros, busqueda, hayFiltros }));

  await esperar({}, '', false);
  await pulsar('Filtrar módulo');
  await pulsar('Filtrar etapa');
  await esperar({ modulo: 'SWI', etapa: '2_Desarrollo' }, '', true);
  await pulsar('Vaciar módulo');
  await esperar({ etapa: '2_Desarrollo' }, '', true);
  await pulsar('Filtrar módulo');
  await pulsar('Quitar etapa');
  await esperar({ modulo: 'SWI' }, '', true);
  await pulsar('Buscar texto');
  await pulsar('Quitar módulo');
  await esperar({}, '#4812', true);
  await pulsar('Buscar espacios');
  await esperar({}, '   ', false);
  await pulsar('Filtrar módulo');
  await pulsar('Buscar texto');
  await pulsar('Limpiar todo');
  await esperar({}, '', false);
});

const fila = (page: Page) => page.locator('[data-fila="filtros"]');
const dialogo = (page: Page) => page.getByRole('dialog');
const boton = (page: Page, nombre: string) => page.getByRole('button', { name: nombre, exact: true });
const pestania = (page: Page, nombre: string) =>
  page.getByRole('navigation', { name: base.secciones }).getByRole('button', { name: nombre, exact: true });

test('la fila de etiquetas solo existe con filtros', async ({ page }) => {
  await abrir(page, '/banco-ui/marco');
  await expect(fila(page)).toHaveCount(0);
  await boton(page, 'Filtrar').click();
  await expect(fila(page)).toContainText('Etiquetas de prueba');
  await expect(fila(page)).toContainText('Referencia de prueba');
  await boton(page, 'Filtrar').click();
  await expect(fila(page)).toHaveCount(0);
});

test('cualquier área abre la auditoría con su código y sus relacionados', async ({ page }) => {
  await abrir(page, '/banco-ui/marco');
  await boton(page, 'Auditar').click();
  await expect(dialogo(page)).toContainText('Código EXP-1');
  await expect(dialogo(page)).toContainText('Relacionado EXP-2 (Ficticio)');
  await dialogo(page).getByRole('button', { name: base.cerrar }).click();
  await expect(dialogo(page)).toHaveCount(0);
  await expect(boton(page, 'Auditar')).toBeFocused();
});

test('solo hay un panel a la vez y el foco vuelve al que abrió el primero', async ({ page }) => {
  await abrir(page, '/banco-ui/marco');
  await boton(page, 'Ver alertas').click();
  await expect(dialogo(page)).toContainText('Panel de alertas de prueba');
  await boton(page, 'Auditar desde aquí').click();
  await expect(dialogo(page)).toHaveCount(1);
  await expect(dialogo(page)).toContainText('Código EXP-9');
  await boton(page, 'Ver reporte desde aquí').click();
  await expect(dialogo(page)).toHaveCount(1);
  await expect(dialogo(page)).toContainText('Reporte de prueba');
  await page.keyboard.press('Escape');
  await expect(dialogo(page)).toHaveCount(0);
  await expect(boton(page, 'Ver alertas')).toBeFocused();
});

test('cambiar de sección conserva los filtros y no vuelve a montar lo que envuelve al marco', async ({
  page,
}) => {
  await abrir(page, '/banco-ui/marco');
  await boton(page, 'Filtrar').click();
  const montaje = await page.locator('[data-montaje]').innerText();
  await pestania(page, base.equipo).click();
  await expect(page.getByText('Vista de prueba: equipo')).toBeVisible();
  await expect(fila(page)).toBeVisible();
  await pestania(page, base.resumen).click();
  await expect(page.locator('[data-montaje]')).toHaveText(montaje);
});

test('al terminar la sesión y recuperarla no quedan filtros, búsqueda ni panel', async ({ page }) => {
  const api = await abrir(page, '/banco-ui/marco');
  const vigente = api.rutas['GET /api/sesion'];
  await boton(page, 'Filtrar').click();
  await boton(page, 'Auditar').click();
  await expect(dialogo(page)).toBeVisible();

  api.rutas['GET /api/sesion'] = SIN_SESION;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('button', { name: acceso.boton })).toBeVisible();
  await expect(dialogo(page)).toHaveCount(0);

  api.rutas['GET /api/sesion'] = vigente;
  // Como al volver con «atrás»: la puerta vuelve a comprobar sin recargar la página.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(page.getByRole('button', { name: base.sesion })).toBeVisible();
  await expect(fila(page)).toHaveCount(0);
  await expect(dialogo(page)).toHaveCount(0);
  await expect(page.locator('[data-busqueda]')).toHaveText('');
});
