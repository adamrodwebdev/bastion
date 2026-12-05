/**
 * @file Playgama's required steps that the game's own code decides: Bridge alone sets how often
 * interstitials come, the loading progress reaches the portal's bar, and the language comes only
 * from the portal (rule 3.4.2), English when it gives none the game has.
 */

import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { PlaygamaAdService } from '../src/services/ads/PlaygamaAdService.js';
import { MemoryBackend } from './helpers.mjs';

/**
 * A Bridge stand-in: every interstitial asked for opens, then closes; what the game sends is
 * recorded.
 * @param {{ language?: unknown, progress?: boolean }} [opts]
 */
function fakeBridge({ language = 'en', progress = true } = {}) {
  const listeners = new Map();
  const on = (event, fn) => listeners.set(event, [...(listeners.get(event) ?? []), fn]);
  const off = (event, fn) =>
    listeners.set(
      event,
      (listeners.get(event) ?? []).filter((f) => f !== fn),
    );
  const fire = (event, value) => (listeners.get(event) ?? []).forEach((fn) => fn(value));
  const bridge = {
    shown: 0,
    messages: [],
    progress: [],
    EVENT_NAME: {
      PAUSE_STATE_CHANGED: 'pause_state_changed',
      AUDIO_STATE_CHANGED: 'audio_state_changed',
      INTERSTITIAL_STATE_CHANGED: 'interstitial_state_changed',
      REWARDED_STATE_CHANGED: 'rewarded_state_changed',
    },
    initialize: () => Promise.resolve(),
    platform: {
      language,
      isAudioEnabled: true,
      isPaused: false,
      on,
      sendMessage: (message) => bridge.messages.push(message),
    },
    advertisement: {
      isInterstitialSupported: true,
      isRewardedSupported: true,
      interstitialState: 'closed',
      rewardedState: 'closed',
      on,
      off,
      checkAdBlock: () => Promise.resolve(false),
      showInterstitial() {
        bridge.shown += 1;
        setTimeout(() => fire('interstitial_state_changed', 'opened'), 0);
        setTimeout(() => fire('interstitial_state_changed', 'closed'), 1);
      },
    },
    storage: { get: (keys) => Promise.resolve(keys.map(() => null)), set: () => Promise.resolve() },
  };
  if (progress) bridge.setGameLoadingProgress = (percent) => bridge.progress.push(percent);
  return bridge;
}

/** The Playgama service over a fake Bridge, initialized as the game starts it. */
async function started(bridge) {
  const service = new PlaygamaAdService({ bridge });
  await service.init();
  return service;
}

describe('Playgama: Bridge alone decides how often interstitials come', () => {
  test('no interstitial in the first two levels of the session', async () => {
    const bridge = fakeBridge();
    const ads = await started(bridge);
    assert.equal(await ads.interstitial(), false);
    assert.equal(bridge.shown, 0);
  });

  test('from then on, every level transition asks Bridge, with no cooldown of the game', async () => {
    const bridge = fakeBridge();
    const ads = await started(bridge);
    await ads.interstitial();
    assert.equal(await ads.interstitial(), true);
    assert.equal(await ads.interstitial(), true, 'the next transition, seconds later, still asks Bridge');
    assert.equal(bridge.shown, 2);
  });
});

describe('Playgama: the loading progress reaches the portal', () => {
  test('steps are passed as whole percentages, and game_ready comes after 100', async () => {
    const bridge = fakeBridge();
    const ads = await started(bridge);
    ads.loadingProgress(40);
    ads.loadingProgress(69.6);
    ads.loadingFinished();
    assert.deepEqual(bridge.progress, [40, 70, 100]);
    assert.deepEqual(bridge.messages, ['game_ready']);
  });

  for (const [label, value] of [
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['a numeric text', '50'],
    ['null', null],
  ]) {
    test(`${label} is not passed on`, async () => {
      const bridge = fakeBridge();
      const ads = await started(bridge);
      ads.loadingProgress(value);
      assert.deepEqual(bridge.progress, []);
    });
  }

  test('values outside 0–100 are held to the range', async () => {
    const bridge = fakeBridge();
    const ads = await started(bridge);
    ads.loadingProgress(-5);
    ads.loadingProgress(250);
    assert.deepEqual(bridge.progress, [0, 100]);
  });

  test('a Bridge without the method still sends game_ready', async () => {
    const bridge = fakeBridge({ progress: false });
    const ads = await started(bridge);
    ads.loadingFinished();
    assert.deepEqual(bridge.messages, ['game_ready']);
  });
});

describe('Playgama: the language comes from the portal only (rule 3.4.2)', () => {
  let services;
  let SaveManager;
  let StorageService;

  before(async () => {
    globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
    ({ services } = await import('../src/services/index.js'));
    ({ SaveManager } = await import('../src/services/SaveManager.js'));
    ({ StorageService } = await import('../src/services/StorageService.js'));
  });

  /** Starts the container over a portal giving this language, in a French browser with French saved. */
  async function startedWithPortalLanguage(language) {
    const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', {
      value: { language: 'fr-FR', languages: ['fr-FR', 'fr'] },
      configurable: true,
    });
    try {
      const backend = new MemoryBackend({ 'bastion-td:settings': JSON.stringify({ locale: 'fr' }) });
      services.storage = new StorageService('bastion-td', backend);
      services.saves = new SaveManager(services.storage);
      services.ads = await started(fakeBridge({ language }));
      await services.bootstrap();
      return services.i18n.locale;
    } finally {
      if (browser) Object.defineProperty(globalThis, 'navigator', browser);
      else delete globalThis.navigator;
    }
  }

  test('a language the game has is used', async () => {
    assert.equal(await startedWithPortalLanguage('id'), 'id');
  });

  test('a language the game lacks gives English, not the browser or the saved choice', async () => {
    assert.equal(await startedWithPortalLanguage('de'), 'en');
  });

  for (const [label, value] of [
    ['no language', null],
    ['an empty text', ''],
    ['a number', 7],
    ['a prototype key', '__proto__'],
  ]) {
    test(`${label} from the portal gives English (regression: it fell back to the browser)`, async () => {
      assert.equal(await startedWithPortalLanguage(value), 'en');
    });
  }
});

describe('Playgama: the level messages follow the level', () => {
  test('a level played then lost sends level_started, then level_failed', async () => {
    const bridge = fakeBridge();
    const ads = await started(bridge);
    ads.gameplayStart();
    ads.levelEnded(false);
    assert.deepEqual(bridge.messages, ['level_started', 'level_failed']);
  });

  test('a second chance after a defeat resumes the level (regression: it sent level_started)', async () => {
    const bridge = fakeBridge();
    const ads = await started(bridge);
    ads.gameplayStart();
    ads.levelEnded(false);
    ads.levelRevived();
    ads.gameplayStart();
    assert.deepEqual(bridge.messages, ['level_started', 'level_failed', 'level_resumed']);
  });

  test('the next level after a defeat without a second chance starts afresh', async () => {
    const bridge = fakeBridge();
    const ads = await started(bridge);
    ads.gameplayStart();
    ads.levelEnded(false);
    ads.gameplayStart();
    assert.equal(bridge.messages.at(-1), 'level_started');
  });
});
