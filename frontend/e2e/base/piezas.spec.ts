import { expect, type Page, test } from '@playwright/test';
import { textosDominio } from '../../src/textos/dominio';
import { textos } from '../../src/textos/catalogo';
import { simularApi } from './apoyo';

// Piezas comunes de la base, sobre el banco de pruebas: no dependen de las partes de los lotes (FR-021).
const { base } = textos;

async function abrirBanco(page: Page) {
  await simularApi(page);
  await page.goto('/banco-ui');
  await expect(page.locator('[data-muestra="formatos"]')).toBeVisible();
}

const muestra = (page: Page, nombre: string) => page.locator(`[data-muestra="${nombre}"]`);

test.describe('estados', () => {
  test.beforeEach(({ page }) => abrirBanco(page));

  test('la carga se anuncia', async ({ page }) => {
    await expect(muestra(page, 'cargando').getByRole('status')).toHaveText(base.cargando);
  });

  test('el vacío puede ofrecer una acción', async ({ page }) => {
    await expect(muestra(page, 'vacio').getByRole('heading', { name: 'Sin resultados' })).toBeVisible();
    await expect(muestra(page, 'vacio').getByRole('button')).toHaveCount(0);
    const conAccion = muestra(page, 'vacio-accion');
    await expect(conAccion).toContainText('Ningún expediente coincide.');
    await conAccion.getByRole('button', { name: 'Restablecer' }).click();
    await expect(conAccion).toContainText('Acción ejecutada');
  });

  for (const [codigo, texto] of Object.entries(textosDominio.errores)) {
    test(`el fallo «${codigo}» se explica en español y deja reintentar`, async ({ page }) => {
      const fallo = muestra(page, `fallo-${codigo}`);
      await expect(fallo.getByRole('alert')).toContainText(texto);
      expect(await fallo.innerText()).not.toContain(codigo);
      await fallo.getByRole('button', { name: base.reintentar }).click();
      await expect(page.locator('[data-reintentos]')).toHaveText('1');
    });
  }

  test('sin forma de reintentar no hay botón', async ({ page }) => {
    await expect(muestra(page, 'fallo-sin-reintento').getByRole('button')).toHaveCount(0);
  });
});

test('los datos se escriben de una sola forma y lo ausente, «sin dato»', async ({ page }) => {
  await abrirBanco(page);
  const esperado: Record<string, string> = {
    horas: '12,5 h',
    'horas-cero': '0 h',
    'horas-vacio': 'sin dato',
    porcentaje: '85,4%',
    'porcentaje-vacio': 'sin dato',
    // Una fecha sin hora no se corre de día por la zona horaria.
    fecha: '26 dic 2026',
    'fecha-vacio': 'sin dato',
    'fecha-hora': '26 dic 2026, 14:05',
    'fecha-hora-vacio': 'sin dato',
    hora: '14:05',
    'hora-vacio': 'sin dato',
  };
  for (const [nombre, texto] of Object.entries(esperado)) {
    await expect(page.locator(`[data-formato="${nombre}"]`)).toHaveText(texto);
  }
});
