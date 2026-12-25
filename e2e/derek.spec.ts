import { expect, type Page, test } from '@playwright/test';

const pet = (page: Page) => page.getByRole('button', { name: 'Acariciar a Derek' });

async function openBedroom(page: Page) {
  await page.goto('/#/habitacion');
  await expect(pet(page)).toBeVisible();
  await expect(page.locator('.veil.on')).toHaveCount(0);
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`Derek ronronea por mucho que se le acaricie (${reducedMotion}) @movil`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await openBedroom(page);
    for (let i = 0; i < 10; i++) {
      await pet(page).click();
      await expect(page.getByRole('status')).toHaveText('Derek ronronea.');
    }
  });
}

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
