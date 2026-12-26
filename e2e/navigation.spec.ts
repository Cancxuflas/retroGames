import { expect, type Page, test } from '@playwright/test';

const lobby = (page: Page) => page.getByRole('navigation', { name: 'Juegos' });

const places = (page: Page) => page.getByRole('navigation', { name: 'Zonas' });

test('una dirección desconocida lleva al sitio más cercano que existe', async ({ page }) => {
  for (const url of ['/', '/#/no-existe', '/#/cine']) {
    await page.goto(url);
    await expect(places(page)).toBeVisible();
    await expect(page).toHaveURL(/\/(#\/)?$/);
  }
  await page.goto('/#/extra-life/no-existe');
  await expect(lobby(page)).toBeVisible();
  await expect(page).toHaveURL(/#\/extra-life$/);
  await expect(page).toHaveTitle(/^Extra Life · ./);
});

for (const motion of ['no-preference', 'reduce'] as const) {
  test(`del mapa a la sala y vuelta (${motion}) @movil`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto('/');
    await expect(page.locator('.veil.on')).toHaveCount(0);
    await places(page).getByRole('button', { name: 'Extra Life' }).click();
    await expect(lobby(page)).toBeVisible();
    await expect(page).toHaveURL(/#\/extra-life$/);
    await expect(page.locator('.veil.on')).toHaveCount(0);
    await page.getByRole('button', { name: 'Volver al mapa' }).click();
    await expect(places(page)).toBeVisible();
    await expect(page.locator('.veil.on')).toHaveCount(0);
    await page.goForward();
    await expect(lobby(page)).toBeVisible();
    await page.goBack();
    await expect(places(page)).toBeVisible();
  });
}

test('se entra a la sala haciendo clic en su edificio', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.locator('canvas').first().click({ position: { x: 800, y: 260 } });
  await expect(lobby(page)).toBeVisible();
});

test('el mapa se maneja con el teclado y avisa de lo que aún no abre', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  const cinema = places(page).getByRole('button', { name: 'Cine' });
  await cinema.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Cine: abrirá próximamente');
  await expect(places(page)).toBeVisible();
  await places(page).getByRole('button', { name: 'Extra Life' }).focus();
  await page.keyboard.press('Enter');
  await expect(lobby(page)).toBeVisible();
});

test('los enlaces con el nombre antiguo de la sala siguen funcionando', async ({ page }) => {
  await page.goto('/#/sala-neon');
  await expect(lobby(page)).toBeVisible();
  await expect(page).toHaveURL(/#\/extra-life$/);
  await page.goto('/#/habitacion');
  await page.goto('/#/sala-neon/serpent');
  await expect(page.getByRole('heading', { name: 'Culebrón', level: 2 })).toBeVisible();
  await expect(page).toHaveURL(/#\/extra-life\/serpent$/);
});

test('la dirección de un juego funciona al abrirla y al recargar', async ({ page }) => {
  await page.goto('/#/extra-life/serpent');
  const title = page.getByRole('heading', { name: 'Culebrón', level: 2 });
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();
  // Volver desde un enlace directo sube a la sala en vez de salir de la web.
  await page.getByRole('button', { name: 'Volver a la sala' }).click();
  await expect(lobby(page)).toBeVisible();
  await expect(page).toHaveURL(/#\/extra-life$/);
});

test('Atrás sale de la partida y guarda el récord; Adelante vuelve a entrar', async ({ page }) => {
  await page.goto('/#/extra-life');
  await lobby(page).getByRole('button', { name: 'Ruta Neón' }).click();
  await expect(page).toHaveURL(/#\/extra-life\/racer$/);
  await page.getByRole('button', { name: 'Jugar', exact: true }).click();
  await page.waitForTimeout(7000);
  await page.goBack();
  await expect(lobby(page).getByRole('button', { name: 'Ruta Neón' })).toContainText('Récord');
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Ruta Neón', level: 2 })).toBeVisible();
});

test('sin WebGL se puede jugar desde el menú', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : Reflect.apply(original, this, [type, ...rest]);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.getByText('no puede mostrar el mapa en 3D')).toBeVisible();
  await places(page).getByRole('button', { name: 'Extra Life' }).click();
  await expect(page.getByText('no puede mostrar la sala en 3D')).toBeVisible();
  await lobby(page).getByRole('button', { name: 'Pinball Nova' }).click();
  await expect(page.getByRole('button', { name: 'Jugar', exact: true })).toBeVisible();
});
