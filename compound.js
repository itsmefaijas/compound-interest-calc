/* Compound growth with monthly deposits. Browser: window.Compound. Node: require('./compound.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Compound = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /** monthly rate that matches an annual nominal rate compounded n times a year */
  function monthlyRate(annualPct, n) { var r = annualPct / 100; if (n === 365) return Math.pow(1 + r / 365, 365 / 12) - 1; return Math.pow(1 + r / n, n / 12) - 1; }
  /**
   * o: {principal, monthly, rate (% a year), years, compound: 1|4|12|365, timing: 'start'|'end', step (% deposit increase per year), inflation (% a year)}
   * returns {rows:[{year, deposits, interest, balance, real}], final, deposits, interest, real}
   */
  function grow(o) {
    var i = monthlyRate(o.rate || 0, o.compound || 12), bal = +o.principal || 0, dep = bal, dm = +o.monthly || 0, rows = [], interest = 0, months = Math.round((o.years || 0) * 12);
    for (var m = 1; m <= months; m++) {
      if (o.timing === 'start') { bal += dm; dep += dm; }
      var earn = bal * i; bal += earn; interest += earn;
      if (o.timing !== 'start') { bal += dm; dep += dm; }
      if (m % 12 === 0 || m === months) { var yr = m / 12, real = bal / Math.pow(1 + (o.inflation || 0) / 100, yr); rows.push({ year: Math.round(yr * 100) / 100, deposits: dep, interest: interest, balance: bal, real: real }); if (m % 12 === 0) dm *= 1 + (o.step || 0) / 100; }
    }
    var last = rows[rows.length - 1] || { balance: bal, deposits: dep, interest: 0, real: bal };
    return { rows: rows, final: last.balance, deposits: last.deposits, interest: last.interest, real: last.real };
  }
  /** monthly deposit needed to reach target (bisection) */
  function needed(o, target) {
    if (grow(Object.assign({}, o, { monthly: 0 })).final >= target) return 0;
    var lo = 0, hi = Math.max(target, 1); for (var k = 0; k < 80; k++) { var mid = (lo + hi) / 2; if (grow(Object.assign({}, o, { monthly: mid })).final >= target) hi = mid; else lo = mid; } return hi;
  }
  function doubling(rate) { return rate > 0 ? { rule72: 72 / rate, exact: Math.log(2) / Math.log(1 + rate / 100) } : null; }
  return { monthlyRate: monthlyRate, grow: grow, needed: needed, doubling: doubling };
});
