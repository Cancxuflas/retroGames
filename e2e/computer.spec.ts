import { expect, type Page, test } from '@playwright/test';

const desktop = (page: Page) => page.getByRole('main', { name: 'Escritorio' });
const program = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Programas' }).getByRole('button', { name });
const win = (page: Page, name: string) => page.getByRole('dialog', { name });
const box = async (page: Page, name: string) => (await win(page, name).boundingBox())!;

async function openComputer(page: Page, path = '') {
  await page.goto(`/#/habitacion/ordenador${path}`);
  await expect(desktop(page)).toBeVisible();
}

test('se llega desde la habitación y el botón Atrás devuelve a ella @movil', async ({ page }) => {
  await page.goto('/#/habitacion');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  const computer = page.getByRole('button', { name: 'Ordenador' });
  await computer.click();
  await expect(desktop(page)).toBeVisible();
  await expect(page).toHaveURL(/#\/habitacion\/ordenador$/);
  await page.goBack();
  await expect(desktop(page)).toHaveCount(0);
  await expect(computer).toBeFocused();
  await computer.click();
  await page.getByRole('button', { name: 'Levantarse' }).click();
  await expect(page).toHaveURL(/#\/habitacion$/);
});

test('las ventanas se mueven, estiran, maximizan, minimizan y cierran', async ({ page }) => {
  await openComputer(page);
  await program(page, 'Notas').click();
  await expect(win(page, 'Notas')).toBeVisible();
  const start = await box(page, 'Notas');

  await page.mouse.move(start.x + 200, start.y + 20);
  await page.mouse.down();
  await page.mouse.move(start.x + 260, start.y + 50, { steps: 4 });
  await page.mouse.up();
  const moved = await box(page, 'Notas');
  expect([moved.x - start.x, moved.y - start.y].map(Math.round)).toEqual([60, 30]);

  await page.mouse.move(moved.x + moved.width + 1, moved.y + moved.height + 1);
  await page.mouse.down();
  await page.mouse.move(moved.x + moved.width - 79, moved.y + moved.height - 39, { steps: 4 });
  await page.mouse.up();
  const resized = await box(page, 'Notas');
  expect([moved.width - resized.width, moved.height - resized.height].map(Math.round)).toEqual([80, 40]);

  await page.getByRole('button', { name: 'Maximizar Notas' }).click();
  expect((await box(page, 'Notas')).width).toBeGreaterThan(900);
  await page.getByRole('button', { name: 'Restaurar Notas' }).click();
  expect(await box(page, 'Notas')).toEqual(resized);

  await page.getByRole('button', { name: 'Minimizar Notas' }).click();
  await expect(win(page, 'Notas')).toBeHidden();
  await page.getByRole('group', { name: 'Ventanas abiertas' }).getByRole('button', { name: 'Notas' }).click();
  await expect(win(page, 'Notas')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar Notas' }).click();
  await expect(win(page, 'Notas')).toHaveCount(0);
});

test('todo se puede hacer con el teclado', async ({ page }) => {
  await openComputer(page);
  await program(page, 'Récords').focus();
  await page.keyboard.press('Enter');
  await expect(win(page, 'Récords')).toBeFocused();
  const start = await box(page, 'Récords');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  expect((await box(page, 'Récords')).x - start.x).toBeCloseTo(16, 0);
  await page.keyboard.press('Shift+ArrowDown');
  expect((await box(page, 'Récords')).height - start.height).toBeCloseTo(16, 0);
  await page.keyboard.press('Enter');
  expect((await box(page, 'Récords')).width).toBeGreaterThan(900);
});

test('las notas se conservan al recargar', async ({ page }) => {
  await openComputer(page, '/notas');
  // La dirección abre el programa y vuelve a la del escritorio.
  await expect(page).toHaveURL(/#\/habitacion\/ordenador$/);
  await page.getByRole('button', { name: 'Nueva' }).click();
  await page.getByLabel('Texto de la nota').fill('Comprar latas');
  await page.reload();
  await program(page, 'Notas').click();
  await expect(page.getByLabel('Texto de la nota')).toHaveValue('Comprar latas');
});

test('desde los récords se entra a jugar', async ({ page }) => {
  await openComputer(page, '/records');
  await page.getByRole('button', { name: 'Jugar a Culebrón' }).click();
  await expect(page).toHaveURL(/#\/extra-life\/serpent$/);
  await expect(page.locator('.veil.on')).toHaveCount(0);
});

test('la dirección de un juego abre el telón', async ({ page }) => {
  await page.goto('/#/extra-life/serpent');
  await expect(page.getByRole('button', { name: 'Jugar', exact: true })).toBeVisible();
  await expect(page.locator('.veil.on')).toHaveCount(0);
});

test('en una pantalla pequeña cada ventana lo ocupa todo @movil', async ({ page }, info) => {
  await openComputer(page, '/ajustes');
  await expect(win(page, 'Ajustes')).toBeVisible();
  await win(page, 'Ajustes').getByText('Atardecer').click();
  await expect(page.getByRole('radio', { name: 'Atardecer' })).toBeChecked();
  if (info.project.name !== 'movil') return;
  expect((await box(page, 'Ajustes')).width).toBe(page.viewportSize()!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('sin 3D, el ordenador funciona igual', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply: (target, canvas, args) => (String(args[0]).startsWith('webgl') ? null : Reflect.apply(target, canvas, args)),
    });
  });
  await openComputer(page);
  await program(page, 'Acerca de').click();
  await expect(win(page, 'Acerca de')).toContainText('Three.js');
});
