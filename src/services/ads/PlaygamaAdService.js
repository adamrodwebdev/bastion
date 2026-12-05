/**
 * @file Playgama Bridge SDK v2 adapter: ads, saves, language, sound and pause of the portal.
 */

import { AdService } from './AdService.js';
import { AdPolicy } from './AdPolicy.js';
import { readLanguageTag } from '../I18nService.js';
import { readChoice, readNumber } from '../../core/input.js';
import { CHAPTERS } from '../../core/config/chapters.js';

/**
 * Keys of the game's saves (as StorageService namespaces them): loaded together
 * in one call at start, as Playgama asks.
 */
export const SAVE_KEYS = Object.freeze(['bastion-td:progress', 'bastion-td:settings', 'bastion-td:currentGame']);

/** An ad that has not even started loading by then was skipped (too soon, none): go on. */
const AD_START_TIMEOUT = 4_000;
/**
 * An ad still loading by then will not open. On Playgama's own pages, an ad whose
 * request fails (ad blocker) leaves Bridge "loading" for good, with no failure ever
 * told, and every later request is ignored.
 */
const AD_OPEN_TIMEOUT = 12_000;
/** Longest an open ad may last before the game goes on regardless, in milliseconds. */
const AD_TIMEOUT = 120_000;
/** Bridge ad states during which it ignores any other ad request. */
const AD_BUSY = ['loading', 'opened', 'rewarded'];
/** Bridge placements of the rewarded videos, by reward (see RewardTicket). */
const REWARDED_PLACEMENTS = { revive: 'revive', 'double-crowns': 'double_crowns' };

/** The worlds a level message may name: the chapters' landscapes, and the training lessons. */
const WORLDS = Object.freeze([...CHAPTERS.map((c) => c.theme), 'training']);
/** A level's name in a message: a campaign number (1 to 100) or a lesson id (t1 to t9). */
const LEVEL_NAME = /^(?:[1-9]\d?|100|t[1-9])$/;
/** The bounded values of a level's outcome (analytics keep few, stable values). */
const OUTCOME = Object.freeze({
  results: Object.freeze(['completed', 'failed', 'abandoned']),
  modes: Object.freeze(['solo', 'coop', 'training']),
  wave: { min: 0, max: 60, integer: true },
  waves: { min: 1, max: 60, integer: true },
  stars: { min: 0, max: 3, integer: true },
});

/** The game's version, set by the build (`define`); absent when the code runs outside it (tests). */
const GAME_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : null;

/** Event names of Bridge v2, with the documented values as a fallback. */
const eventsOf = (bridge) => ({
  pause: bridge.EVENT_NAME?.PAUSE_STATE_CHANGED ?? 'pause_state_changed',
  audio: bridge.EVENT_NAME?.AUDIO_STATE_CHANGED ?? 'audio_state_changed',
  interstitial: bridge.EVENT_NAME?.INTERSTITIAL_STATE_CHANGED ?? 'interstitial_state_changed',
  rewarded: bridge.EVENT_NAME?.REWARDED_STATE_CHANGED ?? 'rewarded_state_changed',
});

/** Runs a Bridge call that may throw or return a rejected promise, ignoring both. */
const quietly = (call) => {
  try {
    Promise.resolve(call()).catch(() => {});
  } catch {
    /* a lost write or signal is never worth stopping the game for */
  }
};

/**
 * localStorage-like backend over `bridge.storage` (for StorageService): every key
 * is loaded in one call at start and kept in memory, so the game reads its saves
 * synchronously; writes go to Bridge in the background, only when a value changes.
 *
 * What Bridge gives is read at the door: text is a save, nothing (null) is no save, and
 * anything else, or no answer at all, is a save that could not be read. `getItem` then
 * throws, as a blocked localStorage does, so the game keeps it instead of starting it
 * over (see SaveSlot): only the player's own progress replaces it.
 */
export class BridgeStorage {
  /** @param {object} bridge Playgama Bridge, initialized */
  constructor(bridge) {
    this.bridge = bridge;
    this.cache = new Map();
    /** Keys whose saved value could not be loaded. */
    this.unreadable = new Set();
  }

