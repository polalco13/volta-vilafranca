import { blink } from './gaze.js';
import { blend, mood } from './moods.js';
import { PAIRS, SHAPES, spread } from './shapes.js';
import { clamp, smooth } from './time.js';

function number(value, name, max = Infinity) {
  if (!Number.isFinite(value) || value < 0 || value > max) throw new RangeError(`face: invalid ${name}: ${value}`);
  return value;
}

function ordered(rows, name) {
  if (!Array.isArray(rows)) throw new TypeError(`face: ${name} must be an array`);
  let last = -1;
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 2 || number(row[0], `${name} time`) <= last) {
      throw new Error(`face: expected [seconds, value] in increasing order for ${name}`);
    }
    last = row[0];
  }
}

function tracks(shapes) {
  const result = new Map();
  ordered(shapes, 'shapes');
  for (const [time, pose, ...extra] of shapes) {
    if (extra.length || !pose || typeof pose !== 'object' || Array.isArray(pose)) throw new Error(`face: expected shape weights at ${time}s`);
    const used = new Set();
    for (const [name, value] of Object.entries(pose)) {
      if (Array.isArray(value) && (!PAIRS.includes(name) || value.length !== 2)) throw new Error(`face: expected [left, right] for ${name}`);
      for (const [key, weight] of Object.entries(spread({ [name]: value }))) {
        if (used.has(key)) throw new Error(`face: duplicate ${key} at ${time}s`);
        used.add(key);
        if (!result.has(key)) result.set(key, time ? [[0, 0]] : []);
        result.get(key).push([time, number(weight, key, 1)]);
      }
    }
  }
  return result;
}

function sample(points, t) {
  const i = points.findLastIndex(([time]) => time <= t);
  const [start, a] = points[i];
  if (i === points.length - 1) return a;
  const [end, b] = points[i + 1];
  return a + (b - a) * smooth(start, end, t);
}

/**
 * Compile a face-only score. at(seconds) returns fresh Volta weights, before a rig's gap correction.
 * Explicit shape tracks replace those mood channels, easing from zero and holding their last value.
 * Blink times are literal: a second blink can start before the first has finished.
 */
export function expressions({ mood: feelings = [], shapes = [], blink: times = [], seed = 1 } = {}) {
  ordered(feelings, 'mood');
  for (const [t, what, amount = 1, attack, stay, release = .7, ...extra] of feelings) {
    if (!what || (typeof what !== 'string' && (typeof what !== 'object' || Array.isArray(what))) || extra.length) throw new Error(`face: invalid mood at ${t}s`);
    if (typeof what === 'object') for (const [name, weight] of Object.entries(what)) number(weight, name, 1);
    blend(what);
    number(amount, 'mood strength', 1);
    if (stay != null) number(stay, 'hold time');
    if (attack != null) number(attack, 'attack');
    number(release, 'release');
    if (attack === 0 || release === 0) throw new RangeError('face: attack and release must be positive');
  }
  if (!Number.isFinite(seed) || !Array.isArray(times)) throw new Error('face: expected a numeric seed and an array of blink times');
  for (const time of times) number(time, 'blink time');
  const moods = feelings[0]?.[0] > 0 ? [[0, 'rest', 0], ...feelings] : feelings;
  const manual = tracks(shapes);
  return {
    at(t) {
      const face = mood(moods, number(t, 'seconds'), seed);
      for (const [name, points] of manual) face[name] = sample(points, t);
      for (const start of times) {
        const extent = blink(t - start);
        face.eyeBlink_L = Math.max(face.eyeBlink_L, extent);
        face.eyeBlink_R = Math.max(face.eyeBlink_R, extent);
      }
      for (const name of SHAPES) face[name] = clamp(face[name]);
      return face;
    },
  };
}
