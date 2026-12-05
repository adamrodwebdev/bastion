/**
 * @file Level challenges (src/core/progression/Achievements.js): every challenge of every level
 * can be judged at the end of the level, whatever the player did.
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, LevelCatalog, Difficulty } from '../src/core/index.js';
import { achievementsFor, evaluateAchievements, runOf } from '../src/core/progression/Achievements.js';

/** The end of a level where the player built nothing, sold nothing and used no power. */
const quietRun = (level) => runOf(new Game({ level, difficulty: Difficulty.NORMAL }));

describe('evaluateAchievements: judging a won level', () => {
  test('judges the three challenges of each of the 100 levels without failing', () => {
    for (let n = 1; n <= LevelCatalog.count; n++) {
      const level = LevelCatalog.byNumber(n);
      assert.doesNotThrow(() => evaluateAchievements(level, quietRun(level)), `level ${n}`);
    }
  });

  test('passes "No regrets" when the player sold nothing and built few towers', () => {
    const level = LevelCatalog.byNumber(12);
    const index = achievementsFor(level).indexOf('noSell');
    assert.notEqual(index, -1, 'level 12 offers "No regrets"');
    const mask = evaluateAchievements(level, quietRun(level));
    assert.equal(Boolean(mask & (1 << index)), true);
  });
});
