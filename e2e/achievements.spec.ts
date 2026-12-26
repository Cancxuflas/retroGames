import { expect, type Page, test } from '@playwright/test';

const news = (page: Page) => page.locator('.news');
async function open(page: Page, path: string) {
  await page.goto(`/#/${path}`);
  await expect(page.locator('.veil.on')).toHaveCount(0);
}

test('un logro se anuncia, aparece en su programa y se conserva @movil', async ({ page }) => {
  await open(page, 'habitacion');
  await page.getByRole('button', { name: 'Lámpara' }).click();
  await expect(news(page)).toContainText('A oscuras');
  await expect(news(page)).toBeEmpty({ timeout: 8000 });
  await page.goto('/#/habitacion/ordenador/logros');
  await page.reload();
  const list = page.getByRole('dialog', { name: 'Logros' });
  await expect(list.getByRole('listitem').filter({ hasText: 'A oscuras' })).toContainText('Conseguido');
  await expect(list.getByRole('listitem').filter({ hasText: 'Campeón' })).toContainText('Pendiente');
  // El secreto no se destripa.
  await expect(list).toContainText('Logro secreto');
  await expect(list).not.toContainText('Dedicatoria');
});

test('diez caricias hacen amigos', async ({ page }) => {
  await open(page, 'habitacion');
  for (let i = 0; i < 10; i++) await page.getByRole('button', { name: 'Acariciar a Derek' }).click();
  await expect(news(page)).toContainText('Amigo de Derek');
});

test('el logro secreto se consigue en las notas', async ({ page }) => {
  await open(page, 'habitacion/ordenador/notas');
  await page.getByRole('button', { name: 'Nueva' }).click();
  await page.getByLabel('Texto de la nota').fill('Comprar pienso para Derek');
  await expect(news(page)).toContainText('Dedicatoria');
});

test('terminar una partida da la primera moneda', async ({ page }) => {
  await open(page, 'extra-life/serpent');
  await page.getByRole('button', { name: 'Jugar', exact: true }).click();
  // Sin tocar nada, la serpiente acaba contra la pared.
  await expect(news(page)).toContainText('Primera moneda', { timeout: 25_000 });
});

test('el contacto tiene dirección propia y enlaces que funcionan @movil', async ({ page }) => {
  await open(page, 'habitacion/ordenador/contacto');
  const link = (name: RegExp) => page.getByRole('dialog', { name: 'Contacto' }).getByRole('link', { name });
  await expect(link(/GitHub/)).toHaveAttribute('href', /^https:\/\/github\.com\//);
  await expect(link(/LinkedIn/)).toHaveAttribute('href', /^https:\/\/www\.linkedin\.com\/in\//);
  await expect(link(/Correo/)).toHaveAttribute('href', /^mailto:.+@.+/);
});

test('el enlace compartido lleva imagen, título y descripción', async ({ page, request }) => {
  await page.goto('/');
  const meta = (name: string) => page.locator(`meta[property="og:${name}"]`).getAttribute('content');
  expect(await meta('title')).toBeTruthy();
  expect(await meta('description')).toBeTruthy();
  const image = new URL((await meta('image'))!);
  expect(image.protocol).toBe('https:');
  const file = await request.get(`/${image.pathname.split('/').at(-1)}`);
  expect(file.headers()['content-type']).toBe('image/jpeg');
  // WhatsApp no enseña imágenes pesadas.
  expect((await file.body()).length).toBeLessThan(300_000);
});