  /**
   * Loads the given keys in a single `storage.get` call.
   * @param {readonly string[]} keys
   */
  async load(keys) {
    try {
      const values = await this.bridge.storage.get([...keys], false);
      if (!Array.isArray(values)) throw new TypeError('Bridge storage gave no list');
      keys.forEach((key, i) => {
        const value = values[i];
        if (typeof value === 'string') this.cache.set(key, value);
        else if (value !== null && value !== undefined) this.unreadable.add(key);
      });
    } catch {
      // No answer: what the portal holds is unknown, not empty.
      for (const key of keys) this.unreadable.add(key);
    }
  }

  /** @returns {string | null} */
  getItem(key) {
    if (this.unreadable.has(key)) throw new Error('This save could not be loaded from the portal');
    return this.cache.has(key) ? this.cache.get(key) : null;
  }

  setItem(key, value) {
    const text = String(value);
    if (this.cache.get(key) === text && !this.unreadable.has(key)) return;
    this.unreadable.delete(key);
    this.cache.set(key, text);
    quietly(() => this.bridge.storage.set([key], [text]));
  }

  removeItem(key) {
    if (!this.cache.has(key) && !this.unreadable.has(key)) return;
    this.unreadable.delete(key);
    this.cache.delete(key);
    quietly(() => this.bridge.storage.delete([key]));
  }
}

/**
 * Playgama (Bridge SDK v2), which also publishes the game on its partner sites.
 * Documentation: https://wiki.playgama.com/playgama/bridge-sdk/getting-started
 *
 * - Saves (settings included) go through `bridge.storage` (see BridgeStorage).
 * - The portal's language is used at every launch; its sound and pause states are
 *   followed, as are the full-screen ads it may launch by itself (event `portalPause`).
 * - The moments of play are told as level messages; `game_ready` once the first
 *   screen is interactive.
 * - Ads come from Bridge only, and are not offered when Bridge finds them blocked.
 */
export class PlaygamaAdService extends AdService {
  id = 'playgama';
  #bridge = null;
  #events = null;
  #storage = null;
  #adsBlocked = false;
  #portalPaused = false;
  #adOpen = false;
  #paused = false;
  #inLevel = false;
  /** The level being played, as its messages name it, or null. @type {{world: string, level: string} | null} */
  #place = null;

  /** @param {{ [name: string]: unknown, bridge?: object }} [host] where the Bridge script put `bridge` */
  constructor(host = globalThis) {
    // The game chooses where an ad fits (between two levels, never in the first two of the
    // session); Bridge alone decides how often, from the portal's rules: Playgama's required
    // steps forbid a cooldown of the game's own on top of it (a call that comes too early is skipped).
    super(new AdPolicy({ minIntervalMs: 0, graceLevels: 2 }));
    this.host = host;
  }

  /** Initializes Bridge, then loads the saves. Never fails: without Bridge the game runs as on our site. */
  async init() {
    const bridge = this.host.bridge;
    if (!bridge) return;
    // Before initialize: every error report and analytics event then carries the version.
    if (GAME_VERSION) quietly(() => (bridge.gameVersion = GAME_VERSION));
    try {
      await bridge.initialize();
    } catch {
      return;
    }
    this.#bridge = bridge;
    this.#events = eventsOf(bridge);
    this.#followPortal(bridge);
    this.#checkAds();
    this.#storage = new BridgeStorage(bridge);
    await this.#storage.load(SAVE_KEYS);
  }

  /** Saves through `bridge.storage` (localStorage interface), or null without Bridge. */
  get cloudStorage() {
    return this.#storage;
  }

