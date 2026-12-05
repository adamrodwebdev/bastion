/**
 * @file The console guard of the journeys (e2e/fixtures.js) sets aside WebKit's own refusals for a
 * `<select>`, and only those: a style the game itself would add under its strict policy still
 * fails a test, on every engine.
 */

import { test as base, expect } from '@playwright/test';
import { watchConsole } from './fixtures.js';

const test = base;

test('the selects of the game raise no error once the engine noise is set aside', async ({ page, browserName }) => {
  const watch = await watchConsole(page, browserName);
  await page.goto('/');
  await expect(page.getByRole('combobox', { name: 'Language' })).toBeVisible();
  // Leave the engine time to report what it refused.
  await page.waitForTimeout(300);
  expect(watch.errors()).toEqual([]);
});

test('a style planted in the page is still reported (the guard bites)', async ({ page, browserName }) => {
  const watch = await watchConsole(page, browserName);
  await page.goto('/');
  await expect(page.getByRole('combobox', { name: 'Language' })).toBeVisible();
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<p style="color: red">planted</p><style>p { color: red }</style>');
  });
  await expect.poll(() => watch.errors().length, { message: 'the planted style is reported' }).toBeGreaterThan(0);
});
