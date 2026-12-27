const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../compound.js');
const near = (a, b, tol) => assert.ok(Math.abs(a - b) < (tol || 0.01), a + ' vs ' + b);
test('lump sum matches formula', () => {
  near(C.grow({ principal: 1000, rate: 5, years: 10, compound: 1 }).final, 1000 * Math.pow(1.05, 10));
  near(C.grow({ principal: 1000, rate: 6, years: 5, compound: 12 }).final, 1000 * Math.pow(1.005, 60));
  near(C.grow({ principal: 1000, rate: 4, years: 3, compound: 4 }).final, 1000 * Math.pow(1.01, 12));
  near(C.grow({ principal: 1000, rate: 0, years: 3 }).final, 1000);
});
test('monthly deposits annuity', () => {
  const r = C.grow({ principal: 0, monthly: 100, rate: 12, years: 1, compound: 12 }); near(r.final, 100 * (Math.pow(1.01, 12) - 1) / 0.01); assert.equal(r.deposits, 1200);
  const s = C.grow({ principal: 0, monthly: 100, rate: 12, years: 1, compound: 12, timing: 'start' }); near(s.final, r.final * 1.01);
  const g = C.grow({ principal: 0, monthly: 100, rate: 0, years: 2, step: 10 }); assert.equal(g.deposits, 1200 + 1320); assert.equal(g.rows.length, 2);
  near(C.grow({ principal: 1000, rate: 0, years: 2, inflation: 5 }).real, 1000 / 1.1025);
});
test('needed and doubling', () => {
  const o = { principal: 1000, rate: 6, years: 10, compound: 12 }, m = C.needed(o, 50000);
  near(C.grow(Object.assign({}, o, { monthly: m })).final, 50000, 0.05); assert.equal(C.needed(o, 100), 0);
  near(C.doubling(8).rule72, 9); near(C.doubling(8).exact, 9.006, 0.01); assert.equal(C.doubling(0), null);
});
test('fees, extras, tax', () => {
  const base = { principal: 1000, rate: 6, years: 10, compound: 12 }, f = C.grow(Object.assign({}, base, { fee: 1 }));
  near(f.final, 1000 * Math.pow(1.005, 120) * Math.pow(0.99, 10), 0.01); assert.ok(f.fees > 0);
  const e = C.grow({ principal: 0, rate: 0, years: 3, extras: [{ year: 2, amount: 500 }] }); assert.equal(e.rows[0].balance, 0); assert.equal(e.rows[1].balance, 500); assert.equal(e.deposits, 500);
  const t = C.grow(Object.assign({}, base, { tax: 10 })); near(t.afterTax, t.final - t.interest * 0.1);
});
test('goal time, drawdown, payout, waiting, link', () => {
  const m = C.timeToGoal({ principal: 0, monthly: 100, rate: 0 }, 1000); assert.equal(m, 10); assert.equal(C.timeToGoal({ principal: 0, monthly: 0, rate: 0 }, 1000), null);
  const d = C.drawdown(1200, 100, 0); assert.equal(d.months, 12); assert.equal(d.withdrawn, 1200); assert.equal(C.drawdown(100000, 100, 6).months, null);
  near(C.payout(1200, 0, 1), 100); const p = C.payout(10000, 6, 10); near(C.drawdown(10000, p, 6).months, 120, 1.01);
  const w = C.costOfWaiting({ principal: 0, monthly: 100, rate: 6, years: 30, compound: 12 }, 5); assert.ok(w.lost > 0 && w.now > w.later);
  const o = { principal: 1000, monthly: 50, rate: 6.5, years: 20, compound: 12, timing: 'start', step: 3, inflation: 2, fee: 0.5, tax: 0 };
  assert.deepEqual(C.decode(C.encode(o)), o); assert.deepEqual(C.decode('#rate=abc&timing=x&years=5'), { years: 5 });
});
