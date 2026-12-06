/**
 * @file No horizontal scroll from 320 to 2560 px, on the home screen and on the board, and a
 * page that reflows at 320 × 256 (400 % zoom, WCAG 1.4.10). The elements that stick out are named.
 */

import { test, expect } from './fixtures.js';

const WIDTHS = [320, 360, 375, 390, 414, 480, 568, 640, 768, 844, 915, 1024, 1280, 1366, 1536, 1920, 2560];

/** Elements wider than the page or past its right edge, as "tag.class" labels. */
async function overflowing(page) {
  return page.evaluate(() => {
    const limit = document.documentElement.clientWidth;
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      const box = el.getBoundingClientRect();
      if (box.width > 0 && box.right > limit + 1)
        out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`);
    }
    return { scroll: document.documentElement.scrollWidth - limit, out: out.slice(0, 8) };
  });
}

test.describe('no horizontal scroll', () => {
  // One sweep per engine: the computer project sets its own sizes, the phone project adds nothing.
  test.beforeEach(({ browserName }, testInfo) => {
    test.skip(testInfo.project.name !== `${browserName}-desktop`, 'one sweep per engine');
  });

  for (const screen of ['home', 'board']) {
    test(`on the ${screen}, from 320 to 2560 px`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/');
      if (screen === 'board') {
        await page.getByRole('button', { name: /^Play/ }).click();
        await expect(page.getByRole('application', { name: /^Game board/ })).toBeVisible();
      }
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await expect
          .poll(async () => (await overflowing(page)).scroll, { message: `${width} px` })
          .toBeLessThanOrEqual(0)
          .catch(async () => {
            throw new Error(`${width} px, sticking out: ${(await overflowing(page)).out.join(', ')}`);
          });
      }
    });
  }

  test('the home screen reflows at 320 × 256', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.goto('/');
    // The title stamps in (it grows for a moment): measure the page once it has settled.
    // (The sky and the banners loop for ever: only the animations that end are awaited.)
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity),
    );
    const result = await overflowing(page);
    expect(result.scroll, `sticking out: ${result.out.join(', ')}`).toBeLessThanOrEqual(0);
    await expect(page.getByRole('button', { name: /^Play/ })).toBeVisible();
  });
});
