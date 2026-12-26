import { expect, type Page, test } from '@playwright/test';

const GAMES = [
  'Pinball Nova',
  'La Zarpa',
  'Duelo Neón',
  'Ruta Neón',
  'Tragapilas',
  'Culebrón',
  'Rompemuros',
  'Enjambre',
];

const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const list: string[] = [];
  errors.set(page, list);
  page.on('pageerror', (error) => list.push(error.message));
  page.on('console', (message) => message.type() === 'error' && list.push(message.text()));
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));

async function openRoom(page: Page) {
  await page.goto('/#/extra-life');
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(page.getByText('Encendiendo las máquinas')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Extra Life' })).toBeVisible();
}
const machine = (page: Page, title: string) =>
  page.getByRole('navigation', { name: 'Juegos' }).getByRole('button', { name: title });
const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('extra-life') ?? '{}'));

for (const title of GAMES) {
  test(`${title}: se entra, se juega, se pausa y se vuelve @movil`, async ({ page }, info) => {
    await openRoom(page);
    await machine(page, title).click();
    const start = page.getByRole('button', { name: 'Jugar', exact: true });
    await expect(start).toBeVisible();
    // El cartel cabe entero, también en la pantalla de un móvil.
    expect(await page.locator('.overlay').evaluate((box) => box.scrollHeight - box.clientHeight)).toBe(0);
    await start.click();
    await expect(page.locator('.overlay')).toBeHidden();
    const screen = page.getByLabel(`Partida de ${title}`);
    // En Rompemuros nada se mueve hasta que el jugador lo hace.
    await page.keyboard.down('ArrowRight');
    // El marcador del pinball puede repetir el mismo rótulo un instante: se mira hasta que cambie.
    const before = await screen.screenshot();
    await expect.poll(async () => (await screen.screenshot()).equals(before)).toBe(false);
    await page.keyboard.up('ArrowRight');
    if (info.project.name === 'movil') {
      await expect(page.locator('.touch button').first()).toBeVisible();
    }
    await page.keyboard.press('p');
    await expect(page.getByRole('heading', { name: 'En pausa' })).toBeVisible();
    await page.getByRole('button', { name: 'Seguir' }).click();
    await expect(page.locator('.overlay')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(machine(page, title)).toBeVisible();
  });
}

test('se entra a una máquina haciendo clic en la sala 3D', async ({ page }) => {
  await openRoom(page);
  await page.waitForTimeout(500);
  // Primera máquina de la izquierda.
  await page.locator('canvas').first().click({ position: { x: 230, y: 360 } });
  await expect(page.getByRole('heading', { name: 'Duelo Neón' }).first()).toBeVisible();
});

test('conserva los récords y el silencio guardados', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('extra-life')) {
      localStorage.setItem('sala-neon', JSON.stringify({ best: { duel: 1234, swarm: 777 }, muted: true }));
    }
  });
  await openRoom(page);
  await expect(machine(page, 'Duelo Neón')).toContainText('1234');
  await expect(machine(page, 'Enjambre')).toContainText('777');
  await expect(page.getByRole('button', { name: 'Sonido: no' })).toBeVisible();
  await page.getByRole('button', { name: 'Sonido: no' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sonido: sí' })).toBeVisible();
  expect((await saved(page)).best).toEqual({ duel: 1234, swarm: 777 });
});

test('salir a mitad de partida guarda el récord', async ({ page }) => {
  await openRoom(page);
  await machine(page, 'Ruta Neón').click();
  await page.getByRole('button', { name: 'Jugar', exact: true }).click();
  // El coche acelera solo y suma puntos por distancia.
  await page.waitForTimeout(7000);
  await page.keyboard.press('Escape');
  await expect(machine(page, 'Ruta Neón')).toContainText('Récord');
  expect((await saved(page)).best.racer).toBeGreaterThan(0);
});
