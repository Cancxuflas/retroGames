import { expect, type Page, test } from '@playwright/test';

const objects = (page: Page) => page.getByRole('navigation', { name: 'Objetos' });
const button = (page: Page, name: string) => objects(page).getByRole('button', { name });

async function openBedroom(page: Page) {
  await page.goto('/#/habitacion');
  await expect(objects(page)).toBeVisible();
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.waitForTimeout(500);
}

/** Luz media de la escena, de 0 a 255, sin contar la interfaz. */
async function brightness(page: Page) {
  await page.mouse.move(5, 300);
  await page.waitForTimeout(700);
  const { width, height } = page.viewportSize()!;
  const shot = await page.screenshot({
    clip: { x: width * 0.15, y: height * 0.25, width: width * 0.7, height: height * 0.45 },
  });
  return page.evaluate(async (data) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4) sum += pixels[i]! + pixels[i + 1]! + pixels[i + 2]!;
    return sum / (pixels.length / 4) / 3;
  }, shot.toString('base64'));
}

test('cada luz cambia de verdad la iluminación @movil', async ({ page }) => {
  await openBedroom(page);
  const lamp = button(page, 'Lámpara');
  const ceiling = button(page, 'Luz del techo');
  await expect(lamp).toHaveAttribute('aria-pressed', 'true');
  await expect(ceiling).toHaveAttribute('aria-pressed', 'false');
  const onlyLamp = await brightness(page);
  await ceiling.click();
  const both = await brightness(page);
  await lamp.click();
  await expect(ceiling).toHaveAttribute('aria-pressed', 'true');
  const onlyCeiling = await brightness(page);
  await ceiling.click();
  const dark = await brightness(page);
  expect(both).toBeGreaterThan(onlyCeiling + 1);
  expect(onlyCeiling).toBeGreaterThan(onlyLamp + 5);
  expect(onlyLamp).toBeGreaterThan(dark + 3);
  // A oscuras se sigue viendo la habitación.
  expect(dark).toBeGreaterThan(12);
});

test('los objetos se usan desde la escena', async ({ page }) => {
  await openBedroom(page);
  await page.locator('canvas').first().click({ position: { x: 663, y: 260 } });
  await expect(button(page, 'Lámpara')).toHaveAttribute('aria-pressed', 'false');
});

test('el teclado maneja las luces y el ordenador avisa de que aún no arranca', async ({ page }) => {
  await openBedroom(page);
  await button(page, 'Luz del techo').focus();
  await page.keyboard.press('Space');
  await expect(button(page, 'Luz del techo')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Ordenador').click();
  await expect(page.getByRole('status')).toContainText('todavía no arranca');
});

test('se llega desde el mapa y se vuelve', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Zonas' }).getByRole('button', { name: 'Mi habitación' }).click();
  await expect(objects(page)).toBeVisible();
  await expect(page).toHaveURL(/#\/habitacion$/);
  await page.getByRole('button', { name: 'Volver al mapa' }).click();
  await expect(page.getByRole('navigation', { name: 'Zonas' })).toBeVisible();
});
