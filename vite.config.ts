import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';
import { SITE } from './src/config/site.ts';

/** El título y los metadatos salen del mismo archivo que usa la interfaz. */
const siteMetadata = {
  name: 'site-metadata',
  transformIndexHtml: (html: string) =>
    html.replaceAll('%SITE_NAME%', SITE.name).replaceAll('%SITE_DESCRIPTION%', SITE.description).replaceAll('%SITE_URL%', SITE.url),
};

// `vite build --mode single` genera un único HTML autocontenido para compartir la demo.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), siteMetadata, ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 1500,
  },
  // Algunas pruebas simulan partidas enteras: un equipo lento necesita más de los 5 s habituales.
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
}));
