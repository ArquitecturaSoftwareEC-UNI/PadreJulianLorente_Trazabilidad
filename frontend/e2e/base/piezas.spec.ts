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

// Historia 2: panel lateral, ventana y aviso breve.
const PANELES = [
  { nombre: 'panel de auditoría', abrir: 'Abrir panel de auditoría', anchos: [650, 580] },
  { nombre: 'panel de alertas', abrir: 'Abrir panel de alertas', anchos: [560, 500] },
  { nombre: 'ventana', abrir: 'Abrir ventana', anchos: null },
];
const dialogo = (page: Page) => page.getByRole('dialog');
const avisoBreve = (page: Page) => page.locator('[data-aviso-breve]:visible');

for (const { nombre, abrir, anchos } of PANELES) {
  test.describe(nombre, () => {
    test.beforeEach(async ({ page }) => {
      await abrirBanco(page);
      await page.getByRole('button', { name: abrir }).click();
      await expect(dialogo(page)).toBeVisible();
    });

    const cerrado = async (page: Page) => {
      await expect(dialogo(page)).toHaveCount(0);
      await expect(page.getByRole('button', { name: abrir })).toBeFocused();
    };

    test('tiene nombre y cabe en la pantalla', async ({ page }) => {
      await expect(dialogo(page)).toHaveAccessibleName(`Muestra de ${nombre}`);
      const { width: pantalla, height: alto } = page.viewportSize()!;
      const caja = (await dialogo(page).boundingBox())!;
      expect(caja.x).toBeGreaterThanOrEqual(0);
      expect(caja.x + caja.width).toBeLessThanOrEqual(pantalla);
      if (!anchos) {
        expect(caja.width).toBeLessThanOrEqual(768);
        return;
      }
      const esperado = pantalla >= 1024 ? anchos[0] : pantalla >= 640 ? anchos[1] : pantalla;
      expect(caja.width).toBe(esperado);
      expect(caja.x + caja.width).toBe(pantalla);
      expect(caja.height).toBe(alto);
    });

    test('se cierra con Esc y el foco vuelve al origen', async ({ page }) => {
      await page.keyboard.press('Escape');
      await cerrado(page);
    });

    test('se cierra con el botón', async ({ page }) => {
      await dialogo(page).getByRole('button', { name: base.cerrar }).click();
      await cerrado(page);
    });

    test('se cierra al pulsar el fondo, no al pulsar dentro', async ({ page }) => {
      await dialogo(page).getByText('Contenido de muestra').click();
      await expect(dialogo(page)).toBeVisible();
      const caja = (await dialogo(page).boundingBox())!;
      // En móvil el panel ocupa toda la pantalla: no hay fondo que pulsar.
      if (caja.x <= 1) return;
      await page.mouse.click(2, 2);
      await cerrado(page);
    });

    test('el foco no sale con el teclado', async ({ page }) => {
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press(i % 2 ? 'Tab' : 'Shift+Tab');
        const fuera = await page.evaluate(() => {
          const activo = document.activeElement;
          return activo !== null && activo !== document.body && !activo.closest('dialog');
        });
        expect(fuera).toBe(false);
      }
    });

    test('el aviso se ve con él abierto', async ({ page }) => {
      await dialogo(page).getByRole('button', { name: 'Avisar desde aquí' }).click();
      await expect(avisoBreve(page)).toHaveText('Aviso desde un panel');
      await expect(avisoBreve(page)).toBeInViewport();
    });
  });
}

test('el aviso breve es uno solo, se reemplaza y desaparece a los 4,2 s', async ({ page }) => {
  await page.clock.install();
  await abrirBanco(page);
  await page.getByRole('button', { name: 'Mostrar aviso' }).click();
  await expect(avisoBreve(page)).toHaveText('Primer aviso');
  await page.clock.runFor(3000);
  await page.getByRole('button', { name: 'Mostrar otro aviso' }).click();
  await expect(avisoBreve(page)).toHaveCount(1);
  await expect(avisoBreve(page)).toHaveText('Segundo aviso');
  await page.clock.runFor(4100);
  await expect(avisoBreve(page)).toHaveText('Segundo aviso');
  await page.clock.runFor(200);
  await expect(avisoBreve(page)).toHaveCount(0);
});

test('el panel y la ventana admiten antetítulo y subtítulo, y se nombran por su título', async ({ page }) => {
  await abrirBanco(page);
  await page.getByRole('button', { name: 'Abrir panel de auditoría' }).click();
  const panel = page.getByRole('dialog');
  await expect(panel).toHaveAccessibleName('Muestra de panel de auditoría');
  await expect(panel.getByText('Antetítulo de muestra')).toBeVisible();
  await expect(panel.getByText('Subtítulo de muestra')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Abrir ventana' }).click();
  await expect(page.getByRole('dialog').getByText('Subtítulo de muestra')).toBeVisible();
});

test('el desplegable se alinea al lado que se pida y no se sale de la pantalla', async ({ page }) => {
  await abrirBanco(page);
  const { width } = page.viewportSize()!;
  for (const lado of ['izquierda', 'derecha'] as const) {
    const boton = page.getByRole('button', { name: `Muestra ${lado}` });
    await boton.click();
    const origen = (await boton.boundingBox())!;
    const caja = (await page.getByRole('group', { name: `Muestra ${lado}` }).boundingBox())!;
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(width);
    if (width >= 640) {
      const borde = (c: typeof caja) => (lado === 'izquierda' ? c.x : c.x + c.width);
      expect(Math.abs(borde(caja) - borde(origen))).toBeLessThanOrEqual(1);
    }
    await page.keyboard.press('Escape');
  }
});
