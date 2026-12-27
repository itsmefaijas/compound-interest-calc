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
    var i = monthlyRate(o.rate || 0, o.compound || 12), fee = +o.fee || 0, extras = {}, feesPaid = 0; (o.extras || []).forEach(function (x) { var mm = Math.max(1, Math.round((+x.year - 1) * 12) + 1); extras[mm] = (extras[mm] || 0) + (+x.amount || 0); });
    var fm = fee ? 1 - Math.pow(1 - fee / 100, 1 / 12) : 0, bal = +o.principal || 0, dep = bal, dm = +o.monthly || 0, rows = [], interest = 0, months = Math.round((o.years || 0) * 12);
    for (var m = 1; m <= months; m++) {
      if (extras[m]) { bal += extras[m]; dep += extras[m]; }
      if (o.timing === 'start') { bal += dm; dep += dm; }
      var earn = bal * i; bal += earn; interest += earn; if (fm) { var f = bal * fm; bal -= f; interest -= f; feesPaid += f; }
      if (o.timing !== 'start') { bal += dm; dep += dm; }
      if (m % 12 === 0 || m === months) { var yr = m / 12, real = bal / Math.pow(1 + (o.inflation || 0) / 100, yr); rows.push({ year: Math.round(yr * 100) / 100, deposits: dep, interest: interest, balance: bal, real: real }); if (m % 12 === 0) dm *= 1 + (o.step || 0) / 100; }
    }
    var last = rows[rows.length - 1] || { balance: bal, deposits: dep, interest: 0, real: bal }, tax = Math.max(0, last.interest) * (+o.tax || 0) / 100;
    return { rows: rows, final: last.balance, deposits: last.deposits, interest: last.interest, real: last.real, fees: feesPaid, tax: tax, afterTax: last.balance - tax };
  }
  /** monthly deposit needed to reach target (bisection) */
  function needed(o, target) {
    if (grow(Object.assign({}, o, { monthly: 0 })).final >= target) return 0;
    var lo = 0, hi = Math.max(target, 1); for (var k = 0; k < 80; k++) { var mid = (lo + hi) / 2; if (grow(Object.assign({}, o, { monthly: mid })).final >= target) hi = mid; else lo = mid; } return hi;
  }
  function doubling(rate) { return rate > 0 ? { rule72: 72 / rate, exact: Math.log(2) / Math.log(1 + rate / 100) } : null; }
  /** months needed to reach target with the same plan (null if never within 100 years) */
  function timeToGoal(o, target) { var x = Object.assign({}, o, { years: 100 }), r = grow(x); if ((+o.principal || 0) >= target) return 0; for (var k = 0; k < r.rows.length; k++) if (r.rows[k].balance >= target) { var lo = k * 12, hi = (k + 1) * 12; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (grow(Object.assign({}, o, { years: mid / 12 })).final >= target) hi = mid; else lo = mid; } return hi; } return null; }
  /** living off savings: months until the balance runs out, withdrawing w each month (raised by inflation each year if asked) */
  function drawdown(balance, w, rate, inflation) { var i = monthlyRate(rate || 0, 12), b = balance, m = 0, out = 0; while (b > 0 && m < 1200) { b *= 1 + i; var take = Math.min(b, w); b -= take; out += take; m++; if (m % 12 === 0 && inflation) w *= 1 + inflation / 100; } return { months: m >= 1200 && b > 0 ? null : m, withdrawn: out, left: Math.max(0, b) }; }
  /** monthly amount you can take for n years until the money is used up */
  function payout(balance, rate, years) { var i = monthlyRate(rate || 0, 12), n = Math.round(years * 12); if (!n) return 0; return i ? balance * i / (1 - Math.pow(1 + i, -n)) : balance / n; }
  /** what waiting d years costs if the target date stays the same */
  function costOfWaiting(o, d) { var now = grow(o).final, later = o.years - d > 0 ? grow(Object.assign({}, o, { years: o.years - d })).final : +o.principal || 0; return { now: now, later: later, lost: now - later }; }
  var KEYS = ['principal', 'monthly', 'rate', 'years', 'compound', 'timing', 'step', 'inflation', 'fee', 'tax'];
  function encode(o) { return '#' + KEYS.filter(function (k) { return o[k] != null && o[k] !== ''; }).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function decode(h) { var q = {}, out = {}; String(h || '').replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); }); KEYS.forEach(function (k) { if (q[k] == null) return; if (k === 'timing') { if (q[k] === 'start' || q[k] === 'end') out[k] = q[k]; } else { var v = parseFloat(q[k]); if (isFinite(v)) out[k] = v; } }); return out; }
  return { timeToGoal: timeToGoal, drawdown: drawdown, payout: payout, costOfWaiting: costOfWaiting, encode: encode, decode: decode, monthlyRate: monthlyRate, grow: grow, needed: needed, doubling: doubling };
});
