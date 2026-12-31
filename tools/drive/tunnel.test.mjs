import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pack } from '../pack.mjs';
import { unpack, heightOf } from '../../src/land-grid.js';
import { SIZE } from '../../src/tunnel/bore.js';
import { findBores } from '../../src/tunnel/find.js';
import { BORES } from '../../src/tunnel/lesseps.js';
import { apart } from '../../src/tunnel/level.js';

globalThis.self ??= globalThis;
const { Streets } = await import('../../src/streets.js');

test('each tunnel connects its two streets, meets the land and leaves room above the car', async () => {
  const streets = new Streets(pack('streets'), {});
  const grid = await unpack(JSON.parse(readFileSync(new URL('../../public/data/land.json', import.meta.url))));
  const ground = (x, z) => heightOf(grid, x, z);
  const { bores } = findBores(streets, ground);
  assert.equal(bores.length, BORES.length);
  for (const [i, bore] of bores.entries()) {
    const e = streets.n + i;
    assert.equal(streets.through.get(streets.a[e]), e);
    assert.equal(streets.through.get(streets.b[e]), e);
    for (const s of [0, bore.long]) assert.equal(bore.height(s, 0), ground(...bore.at(s)));
    for (const s of bore.steps(bore.a, bore.b)) {
      assert.ok(Math.abs(bore.find(...bore.at(s)).s - s) < 1e-6);
      for (const off of [-SIZE.half, 0, SIZE.half]) {
        const point = bore.at(s, off);
        assert.ok(ground(...point) - bore.floor(s) >= SIZE.clear + SIZE.lid);
        assert.ok(bore.find(...point));
      }
    }
  }
});

test('traffic can meet only on the same level, including at the mouth', () => {
  const bore = {}, car = { bore, below: true }, ramp = { bore, below: false };
  assert.ok(apart(car, {}));
  assert.ok(apart(car, { bore: {}, below: true }));
  assert.ok(!apart(car, ramp));
  assert.ok(!apart(ramp, {}));
});
