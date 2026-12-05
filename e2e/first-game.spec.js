/**
 * @file A newcomer's first game: Play leads straight to level 1, and a defence of a few towers
 * wins it (computer: the build ring around the tile).
 */

import { test, expect, tileCentre } from './fixtures.js';

const GRID = { cols: 16, rows: 9 };
/** Level 1's road (layout "snake"): these tiles each watch two of its stretches. */
/** @type {Array<[number, number]>} */
const TOWER_TILES = [
  [5, 5],
  [9, 5],
  [3, 3],
];

test('Play opens level 1 at once, on the board', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Play/ }).click();
  await expect(page.getByRole('heading', { name: 'Bastion — Level 1' })).toBeAttached();
  await expect(page.locator('canvas').first()).toBeVisible();
});

test('a newcomer wins level 1 with three archer towers', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.endsWith('-phone'), 'phones build from the tray: journey of its own');
  test.setTimeout(240_000);
  await page.goto('/');
  await page.getByRole('button', { name: /^Play/ }).click();
  const board = page.locator('canvas').first();
  await expect(board).toBeVisible();

  // The ring itself has no size of its own: its buttons are what shows.
  const archers = page
    .getByRole('group', { name: 'Build a tower on this tile' })
    .getByRole('button', { name: /^Archers/ });
  for (const cell of TOWER_TILES) {
    const { x, y } = await tileCentre(board, GRID, cell);
    // The cloth banner between two screens covers the board for half a second: tap again until
    // the build ring opens around the tile.
    await expect(async () => {
      await page.mouse.click(x, y);
      await expect(archers).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await archers.click();
  }
  await page.locator('[data-tutorial="wave"]').click();
  const speed = page.locator('[data-tutorial="speed"]');
  await speed.click();
  await speed.click();

  await expect(page.getByRole('heading', { name: 'Victory!' })).toBeVisible({ timeout: 200_000 });
});
