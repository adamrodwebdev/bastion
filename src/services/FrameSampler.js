/**
 * @file Frame-time sampler for the portals' performance telemetry: one aggregated sample per
 * 30 seconds of active, visible play, never one event per frame.
 */

/** Frame times above these thresholds (ms) are counted in every sample. */
const SLOW_FRAMES = Object.freeze([50, 100, 250, 500, 1000]);

/**
 * Collects frame times while the game is played and hands back a summary every window. It
 * reads no clock itself: the game passes the frame's timestamp (`requestAnimationFrame`), and
 * says whether the frame counts (running, visible, not paused). A frame that does not count
 * cuts the chain, so a pause or a hidden tab never turns into one frozen frame.
 */
export class FrameSampler {
  /**
   * @param {{targetFps?: number, windowMs?: number, maxFrames?: number}} [options]
   *   `maxFrames`: the most frames kept per window (a 240 Hz screen fills 7,200 in 30 s)
   */
  constructor({ targetFps = 60, windowMs = 30_000, maxFrames = 8_192 } = {}) {
    this.targetFps = targetFps;
    this.windowMs = windowMs;
    this.times = new Float64Array(maxFrames);
    this.count = 0;
    this.activeMs = 0;
    this.windowStart = null;
    this.last = null;
  }

  /**
   * One painted frame.
   * @param {number} now timestamp of the frame (ms)
   * @param {boolean} active the game is being played: running, visible, not paused
   */
  frame(now, active) {
    if (!active || !Number.isFinite(now)) {
      this.last = null;
      return;
    }
    if (this.windowStart === null) this.windowStart = now;
    if (this.last !== null && now > this.last) {
      const dt = now - this.last;
      if (this.count < this.times.length) this.times[this.count++] = dt;
      this.activeMs += dt;
    }
    this.last = now;
  }

  /** Has a full window of play been measured? */
  get ready() {
    return this.activeMs >= this.windowMs && this.count > 0;
  }

  /**
   * The window's summary, then a fresh window. Field names follow Playgama's
   * `performance_sample` contract.
   * @param {number} now timestamp of the last frame (ms)
   * @returns {Record<string, number>}
   */
  take(now) {
    const frames = Array.from(this.times.subarray(0, this.count)).sort((a, b) => a - b);
    const at = (q) => frames[Math.min(frames.length - 1, Math.floor(q * frames.length))];
    const round = (n) => Math.round(n * 10) / 10;
    /** @type {Record<string, number>} */
    const sample = {
      target_fps: this.targetFps,
      window_ms: Math.round(now - (this.windowStart ?? now)),
      active_ms: Math.round(this.activeMs),
      frame_count: frames.length,
      fps_avg: round((frames.length * 1000) / this.activeMs),
      // The 10th percentile of the FPS seen is the 90th percentile of the frame times, inverted.
      fps_p10: round(1000 / at(0.9)),
      frame_time_p50_ms: round(at(0.5)),
      frame_time_p95_ms: round(at(0.95)),
      frame_time_p99_ms: round(at(0.99)),
      frame_time_max_ms: round(frames[frames.length - 1]),
    };
    for (const limit of SLOW_FRAMES) sample[`frames_over_${limit}ms`] = frames.filter((t) => t > limit).length;
    this.count = 0;
    this.activeMs = 0;
    this.windowStart = now;
    return sample;
  }
}
