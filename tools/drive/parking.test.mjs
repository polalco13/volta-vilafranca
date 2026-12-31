import test from 'node:test'; import assert from 'node:assert/strict';
import { fined, inBay, inTheWay, paying } from '../../src/drive/parking/rules.js';
import { balance, charge } from '../../src/play/wallet.js';

test('a fine needs a blue bay, the hours, and time without a ticket', () => {
  const at = o => fined({ blue: true, hour: 12, gone: 60, paid: 0, ...o });
  assert.deepEqual([8.99, 9, 19.99, 20].map(paying), [false, true, true, false]);
  assert.ok(at()); assert.ok(!at({ blue: false })); assert.ok(!at({ hour: 21 })); assert.ok(!at({ gone: 44 })); assert.ok(at({ gone: 45 }));
  assert.ok(!at({ gone: 180, paid: 180 })); assert.ok(at({ gone: 181, paid: 180 }));
});

test('everything she earned pays, once and never below zero, and no total drops', () => {
  const saved = { bank: { cash: 100 }, taxi: { money: 20 }, delivery: { money: 30 }, races: { money: 10 }, homes: { owned: [], spent: 50 } }, before = structuredClone(saved);
  assert.equal(balance(saved), 110); assert.equal(charge(saved, 60), 60); assert.equal(charge(saved, 150), 50); assert.equal(charge(saved, 3), 0); assert.equal(balance(saved), 0);
  delete saved.fees; assert.deepEqual(saved, before);
  assert.equal(charge({}, 60), 0); assert.equal(balance({ races: { money: 0 }, homes: { spent: 50 } }), 0);
});

test('bays along the kerb are not in the way', () => {
  assert.ok(inTheWay(0, 10)); assert.ok(inTheWay(-2.5, 10)); assert.ok(!inTheWay(3.9, 10)); assert.ok(inTheWay(1.5, 5)); assert.ok(!inTheWay(6, 10));
  const line = [0, 0, 20, 0];
  assert.ok(inBay([line, 1], 10, .8)); assert.ok(!inBay([line, 1], 10, -.9)); assert.ok(inBay([line, -1], 10, -.8)); assert.ok(!inBay([line, 1], 10, 3)); assert.ok(!inBay([line, 1], 22, .8));
});

test('a ticket lasts three minutes from purchase even when the player waits to pay', async () => {
  globalThis.self ??= globalThis;
  const { Parking } = await import('../../src/drive/parking/index.js');
  const clock = await import('../../src/transit/clock.js');
  const saved = { bank: { cash: 100 } };
  const parking = new Parking({ foot: { more: [] }, saved: () => saved, save() {}, ui: { toast() {} }, sound: { ping() {} } });
  clock.go('noon');
  try {
    const stop = parking.parked = { car: {}, blue: true, at: 0 };
    parking.t = 20;
    parking.pay(stop);
    parking.t += 179;
    parking.enter(stop.car);
    assert.equal(saved.fees, 3);
  } finally { clock.real(); }
});
