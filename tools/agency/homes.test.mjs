// The money and the talk at Àngels & Vilars: node --test tools/agency/homes.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { HOMES, buy, owns, record, start, visited } from '../../src/agency/homes.js';
import { balance } from '../../src/play/wallet.js';
import { ROBBERY, begin, page } from '../../src/agency/talk.js';

const world = (saved, o) => ({ owned: record(saved).owned, visits: saved.homes.visits, told: [], met: false, greeted: true, hour: 11, balance: balance(saved), ...o });

test('a home is paid once, with one save, and no total drops', () => {
  const saved = { bank: { cash: 140000 }, taxi: { money: 9000 }, races: { money: 1000 } }; let saves = 0; const save = () => { saves++; assert.equal(owns(saved, 'tarongers'), saved.homes.spent === 150000); };
  assert.equal(buy(saved, 'atic-gracia', save), 'money'); assert.equal(saves, 0); assert.equal(balance(saved), 150000);
  assert.equal(buy(saved, 'tarongers', save), 'ok'); assert.equal(buy(saved, 'tarongers', save), 'owned'); assert.equal(saves, 1);
  assert.deepEqual([balance(saved), saved.bank.cash, saved.taxi.money, saved.races.money], [0, 140000, 9000, 1000]);
});

test('robberies that each home takes', () => { assert.equal(ROBBERY, 120000); assert.deepEqual(HOMES.map(h => Math.ceil(h.price / ROBBERY)), [2, 3, 4]); });

test('she starts where she slept, if it is hers', () => {
  assert.ok(!start(undefined)); assert.ok(!start({ homes: { owned: [], bed: 'tarongers' } })); assert.equal(start({ homes: { owned: ['tarongers'], bed: 'tarongers' } })[1], HOMES[0].at[0]);
  const saved = {}; assert.equal(visited(saved, 'tarongers'), false); record(saved).visits.tarongers = 'asked'; assert.equal(visited(saved, 'tarongers'), true); assert.equal(begin(world(saved)).home, 'tarongers');
});

test('every card that can be reached is whole, and nobody pays by pressing the first or the last answer', () => {
  for (const cash of [0, 145000, 300000, 2e6]) for (const owned of [[], ['tarongers'], HOMES.map(h => h.id)]) for (const visit of [undefined, 'asked', 'done']) {
    const saved = { bank: { cash }, homes: { owned: [...owned], spent: 0, visits: visit ? { 'villa-lorda': visit } : {}, bed: '' } }, w = world(saved), seen = new Set(), todo = [begin(w)];
    while (todo.length) {
      const s = todo.pop(), key = s.at + s.home; if (seen.has(key)) continue; seen.add(key); const p = page(s, w);
      assert.ok(p?.title && p.text && !/undefined|NaN|€-/.test(JSON.stringify(p)), key); assert.ok(p.options.length > 1 && p.options.length < 10);
      p.options.forEach((o, i) => { if (o.act === 'buy') { assert.equal(s.at, 'confirm'); assert.ok(i > 0 && i < p.options.length - 1); assert.ok(w.balance >= HOMES.find(h => h.id === s.home).price); todo.push({ at: 'keys', home: s.home }); } else if (!o.quit) todo.push(o.to); });
    }
  }
});
