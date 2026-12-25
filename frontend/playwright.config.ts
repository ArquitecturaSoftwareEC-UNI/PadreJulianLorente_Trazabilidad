import { defineConfig } from '@playwright/test';

const anfitrion = process.env.HOST_SERVICIOS ?? 'localhost';
const puerto = process.env.PUERTO_WEB ?? '3001';

// Los 3 tamaños oficiales (RNF-012).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: `http://${anfitrion}:${puerto}`,
    locale: 'es-EC',
  },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1920, height: 1080 } } },
    { name: 'tableta', use: { viewport: { width: 768, height: 1024 } } },
    { name: 'movil', use: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true } },
  ],
});
