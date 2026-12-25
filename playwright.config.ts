import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4173);
/** Carpeta compilada que se prueba; permite comparar con una versión anterior. */
const DIR = process.env.E2E_DIR ?? 'dist';

export default defineConfig({
  testDir: 'e2e',
  outputDir: process.env.E2E_OUTPUT ?? 'test-results',
  fullyParallel: true,
  // Cada página dibuja una escena 3D: más procesos se quitan la GPU entre ellos.
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'movil', use: { ...devices['Pixel 7'], channel: 'chrome' }, grep: /@movil/ },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort --outDir "${DIR}"`,
    port: PORT,
    reuseExistingServer: false,
  },
});
