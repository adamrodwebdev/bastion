/**
 * @file Shared set-up of the journeys: a fresh player whose game starts muted, and a page that
 * fails the test on any error it logs.
 */

import { test as base, expect } from '@playwright/test';

/** The game's own sound switch, on before the first script runs (silent work, WebKit included). */
const MUTED_SETTINGS = JSON.stringify({ muted: true });

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.addInitScript((settings) => {
      try {
        localStorage.setItem('bastion-td:settings', settings);
      } catch {
        /* a blocked storage: the game starts with its defaults */
      }
    }, MUTED_SETTINGS);
    await use(page);
    expect(errors, 'errors logged by the page').toEqual([]);
  },
});

export { expect };

/**
 * Centre of a board tile on screen, whatever the board's orientation (phones turn it by 90°).
 * @param {import('@playwright/test').Locator} canvas
 * @param {{cols:number, rows:number}} grid
 * @param {[number, number]} cell column and row
 */
export async function tileCentre(canvas, grid, [col, row]) {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('the board is not on screen');
  const rotated = box.height > box.width;
  const tile = rotated ? box.width / grid.rows : box.width / grid.cols;
  // Turned clockwise: screen x = (rows - y) * tile, screen y = x * tile (Renderer#toScreen).
  return rotated
    ? { x: box.x + (grid.rows - (row + 0.5)) * tile, y: box.y + (col + 0.5) * tile }
    : { x: box.x + (col + 0.5) * tile, y: box.y + (row + 0.5) * tile };
}
