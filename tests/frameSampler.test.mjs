/**
 * @file The frame sampler (src/services/FrameSampler.js): one summary per window of active play,
 * pauses and hidden tabs never counted as frames.
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { FrameSampler } from '../src/services/FrameSampler.js';

/** Plays `count` frames of `ms` each from `start`, all active; returns the last timestamp. */
function play(sampler, { start = 0, count, ms }) {
  let now = start;
  for (let i = 0; i <= count; i++) {
    sampler.frame(now, true);
    if (i < count) now += ms;
  }
  return now;
}

describe('FrameSampler: a window of steady play', () => {
  test('is ready once the window of active play is full, not before', () => {
    const sampler = new FrameSampler({ windowMs: 1000 });
    play(sampler, { count: 59, ms: 1000 / 60 });
    assert.equal(sampler.ready, false);
    sampler.frame(1000 + 1000 / 60, true);
    assert.equal(sampler.ready, true);
  });

  test('sums up 60 steady frames a second', () => {
    const sampler = new FrameSampler({ windowMs: 1000 });
    const end = play(sampler, { count: 60, ms: 1000 / 60 });
    const sample = sampler.take(end);
    assert.equal(sample.frame_count, 60);
    assert.equal(sample.fps_avg, 60);
    assert.equal(sample.fps_p10, 60);
    assert.equal(sample.frame_time_p50_ms, 16.7);
    assert.equal(sample.frames_over_50ms, 0);
    assert.equal(sample.target_fps, 60);
    assert.equal(sample.active_ms, 1000);
  });

  test('counts the slow frames by threshold and keeps the worst', () => {
    const sampler = new FrameSampler({ windowMs: 1000 });
    let now = play(sampler, { count: 30, ms: 20 });
    for (const ms of [60, 120, 300, 700, 1200]) {
      now += ms;
      sampler.frame(now, true);
    }
    const sample = sampler.take(now);
    assert.deepEqual(
      [50, 100, 250, 500, 1000].map((limit) => sample[`frames_over_${limit}ms`]),
      [5, 4, 3, 2, 1],
    );
    assert.equal(sample.frame_time_max_ms, 1200);
  });

  test('starts a fresh window after a summary', () => {
    const sampler = new FrameSampler({ windowMs: 1000 });
    const end = play(sampler, { count: 60, ms: 1000 / 60 });
    sampler.take(end);
    assert.equal(sampler.ready, false);
    assert.equal(sampler.take(end + 10).frame_count, 0);
  });
});

describe('FrameSampler: what is not play', () => {
  test('a pause or a hidden tab cuts the chain: the gap is never one frozen frame', () => {
    const sampler = new FrameSampler({ windowMs: 1000 });
    let now = play(sampler, { count: 30, ms: 1000 / 60 });
    sampler.frame(now + 5000, false); // paused for five seconds
    now += 5000 + 1000 / 60;
    sampler.frame(now, true); // the first frame back starts a new chain
    now = play(sampler, { start: now, count: 30, ms: 1000 / 60 });
    const sample = sampler.take(now);
    assert.equal(sample.frame_count, 60);
    assert.equal(sample.frames_over_1000ms, 0);
  });

  test('ignores a timestamp that is not a finite number', () => {
    const sampler = new FrameSampler({ windowMs: 1000 });
    sampler.frame(0, true);
    sampler.frame(Number.NaN, true);
    sampler.frame(16, true);
    assert.equal(sampler.take(16).frame_count, 0);
  });

  test('keeps at most its frame budget, so a very fast screen never grows memory', () => {
    const sampler = new FrameSampler({ windowMs: 100_000, maxFrames: 10 });
    const end = play(sampler, { count: 50, ms: 4 });
    assert.equal(sampler.take(end).frame_count, 10);
  });
});
