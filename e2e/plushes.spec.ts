import { expect, type Page, test } from '@playwright/test';

/** Derek de peluche, sentado en la cama; en la ventana de escritorio cae siempre en el mismo píxel. */
const ON_BED = { version: 1, plushes: [{ kind: 'derek', spot: { at: [-2.65, 0.75, -1.75], turn: [0, 0.218, 0, 0.976] } }] };
const BED = { x: 526, y: 262 };

const spots = (page: Page) =>
  page.evaluate(() =>
    (JSON.parse(localStorage.getItem('centro-peluches')!).plushes as { spot: { at: [number, number, number] } }[]).map(({ spot }) => spot.at),
  );
async function openRoom(page: Page) {
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('centro-peluches')) localStorage.setItem('centro-peluches', JSON.stringify(saved));
  }, ON_BED);
  await page.goto('/#/habitacion');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.waitForTimeout(500);
}

test('un peluche se arrastra de la cama al banco y allí sigue al volver', async ({ page }) => {
  await openRoom(page);
  await page.mouse.move(BED.x, BED.y);
  await expect(page.locator('.tag')).toContainText('Derek');
  await page.mouse.down();
  await page.mouse.move(650, 340, { steps: 8 });
  await page.mouse.move(758, 312, { steps: 8 });
  await page.waitForTimeout(700);
  await page.mouse.up();
  await expect.poll(async () => (await spots(page))[0]![0], { timeout: 10_000 }).toBeGreaterThan(-0.9);
  const [[x, y, z]] = (await spots(page)) as [[number, number, number]];
  expect(x).toBeLessThan(0.7);
  expect(z).toBeLessThan(-2);
  // Encima del banco, no en el suelo.
  expect(y).toBeGreaterThan(0.55);
  await page.reload();
  await expect(page.locator('.veil.on')).toHaveCount(0);
  expect((await spots(page))[0]).toEqual([x, y, z]);
});

test('con el teclado también se mueve', async ({ page }) => {
  await openRoom(page);
  const button = page.getByRole('button', { name: 'Mover un peluche' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').first()).toContainText('Tienes a Derek');
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowDown');
  await page.keyboard.press('Space');
  await expect.poll(async () => (await spots(page))[0]![2], { timeout: 12_000 }).toBeGreaterThan(-1);
  // Espacio lo ha soltado, no ha vuelto a pulsar el botón.
  await expect(button).toBeFocused();
});

test('sin peluches no hay botón', async ({ page }) => {
  await page.goto('/#/habitacion');
  await expect(page.getByRole('button', { name: 'Acariciar a Derek' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mover un peluche' })).toHaveCount(0);
});

test('el dedo también los arrastra @movil', async ({ page }, info) => {
  test.skip(info.project.name !== 'movil', 'Solo con pantalla táctil');
  await openRoom(page);
  const before = (await spots(page))[0]!;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: { x: number; y: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', { x: 146, y: 305 });
  for (let i = 1; i <= 8; i++) await touch('touchMove', { x: 146 - i * 4, y: 305 + i * 10 });
  await page.waitForTimeout(700);
  await touch('touchEnd');
  await expect.poll(async () => Math.hypot(...(await spots(page))[0]!.map((value, i) => value - before[i]!)), { timeout: 12_000 }).toBeGreaterThan(0.3);
});
