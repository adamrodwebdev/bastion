/**
 * @file Environment values of the end-to-end runs, read at the door like every outside value.
 */

import { parseNumber } from '../src/core/input.js';

/**
 * A port or another whole number from the environment, or the default when it is not set.
 * Text that is not a whole number in range stops the run with a message.
 * @param {string} name
 * @param {number} fallback
 * @returns {number}
 */
export function readNumberEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  return parseNumber(raw, { min: 1024, max: 65535, integer: true }, name);
}