  /** Language given by the portal (ISO 639-1), read at the door as a language tag, or null. */
  get locale() {
    try {
      return readLanguageTag(this.#bridge?.platform.language);
    } catch {
      return null;
    }
  }

  /** Playgama rule: the interface follows `platform.language` at every launch. */
  get localeAuthoritative() {
    return this.#bridge !== null;
  }

  get portalMuted() {
    try {
      return this.#bridge ? this.#bridge.platform.isAudioEnabled === false : false;
    } catch {
      return false;
    }
  }

  /** Paused by the portal (hidden tab, its own overlay) or by a full-screen ad. */
  get portalPaused() {
    return this.#paused;
  }

  get rewardedAvailable() {
    return this.#canShow(this.#bridge?.advertisement?.isRewardedSupported === true);
  }

  /** Passes the loading progress to Bridge, which shows the portal's loading bar. */
  loadingProgress(percent) {
    const bridge = this.#bridge;
    if (!bridge || typeof bridge.setGameLoadingProgress !== 'function') return;
    if (typeof percent !== 'number' || !Number.isFinite(percent)) return;
    const value = Math.max(0, Math.min(100, Math.round(percent)));
    quietly(() => bridge.setGameLoadingProgress(value));
  }

  loadingFinished() {
    this.loadingProgress(100);
    this.#send('game_ready');
  }

  /**
   * The level about to be played. A new level (not a saved game going on) starts afresh: the
   * next start is `level_started`, even after a lesson or a level left half-way.
   * @param {import('./AdService.js').LevelPlace} place
   */
  enterLevel(place) {
    const world = WORLDS.includes(place?.world) ? place.world : null;
    const level = typeof place?.level === 'string' && LEVEL_NAME.test(place.level) ? place.level : null;
    this.#place = world && level ? { world, level } : null;
    if (place?.resumed !== true) this.#inLevel = false;
  }

  gameplayStart() {
    this.#send(this.#inLevel ? 'level_resumed' : 'level_started', true);
    this.#inLevel = true;
  }

  gameplayStop() {
    if (this.#inLevel) this.#send('level_paused', true);
  }

  /** The level is over: won or lost. */
  levelEnded(won) {
    if (!this.#inLevel) return;
    this.#inLevel = false;
    this.#send(won ? 'level_completed' : 'level_failed', true);
  }

  /**
   * How the level ended, as one analytics event with its bounded details. A value out of its
   * range sends nothing (analytics must never fill with odd values).
   * @param {import('./AdService.js').LevelOutcome} outcome
   */
  levelOutcome(outcome) {
    const analytics = this.#bridge?.analytics;
    if (!this.#place || typeof analytics?.send !== 'function') return;
    let data;
    try {
      data = {
        ...this.#place,
        result: readChoice(outcome?.result, OUTCOME.results, 'outcome.result'),
        mode: readChoice(outcome?.mode, OUTCOME.modes, 'outcome.mode'),
        wave: readNumber(outcome?.wave, OUTCOME.wave, 'outcome.wave'),
        waves: readNumber(outcome?.waves, OUTCOME.waves, 'outcome.waves'),
        stars: readNumber(outcome?.stars, OUTCOME.stars, 'outcome.stars'),
      };
    } catch {
      return;
    }
    quietly(() => analytics.send('level_outcome', data));
  }

  get measuresPerformance() {
    return typeof this.#bridge?.analytics?.send === 'function';
  }

  /**
   * One frame-time summary (Playgama's `performance_sample` contract), numbers only.
   * @param {Record<string, number>} sample
   */
  performanceSample(sample) {
    const analytics = this.#bridge?.analytics;
    if (typeof analytics?.send !== 'function' || typeof sample !== 'object' || sample === null) return;
    const entries = Object.entries(sample);
    if (entries.length > 40 || !entries.every(([, v]) => typeof v === 'number' && Number.isFinite(v))) return;
    quietly(() => analytics.send('performance_sample', { ...sample }));
  }

  /** A second chance: the level goes on, so the next start is `level_resumed`, not `level_started`. */
  levelRevived() {
    this.#inLevel = true;
  }

  _showInterstitial(pause) {
    const ads = this.#bridge?.advertisement;
    if (!ads || !this.#canShow(ads.isInterstitialSupported === true)) return Promise.resolve(false);
    return this.#watch(this.#events.interstitial, pause, () => ads.showInterstitial('between_levels')).then(
      (result) => result.opened,
    );
  }

  _showRewarded(pause, purpose) {
    const ads = this.#bridge?.advertisement;
    if (!ads || !this.rewardedAvailable) return Promise.resolve(false);
    const placement = REWARDED_PLACEMENTS[purpose] ?? 'revive';
    return this.#watch(this.#events.rewarded, pause, () => ads.showRewarded(placement)).then(
      (result) => result.rewarded,
    );
  }

  /**
   * Follows the portal: its pause, its sound button, and every full-screen ad
   * (Playgama may launch some by itself), during which the game must be still and silent.
   */
  #followPortal(bridge) {
    const ads = bridge.advertisement;
    this.#portalPaused = bridge.platform.isPaused === true;
    this.#adOpen = [ads?.interstitialState, ads?.rewardedState].includes('opened');
    this.#tellPaused();
    bridge.platform.on(this.#events.pause, (paused) => {
      this.#portalPaused = paused === true;
      this.#tellPaused();
    });
    bridge.platform.on(this.#events.audio, (enabled) => this.emit('mute', enabled === false));
    const onAd = (state) => {
      if (state === 'opened') this.#adOpen = true;
      else if (state === 'closed' || state === 'failed') this.#adOpen = false;
      else return;
      this.#tellPaused();
    };
    ads?.on(this.#events.interstitial, onAd);
    ads?.on(this.#events.rewarded, onAd);
  }

  #tellPaused() {
    const paused = this.#portalPaused || this.#adOpen;
    if (paused === this.#paused) return;
    this.#paused = paused;
    this.emit('portalPause', paused);
  }

  /**
   * True if Bridge can show an ad now: the format is supported, ads are not
   * blocked, and no ad is under way (Bridge would ignore the request).
   */
  #canShow(supported) {
    const ads = this.#bridge?.advertisement;
    if (!ads || !supported || this.#adsBlocked) return false;
    return !AD_BUSY.includes(ads.interstitialState ?? '') && !AD_BUSY.includes(ads.rewardedState ?? '');
  }

  /** Asks Bridge once whether ads can run at all: if not, none is offered or requested. */
  #checkAds() {
    try {
      Promise.resolve(this.#bridge.advertisement?.checkAdBlock?.()).then(
        (blocked) => {
          this.#adsBlocked = blocked === true;
        },
        () => {},
      );
    } catch {
      // No answer: ads stay offered, and a request that hangs is given up.
    }
  }

  /**
   * Shows an ad and follows its states: `opened` pauses and silences the game; the ad
   * is over at `closed` or `failed`, or when it never opens.
   * @returns {Promise<{ opened: boolean, rewarded: boolean }>}
   */
  #watch(event, pause, show) {
    const ads = this.#bridge.advertisement;
    return new Promise((resolve) => {
      let opened = false;
      let rewarded = false;
      let timer = null;
      const finish = () => {
        clearTimeout(timer);
        ads.off?.(event, handler);
        resolve({ opened, rewarded });
      };
      /** Each state gives the ad a new deadline to reach the next one. */
      const wait = (delay) => {
        clearTimeout(timer);
        timer = setTimeout(finish, delay);
      };
      const handler = (state) => {
        if (state === 'loading') wait(AD_OPEN_TIMEOUT);
        else if (state === 'opened') {
          wait(AD_TIMEOUT);
          if (!opened) pause();
          opened = true;
        } else if (state === 'rewarded') rewarded = true;
        else if (state === 'closed' || state === 'failed') finish();
      };
      wait(AD_START_TIMEOUT);
      ads.on(event, handler);
      try {
        show();
      } catch {
        finish();
      }
    });
  }

  /**
   * @param {string} message
   * @param {boolean} [withPlace] level messages name the level being played, when known
   */
  #send(message, withPlace = false) {
    const place = withPlace && this.#place ? { ...this.#place } : undefined;
    quietly(() =>
      place ? this.#bridge?.platform.sendMessage(message, place) : this.#bridge?.platform.sendMessage(message),
    );
  }
}
