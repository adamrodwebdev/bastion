/**
 * @file End-to-end journeys (Playwright) on the production build, served by `vite preview`.
 *
 * Two form factors on two engines: a phone (390 × 844, touch) and a computer (1280 × 800, mouse),
 * on Chromium and WebKit. `E2E_PORT` moves the server's port when another project uses it.
 */

import { defineConfig, devices } from '@playwright/test';
import { readNumberEnv } from './e2e/env.js';

const PORT = readNumberEnv('E2E_PORT', 4247);
const BASE = `http://127.0.0.1:${PORT}`;

const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true };
const COMPUTER = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
/** Chromium plays muted: no sound ever reaches the machine's speakers. */
const SILENT = { launchOptions: { args: ['--mute-audio'] } };

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 2,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: { baseURL: BASE, locale: 'en-US', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium-phone', use: { ...devices['Desktop Chrome'], ...PHONE, ...SILENT } },
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], ...COMPUTER, ...SILENT } },
    { name: 'webkit-phone', use: { ...devices['Desktop Safari'], ...PHONE } },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'], ...COMPUTER } },
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
