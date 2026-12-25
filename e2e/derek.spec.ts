import { expect, type Page, test } from '@playwright/test';

const pet = (page: Page) => page.getByRole('button', { name: 'Acariciar a Derek' });

async function openBedroom(page: Page) {
  await page.goto('/#/habitacion');
  await expect(pet(page)).toBeVisible();
  await expect(page.locator('.veil.on')).toHaveCount(0);
}

test('Derek ronronea, y si se insiste maúlla y se marcha @movil', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openBedroom(page);
  const status = page.getByRole('status');
  await pet(page).click();
  await expect(status).toHaveText('Derek ronronea.');
  await expect(async () => {
    await pet(page).click();
    await expect(status).toHaveText('Derek maúlla y se marcha.', { timeout: 100 });
  }).toPass({ timeout: 10_000 });
});

test('con movimiento reducido protesta, pero no se mueve', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBedroom(page);
  await expect(async () => {
    await pet(page).click();
    await expect(page.getByRole('status')).toContainText('ya ha tenido bastante', { timeout: 100 });
  }).toPass({ timeout: 10_000 });
});

test('en la escena enseña su nombre y se deja acariciar', async ({ page }) => {
  await openBedroom(page);
  await page.mouse.move(653, 465);
  await expect(page.locator('.tag')).toContainText('Derek');
  await page.mouse.click(653, 465);
  await expect(page.getByRole('status')).toHaveText('Derek ronronea.');
});

test('se le acaricia con el teclado', async ({ page }) => {
  await openBedroom(page);
  await page.getByRole('button', { name: 'Ordenador' }).focus();
  await page.keyboard.press('Tab');
  await expect(pet(page)).toBeFocused();
  await expect(page.locator('.tag')).toContainText('Derek');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Derek ronronea.');
});

test('el volumen se guarda y se oculta al silenciar', async ({ page }) => {
  await openBedroom(page);
  const volume = page.getByRole('slider', { name: 'Volumen' });
  await volume.fill('0.3');
  await page.reload();
  await expect(volume).toHaveValue('0.3');
  await page.getByRole('button', { name: /Sonido/ }).click();
  await expect(volume).toHaveCount(0);
});
