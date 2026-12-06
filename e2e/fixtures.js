/**
 * @file Shared set-up of the journeys: a fresh player whose game starts muted, and a page that
 * fails the test on any error it logs.
 */

import { test as base, expect } from '@playwright/test';

/** The game's own sound switch, on before the first script runs (silent work, WebKit included). */
const MUTED_SETTINGS = JSON.stringify({ muted: true });

/** WebKit's text for a refused style, the same for its own `<select>` and for a real fault. */
const STYLE_REFUSED =
  "Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.";

/**
 * Watches what a page logs and returns the errors that point at the game. One noise of the engine
 * is set aside, matched by the violation itself, never by the console's text alone:
 *
 * WebKit (Playwright 1.64, 05/12/2026) refuses, under a `style-src` without 'unsafe-inline', a
 * style it gives the inner parts of every `<select>` (`style-src-attr`, target `SELECT`), on a bare
 * page too; Chromium refuses nothing. Its console line has the same text as a refusal of the game's
 * own style attribute, `<style>` block or `innerHTML`, so only as many of those lines as WebKit
 * reported refusals aimed at a `<select>` are left out (Ballmania's lesson of 03/11/2026). The
 * policy stays strict; `e2e/csp-guard.spec.js` proves the guard still catches a planted fault.
 * @param {import('@playwright/test').Page} page
 * @param {string} browserName
 * @returns {Promise<{ errors: () => string[] }>}
 */
export async function watchConsole(page, browserName) {
  const errors = [];
  let refusedLines = 0;
  let selectRefusals = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    if (browserName === 'webkit' && message.text() === STYLE_REFUSED) refusedLines += 1;
    else errors.push(message.text());
  });
  if (browserName === 'webkit') {
    await page.exposeFunction('__bastionSelectRefusal', () => {
      selectRefusals += 1;
    });
    await page.addInitScript(() => {
      document.addEventListener(
        'securitypolicyviolation',
        (event) => {
          const target = /** @type {Element | null} */ (event.target);
          if (event.effectiveDirective === 'style-src-attr' && target?.tagName === 'SELECT') {
            /** @type {any} */ (window).__bastionSelectRefusal();
          }
        },
        true,
      );
    });
  }
  return {
    errors: () => [...errors, ...Array(Math.max(0, refusedLines - selectRefusals)).fill(STYLE_REFUSED)],
  };
}

export const test = base.extend({
  page: async ({ page, browserName }, use) => {
    const watch = await watchConsole(page, browserName);
    await page.addInitScript((settings) => {
      try {
        localStorage.setItem('bastion-td:settings', settings);
      } catch {
        /* a blocked storage: the game starts with its defaults */
      }
    }, MUTED_SETTINGS);
    await use(page);
    expect(watch.errors(), 'errors logged by the page').toEqual([]);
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
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('the board is not on screen');
  const rotated = box.height > box.width;
  const tile = rotated ? box.width / grid.rows : box.width / grid.cols;
  // Turned clockwise: screen x = (rows - y) * tile, screen y = x * tile (Renderer#toScreen).
  return rotated
    ? { x: box.x + (grid.rows - (row + 0.5)) * tile, y: box.y + (col + 0.5) * tile }
    : { x: box.x + (col + 0.5) * tile, y: box.y + (row + 0.5) * tile };
}
