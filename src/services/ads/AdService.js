/**
 * @file Ad and portal service interface (Adapter pattern), shared with Catapulte Mania.
 */

import { EventEmitter } from '../../core/utils/EventEmitter.js';
import { AdPolicy } from './AdPolicy.js';
import { RewardTicket } from './RewardTicket.js';

/**
 * Where a level sits, as the portals' level messages spell it: `world` the chapter's landscape
 * ('meadow'…, or 'training' for a lesson), `level` its number ('12', or the lesson's id 't1');
 * `resumed` when a saved game goes on.
 * @typedef {{world: string, level: string, resumed: boolean}} LevelPlace
 */

/**
 * How a level ended. `wave`: waves started; `stars`: 0 unless won.
 * @typedef {{result: 'completed' | 'failed' | 'abandoned', mode: 'solo' | 'coop' | 'training',
 *   wave: number, waves: number, stars: number}} LevelOutcome
 */

/**
 * Ad and platform service (Adapter pattern).
 *
 * The game only knows this interface; each portal has its own subclass
 * (CrazyGamesAdService, PokiAdService), loaded only in that portal's build.
 * Our own site's build uses NoAdService: no third-party script.
 *
 * Events: `pause` (an ad starts: mute the sound, block the controls),
 * `resume` (it has finished or failed), `mute` (the portal's sound button) and
 * `portalPause` (the portal pauses or resumes the game, e.g. during an ad it shows).
 */
export class AdService extends EventEmitter {
  /** Platform identifier. */
  id = 'none';
  #busy = false;

  /** @param {AdPolicy} [policy] */
  constructor(policy = new AdPolicy()) {
    super();
    this.policy = policy;
  }

  /** Can rewarded videos be offered? */
  get rewardedAvailable() {
    return false;
  }

  /** Is an ad currently playing? */
  get busy() {
    return this.#busy;
  }

  /** Initializes the SDK (never fails: the game goes on without ads). */
  async init() {}

  /**
   * How far the game's loading has gone, for portals that show their own loading bar.
   * @param {number} percent from 0 to 100
   */
  loadingProgress(percent) {} // eslint-disable-line no-unused-vars
  /** The game is loaded and ready. */
  loadingFinished() {}
  /** The player starts or resumes a game. */
  gameplayStart() {}
  /** The player leaves the game (end, pause, menu). */
  gameplayStop() {}
  /** The level is over (won or lost). */
  levelEnded(won) {} // eslint-disable-line no-unused-vars
  /** The player took a second chance after a defeat: the level that ended goes on. */
  levelRevived() {}

  /**
   * The level about to be played, before `gameplayStart()`: the portal's level messages carry it.
   * @param {LevelPlace} place
   */
  enterLevel(place) {} // eslint-disable-line no-unused-vars

  /**
   * How a level ended, for the portal's analytics: where players stop.
   * @param {LevelOutcome} outcome
   */
  levelOutcome(outcome) {} // eslint-disable-line no-unused-vars

  /** Does this portal collect frame-time samples? Without it the game measures nothing. */
  get measuresPerformance() {
    return false;
  }

  /**
   * One summary of 30 seconds of play (see FrameSampler).
   * @param {Record<string, number>} sample
   */
  performanceSample(sample) {} // eslint-disable-line no-unused-vars

  /**
   * Portal share link carrying parameters (v3.9, "Beat my shot"),
   * or null: the game then uses our own site's address.
   * @param {Record<string, string>} _params
   * @returns {Promise<string | null>}
   */
  async inviteLink(_params) {
    return null;
  }

  /** Parameter received through a share link opened on the portal, or null. */
  inviteParam(_key) {
    return null;
  }

  /** Highlight (record, streak): portal-specific celebration. */
  happytime() {}

  /** Player's overall progress, from 0 to 100 (portal statistics). */
  reportProgress(percent) {} // eslint-disable-line no-unused-vars

  /** Platform-synced storage (localStorage interface) or null. */
  /**
   * Does the portal ask to mute the sound? (`mute` event on every change)
   */
  get portalMuted() {
    return false;
  }

  /**
   * Player's language according to the portal (e.g. "en-US"), or null.
   * CrazyGames rule: use the language provided by the SDK, English by default.
   */
  get locale() {
    return null;
  }

  /** Must the portal's language win over the player's saved choice at launch? */
  get localeAuthoritative() {
    return false;
  }

  /** Is the game paused by the portal right now? (`portalPause` event on every change) */
  get portalPaused() {
    return false;
  }

  get cloudStorage() {
    return null;
  }

  /**
   * Interstitial between two levels, if the frequency rules allow it.
   * @returns {Promise<boolean>} whether an ad was shown
   */
  async interstitial() {
    this.policy.levelDone();
    if (this.#busy || !this.policy.canInterstitial()) return false;
    const shown = await this.#wrap((pause) => this._showInterstitial(pause));
    if (shown) this.policy.shown();
    return shown;
  }

  /**
   * Rewarded video, at the player's request.
   * @param {string} purpose intended reward (see REWARDS)
   * @returns {Promise<RewardTicket | null>} a ticket if the video was watched to the end
   */
  async rewarded(purpose) {
    if (this.#busy || !this.rewardedAvailable) return null;
    const ok = await this.#wrap((pause) => this._showRewarded(pause, purpose));
    this.policy.shown();
    return ok ? RewardTicket.issue(purpose) : null;
  }

  async #wrap(show) {
    this.#busy = true;
    let paused = false;
    const pause = () => {
      if (!paused) this.emit('pause');
      paused = true;
    };
    try {
      return (await show(pause)) === true;
    } catch {
      return false;
    } finally {
      this.#busy = false;
      if (paused) this.emit('resume');
    }
  }

  /* To be provided by subclasses. `pause` must be called when the ad starts. */
  /** @returns {Promise<boolean>} */
  /** @param {() => void} _pause pauses the game when the ad really opens */
  async _showInterstitial(_pause) {
    return false;
  }
  /** @returns {Promise<boolean>} video watched to the end (`purpose`: the reward, for the placement) */
  async _showRewarded(_pause, _purpose) {
    return false;
  }
}

/** Our site and the demo: no ads, no third-party script. */
export class NoAdService extends AdService {}
