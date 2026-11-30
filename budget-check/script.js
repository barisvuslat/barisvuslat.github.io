(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };

  const MAX = 9999999;
  const f0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const f2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const field = (raw, name, o) => {
    const s = String(raw).replace(/[\s'’€$£₺]/g, '');
    if (s === '') return { empty: true };
    if (/^[-−–]\d/.test(s)) return { err: name + ': use ' + (o.zero ? '0 or more.' : 'more than 0.') };
    if (o.whole) {
      if (/^\d+[.,]\d*$/.test(s)) return { err: name + ': use a whole number.' };
      if (!/^\d+$/.test(s)) return { err: name + ': use digits only, for example ' + o.ex + '.' };
    } else {
      if (/^[1-9]\d{0,2}[.,]\d{3}$/.test(s) || /^\d[\d.,]*[.,][\d.,]*[.,]\d*$/.test(s))
        return { err: name + ': write it without a thousands separator, for example ' + o.ex + '.' };
      if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return { err: name + ': use digits only, for example ' + o.ex + '.' };
    }
    const v = Number(s.replace(',', '.'));
    if (!o.zero && v <= 0) return { err: name + ': use more than 0.' };
    if (v > o.max) return { err: name + ': use ' + f0.format(o.max) + ' or less.' };
    return { v };
  };
  const monthCheck = (budget, days, day, spent) => {
    const r = [field(budget, 'Budget', { max: MAX, ex: '1500' }), field(days, 'Days in the period', { whole: true, max: 366, ex: '31' }),
      field(day, 'Days finished', { whole: true, max: 366, ex: '12' }), field(spent, 'Spent so far', { zero: true, max: MAX, ex: '510' })];
    if (r[1].v && r[2].v && r[2].v > r[1].v) r[2] = { err: 'Days finished: use ' + r[1].v + ' or less.' };
    const bad = r.map(x => !!(x.err || x.empty)), msg = r.filter(x => x.err).map(x => x.err);
    if (r.some(x => x.empty)) msg.push('Fill in all four boxes. Only the spend can be 0.');
    if (msg.length) return { ok: false, bad, text: msg.join(' ') };
    const [B, D, T, S] = r.map(x => x.v);
    const m = x => (plan >= 100 && Number.isInteger(B) && Number.isInteger(S) ? f0 : f2).format(x);
    const plan = B * T / D, diff = S - m(plan).replace(/,/g, ''), over = S - B, left = D - T, tol = Math.max(plan * 0.005, 0.005);
    let text;
    if (left === 0) {
      text = m(S) === m(B) ? 'The last day is done, on budget: ' + m(S) + ' of ' + m(B) + ' spent.'
        : 'The last day is done, ' + m(Math.abs(over)) + (over < 0 ? ' under budget.' : ' over budget.');
    } else if (over >= 0) {
      const l = left === 1 ? '1 day' : left + ' days';
      text = 'The whole ' + m(B) + ' is spent' + (m(over) === m(0) ? ' with ' + l + ' left.' : ', and ' + m(over) + ' more, with ' + l + ' left.')
        + ' Pause, or raise the budget? Your call.';
    } else {
      const need = f2.format((B - S) / left);
      const rest = left === 1 ? 'spend ' + need + ' on the last day.' : 'spend ' + need + ' a day for the remaining ' + left + ' days.';
      if (m(S) === m(0)) text = 'Nothing is spent yet. The plan by now is ' + m(plan) + '. To use the full ' + m(B) + ', ' + rest;
      else if (Math.abs(S - plan) <= tol + 1e-6) text = 'On plan. To finish on ' + m(B) + ', ' + rest;
      else text = m(Math.abs(diff)) + (diff < 0 ? ' under' : ' over') + ' plan. At this pace the total will be ' + m(S / T * D) + '. '
        + (diff < 0 ? 'To use the full ' : 'To finish on ') + m(B) + ', ' + rest;
    }
    return { ok: true, bad, text, key: 'Spent: ' + m(S) + ' of ' + m(B) + '. Plan by day ' + T + ': ' + m(plan) + '.',
      fill: Math.min(100, S / B * 100), tick: plan / B * 100 };
  };
  const ins = ['m-budget', 'm-days', 'm-day', 'm-spent'].map($), example = ins.map(i => i.defaultValue);
  const calc = () => {
    const r = monthCheck(...ins.map(i => i.value)), edited = ins.some((i, n) => i.value !== example[n]);
    ins.forEach((i, n) => {
      if (r.bad[n]) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'm-result'); }
      else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
    });
    put($('m-result'), r.text);
    $('m-graph').hidden = !r.ok;
    if (r.ok) { $('m-fill').style.width = r.fill + '%'; $('m-tick').style.left = r.tick + '%'; put($('m-key'), r.key); }
    put($('m-tag'), edited ? 'Your numbers' : 'Example numbers');
    $('m-reset').hidden = !edited;
  };
  let wait;
  ins.forEach(i => i.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(calc, 400); }));
  ins.forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(wait); calc(); } }));
  $('m-form').addEventListener('submit', e => e.preventDefault());
  $('m-reset').addEventListener('click', () => { ins.forEach((i, n) => { i.value = example[n]; }); calc(); ins[0].focus(); });

  addEventListener('pageshow', calc);
})();
