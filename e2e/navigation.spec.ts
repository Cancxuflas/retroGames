import { expect, type Page, test } from '@playwright/test';

const lobby = (page: Page) => page.getByRole('navigation', { name: 'Juegos' });

test('la dirección vacía o desconocida lleva a la sala', async ({ page }) => {
  for (const url of ['/', '/#/no-existe', '/#/sala-neon/no-existe']) {
    await page.goto(url);
    await expect(lobby(page)).toBeVisible();
    await expect(page).toHaveURL(/#\/sala-neon$/);
  }
  await expect(page).toHaveTitle(/^Sala Neón · ./);
});

test('la dirección de un juego funciona al abrirla y al recargar', async ({ page }) => {
  await page.goto('/#/sala-neon/serpent');
  const title = page.getByRole('heading', { name: 'Culebrón', level: 2 });
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();
  // Volver desde un enlace directo sube a la sala en vez de salir de la web.
  await page.getByRole('button', { name: 'Volver a la sala' }).click();
  await expect(lobby(page)).toBeVisible();
  await expect(page).toHaveURL(/#\/sala-neon$/);
});

test('Atrás sale de la partida y guarda el récord; Adelante vuelve a entrar', async ({ page }) => {
  await page.goto('/#/sala-neon');
  await lobby(page).getByRole('button', { name: 'Ruta Neón' }).click();
  await expect(page).toHaveURL(/#\/sala-neon\/racer$/);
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
  await expect(page.getByText('no puede mostrar la sala en 3D')).toBeVisible();
  await lobby(page).getByRole('button', { name: 'Pinball Nova' }).click();
  await expect(page.getByRole('button', { name: 'Jugar', exact: true })).toBeVisible();
});
