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
