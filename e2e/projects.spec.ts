import { expect, type Page, test } from '@playwright/test';

const API = 'https://api.github.com/**';
const win = (page: Page) => page.getByRole('dialog', { name: 'Proyectos' });
const status = (page: Page) => win(page).getByRole('status');
const refresh = (page: Page) => win(page).getByRole('button', { name: 'Actualizar' });

// Ninguna prueba sale a internet.
test.beforeEach(({ page }) => page.route(API, (route) => route.abort()));

test('del mapa a los proyectos en un clic, y Atrás vuelve @movil', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver mis proyectos' }).click();
  await expect(win(page).getByRole('heading', { name: /Devown/ })).toBeVisible();
  await expect(win(page).getByRole('list', { name: 'Lenguajes' })).toContainText('Java');
  await expect(win(page).getByRole('link', { name: 'Ver el código en GitHub' })).toHaveAttribute('href', 'https://github.com/Cancxuflas/devown');
  await expect(status(page)).toContainText(/Datos/);
  await page.goBack();
  await expect(page.getByRole('navigation', { name: 'Zonas' })).toBeVisible();
});

test('avisa si los datos son viejos y los actualiza desde el navegador', async ({ page }) => {
  const old = { version: 1, updatedAt: '2020-01-05T10:00:00Z', profile: { login: 'Cancxuflas', name: null, url: 'https://github.com/Cancxuflas' }, repos: [] };
  await page.route('**/data/github.json', (route) => route.fulfill({ json: old }));
  await page.goto('/#/habitacion/ordenador/proyectos');
  await expect(status(page)).toContainText('sin actualizar desde el 5 de enero de 2020');
  // El proyecto se sigue enseñando aunque GitHub no lo devuelva.
  await expect(win(page)).toContainText('no está a la vista en GitHub');

  await refresh(page).click();
  await expect(status(page)).toHaveText('No se ha podido conectar con GitHub.');
  await page.route(API, (route) => route.fulfill({ status: 403, json: {} }));
  await refresh(page).click();
  await expect(status(page)).toContainText('ha limitado las consultas');

  await page.route(API, (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = path.startsWith('/users') ? { login: 'Cancxuflas', html_url: 'https://github.com/Cancxuflas' }
      : path.endsWith('/languages') ? { Kotlin: 10 }
      : { name: 'devown', html_url: 'https://github.com/Cancxuflas/devown', created_at: '2026-01-01T00:00:00Z', pushed_at: '2026-01-02T00:00:00Z' };
    return route.fulfill({ json });
  });
  await refresh(page).click();
  await expect(win(page).getByRole('list', { name: 'Lenguajes' })).toContainText('Kotlin 100 %');
  await expect(status(page)).toContainText('Datos de GitHub del');
});

test('sin datos y sin GitHub, los proyectos se ven igual', async ({ page }) => {
  await page.route('**/data/github.json', (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto('/#/habitacion/ordenador/proyectos');
  await expect(status(page)).toHaveText('No se ha podido conectar con GitHub.');
  await expect(win(page).getByRole('heading', { name: /Devown/ })).toBeVisible();
  await expect(refresh(page)).toBeEnabled();
});
