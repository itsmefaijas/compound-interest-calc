(function () {
  'use strict';
  var C = window.Compound, $ = function (id) { return document.getElementById(id); }, IDS = ['principal', 'monthly', 'rate', 'years', 'compound', 'timing', 'step', 'inflation', 'cur', 'goal', 'fee', 'tax', 'bRate', 'bMonthly', 'bYears', 'delay', 'wd', 'wdRate', 'wdYears'], extras = [], lastB = null, last = null, NS = 'http://www.w3.org/2000/svg';
  try { var s = JSON.parse(localStorage.getItem('compound-calc')); if (s) { IDS.forEach(function (k) { if (s[k] != null) $(k).value = k === 'cur' && /^omr$/i.test(s[k]) ? 'RO' : s[k]; }); if (Array.isArray(s.extras)) extras = s.extras; } } catch (e) {}
  var fromLink = C.decode(location.hash); Object.keys(fromLink).forEach(function (k) { $(k).value = fromLink[k]; });
  function opts() { return { principal: Math.max(0, +$('principal').value || 0), monthly: Math.max(0, +$('monthly').value || 0), rate: +$('rate').value || 0, years: Math.min(60, Math.max(1, Math.round(+$('years').value || 1))), compound: +$('compound').value, timing: $('timing').value, step: +$('step').value || 0, inflation: +$('inflation').value || 0, fee: Math.max(0, +$('fee').value || 0), tax: Math.max(0, +$('tax').value || 0), extras: extras }; }
  function ym(m) { var y = Math.floor(m / 12), mm = m % 12; return (y ? y + (y === 1 ? ' year' : ' years') : '') + (y && mm ? ' and ' : '') + (mm ? mm + (mm === 1 ? ' month' : ' months') : '') || '0 months'; }
  function renderExtras() { var ul = $('extras'); ul.textContent = ''; extras.forEach(function (x, i) { var li = document.createElement('li'), b = document.createElement('button'); li.textContent = 'Year ' + x.year + ': ' + F(x.amount) + ' '; b.type = 'button'; b.textContent = '✕'; b.setAttribute('aria-label', 'Remove extra deposit'); b.onclick = function () { extras.splice(i, 1); renderExtras(); calc(); }; li.appendChild(b); ul.appendChild(li); }); }
  function F(v) { var c = $('cur').value.trim().toUpperCase(); return Math.round(v).toLocaleString('en-US') + ' ' + (c === 'OMR' ? 'RO' : c); }
  function svg(tag, a) { var e = document.createElementNS(NS, tag); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  function chart(rows) {
    var c = $('chart'); while (c.firstChild) c.removeChild(c.firstChild); if (!rows.length) return;
    var W = 640, H = 260, L = 56, B = 24, max = Math.max.apply(null, rows.map(function (r) { return r.balance; })) || 1, bw = (W - L - 10) / rows.length;
    for (var g = 0; g <= 4; g++) { var y = H - B - (H - B - 10) * g / 4; c.appendChild(svg('line', { x1: L, x2: W - 5, y1: y, y2: y, stroke: '#e3eaf2' })); var t = svg('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#6b7b8c' }); t.textContent = Math.round(max * g / 4).toLocaleString('en-US'); c.appendChild(t); }
    var pts = [];
    rows.forEach(function (r, i) {
      var x = L + i * bw + 2, hd = (H - B - 10) * Math.max(0, r.deposits) / max, hi = (H - B - 10) * Math.max(0, r.interest) / max;
      c.appendChild(svg('rect', { x: x, y: H - B - hd, width: Math.max(1, bw - 4), height: hd, fill: '#1E9FE6' }));
      c.appendChild(svg('rect', { x: x, y: H - B - hd - hi, width: Math.max(1, bw - 4), height: hi, fill: '#27ae60' }));
      pts.push((x + (bw - 4) / 2) + ',' + (H - B - (H - B - 10) * r.real / max));
      if (rows.length <= 15 || i % Math.ceil(rows.length / 12) === 0) { var t = svg('text', { x: x + (bw - 4) / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#6b7b8c' }); t.textContent = r.year; c.appendChild(t); }
    });
    c.appendChild(svg('polyline', { points: pts.join(' '), fill: 'none', stroke: '#e67e22', 'stroke-width': 2.5 }));
    if (lastB && lastB.rows.length) { var bp = []; lastB.rows.forEach(function (r, i) { if (i >= rows.length) return; bp.push((L + i * bw + 2 + (bw - 4) / 2) + ',' + Math.max(4, H - B - (H - B - 10) * r.balance / max)); }); c.appendChild(svg('polyline', { points: bp.join(' '), fill: 'none', stroke: '#8e44ad', 'stroke-width': 2, 'stroke-dasharray': '6 4' })); }
  }
  function calc() {
    var o = opts(), r = C.grow(o); last = r; var keep = { extras: extras }; IDS.forEach(function (k) { keep[k] = $(k).value; }); try { localStorage.setItem('compound-calc', JSON.stringify(keep)); } catch (e) {}
    var ob = Object.assign({}, o, { rate: +$('bRate').value || 0, monthly: Math.max(0, +$('bMonthly').value || 0), years: Math.min(60, Math.max(1, Math.round(+$('bYears').value || 1))) }); lastB = C.grow(ob);
    var big = $('big'); big.textContent = '';
    var items = [['Final balance', r.final], ['You put in', r.deposits], ['Interest earned', r.interest], ['Worth in today\'s money', r.real]]; if (o.fee) items.push(['Fees paid', r.fees]); if (o.tax) items.push(['After tax on gains', r.afterTax]);
    items.forEach(function (x) { var d = document.createElement('div'), b = document.createElement('b'); d.textContent = x[0]; b.textContent = F(x[1]); d.appendChild(b); big.appendChild(d); });
    var d = C.doubling(o.rate); $('dbl').textContent = d ? 'At ' + o.rate + '% a year, money doubles in about ' + d.exact.toFixed(1) + ' years (rule of 72 says ' + d.rule72.toFixed(1) + ').' + (r.interest > r.deposits ? ' Interest is now more than everything you put in.' : '') : 'With no return, the balance is only what you put in.';
    var tb = $('rows'); tb.textContent = ''; r.rows.forEach(function (x) { var tr = document.createElement('tr'); [x.year, F(x.deposits), F(x.interest), F(x.balance), F(x.real)].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }); tb.appendChild(tr); });
    chart(r.rows);
    var cm = $('cmp'); cm.textContent = ''; [['Your plan', o, r], ['Other plan', ob, lastB]].forEach(function (x) { var d = document.createElement('div'), b = document.createElement('b'); d.textContent = x[0] + ': ' + x[1].rate + '%, ' + F(x[1].monthly) + ' a month, ' + x[1].years + ' years'; b.textContent = F(x[2].final); d.appendChild(b); cm.appendChild(d); }); var df = lastB.final - r.final, dd = document.createElement('p'); dd.textContent = df >= 0 ? 'The other plan ends with ' + F(df) + ' more.' : 'Your plan ends with ' + F(-df) + ' more.'; cm.appendChild(dd);
    var dl = +$('delay').value, w = C.costOfWaiting(o, dl); $('waitOut').textContent = dl >= o.years ? 'Waiting that long leaves no time to grow.' : 'Starting ' + dl + ' years later (same end date) leaves you with ' + F(w.later) + ' instead of ' + F(w.now) + '. Waiting costs about ' + F(w.lost) + '.';
    var wdv = Math.max(0, +$('wd').value || 0), dr = C.drawdown(r.final, wdv, +$('wdRate').value || 0, $('wdInf').checked ? o.inflation : 0), po = C.payout(r.final, +$('wdRate').value || 0, Math.max(1, +$('wdYears').value || 1));
    $('wdOut').textContent = (wdv ? 'Taking ' + F(wdv) + ' a month from ' + F(r.final) + (dr.months == null ? ' never runs out at this return.' : ' lasts about ' + ym(dr.months) + '.') + ' ' : '') + 'To use it up over ' + (+$('wdYears').value || 1) + ' years you could take about ' + F(po) + ' a month.';
    var goal = +$('goal').value || 0, tg = goal > 0 ? C.timeToGoal(o, goal) : null; $('goalTime').textContent = goal > 0 ? (tg == null ? 'With your current saving you would not reach it within 100 years.' : 'With your current saving you reach it in about ' + ym(tg) + '.') : '';
    if (goal > 0) { var need = C.needed(o, goal); $('goalOut').textContent = need === 0 ? 'Your starting amount alone reaches ' + F(goal) + ' in ' + o.years + ' years.' : 'To reach ' + F(goal) + ' in ' + o.years + ' years, save about ' + F(Math.ceil(need)) + ' a month' + (o.step ? ' to start, raised ' + o.step + '% each year' : '') + '.'; } else $('goalOut').textContent = '';
  }
  IDS.forEach(function (k) { $(k).addEventListener('input', calc); $(k).addEventListener('change', calc); });
  $('wdInf').addEventListener('change', calc);
  $('exf').onsubmit = function (e) { e.preventDefault(); var a = +$('exAmt').value, y = Math.round(+$('exYear').value); if (!(a > 0) || !(y >= 1)) return; extras.push({ year: y, amount: a }); extras.sort(function (p, q) { return p.year - q.year; }); $('exAmt').value = ''; renderExtras(); calc(); };
  $('share').onclick = function () { var o = opts(), url = location.href.split('#')[0] + C.encode(o); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { $('smsg').textContent = 'Link copied. It opens with these numbers.'; }, function () { $('smsg').textContent = url; }); };
  $('prt').onclick = function () { window.print(); };
  $('csv').onclick = function () { var lines = ['year,put_in,interest,balance,after_inflation'].concat(last.rows.map(function (x) { return [x.year, x.deposits.toFixed(2), x.interest.toFixed(2), x.balance.toFixed(2), x.real.toFixed(2)].join(','); })); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' })); a.download = 'compound-growth.csv'; document.body.appendChild(a); a.click(); a.remove(); };
  renderExtras(); calc();
})();
