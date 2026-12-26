import { expect, type Page, test } from '@playwright/test';

/** Cuenta las cargas completas de la página y hace desaparecer los archivos de las zonas mientras `isGone`. */
async function openWithMissingFiles(page: Page, isGone: (loads: number) => boolean) {
  let loads = 0;
  page.on('domcontentloaded', () => void loads++);
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.route(/\/assets\/(Interface|Scene)-/, (route) =>
    isGone(loads) ? route.fulfill({ status: 404, body: '' }) : route.continue(),
  );
  await page.evaluate(() => (location.hash = '#/extra-life'));
  return () => loads;
}

test('si se ha publicado una versión nueva, la página se recarga sola y sigue donde iba', async ({ page }) => {
  const loads = await openWithMissingFiles(page, (count) => count < 2);
  await expect(page.getByRole('heading', { name: 'Extra Life' })).toBeVisible();
  await expect(page).toHaveURL(/#\/extra-life$/);
  expect(loads()).toBe(2);
});

test('si el fallo sigue, no se recarga sin fin y queda un botón', async ({ page }) => {
  const loads = await openWithMissingFiles(page, () => true);
  await expect.poll(loads).toBe(2);
  await expect(page.getByRole('button', { name: 'Recargar' })).toBeVisible();
  await page.waitForTimeout(2500);
  expect(loads()).toBe(2);
});
