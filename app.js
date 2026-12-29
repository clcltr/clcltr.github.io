import { parse, show, fixed } from './fraction.js';
import * as c from './core.js';
const $ = (id) => document.getElementById(id);
const el = (t, text, cls) => { const e = document.createElement(t); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const money = (f) => fixed(f, 2);
const ans = (f, unit = '') => { const r = show(f); return { main: r.text + unit, notes: r.exact ? [] : ['About. Rounded to 10 digits.'] }; };
const plural = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
const longDate = (t) => new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const n = (key, label, value, width = 6) => ({ key, label, value, width, type: 'number' });
const date = (key, label, value) => ({ key, label, value, type: 'date' });

// Each calculator is a sentence. Strings are words, objects are inputs.
const CALCS = [
  { id: 'percent', nav: 'Percentages', title: 'Percentage of a number', say: [n('p', 'the percentage', '15', 4), '% of ', n('x', 'the number', '80')], run: (v) => ans(c.percentOf(v.p, v.x)) },
  { id: 'share', title: 'One number as a percentage of another', say: [n('a', 'the part', '12'), 'as a share of ', n('b', 'the whole', '80')], run: (v) => ans(c.whatPercent(v.a, v.b), '%') },
  { id: 'change', title: 'Percentage change', say: ['from ', n('a', 'the first number', '80'), 'to ', n('b', 'the second number', '100')], run: (v) => { const r = c.percentChange(v.a, v.b), a = ans(r, '%'); return { ...a, main: (r.n > 0n ? '+' : '') + a.main, notes: [r.n > 0n ? 'An increase.' : r.n < 0n ? 'A decrease.' : 'No change.', ...a.notes] }; } },
  { id: 'discount', nav: 'Discount', title: 'Discount', say: ['a price of ', n('x', 'the price', '59.99'), 'with ', n('p', 'the discount', '20', 4), '% off'], run: (v) => { const r = c.discount(v.x, v.p); return { main: money(r.pay), notes: [`You save ${money(r.saved)}.`] }; } },
  { id: 'tip', nav: 'Tip and split', title: 'Tip and split', say: ['a bill of ', n('x', 'the bill', '86.40'), 'plus ', n('p', 'the tip', '18', 4), '% tip, split between ', n('n', 'the number of people', '3', 3)], run: (v) => {
    const r = c.tipSplit(v.x, v.p, v.n), whole = `Tip ${money(r.tip)}, total ${money(r.total)}.`; if (r.people === 1) return { main: money(r.total), notes: [`Tip ${money(r.tip)}.`] };
    return { main: `${money(r.extra ? r.high : r.share)} each`, notes: [whole, ...(r.extra ? [`To match the total exactly, ${r.extra} pay${r.extra === 1 ? 's' : ''} ${money(r.high)} and ${r.people - r.extra} pay${r.people - r.extra === 1 ? 's' : ''} ${money(r.share)}.`] : [])] }; } },
  { id: 'units', nav: 'Units', title: 'Unit conversion', say: [n('x', 'the amount', '26.2'), { key: 'from', label: 'Convert from', type: 'from', value: 'mi' }, 'in ', { key: 'to', label: 'Convert to', type: 'to', value: 'km' }], run: (v) => { const r = ans(c.convert(v.x, v.from, v.to)); return { ...r, notes: [c.KINDS[c.kindOf(v.to)][v.to].name, ...r.notes] }; } },
  { id: 'dates', nav: 'Dates', title: 'Days between two dates', say: ['from ', date('a', 'the first date', today()), 'to ', date('b', 'the second date', `${+today().slice(0, 4) + 1}-01-01`)], run: (v) => {
    const d = c.dateDiff(v.a, v.b), parts = [[d.years, 'year'], [d.months, 'month'], [d.days, 'day']].filter(([x]) => x).map(([x, w]) => plural(x, w)), notes = [];
    if (d.years || d.months) notes.push(`Or ${parts.join(', ')}.`); if (d.weeks) notes.push(`Or ${plural(d.weeks, 'week')}${d.extra ? ` and ${plural(d.extra, 'day')}` : ''}.`);
    if (d.back) notes.push('The second date is earlier.'); if (d.total) notes.push('Add 1 to count both the first and last day.'); return { main: plural(d.total, 'day'), notes }; } },
  { id: 'adddays', title: 'Add days to a date', say: [date('a', 'the date', today()), 'plus ', n('n', 'the days', '90', 5), 'days'], run: (v) => ({ main: longDate(c.addDays(v.a, v.n)), notes: ['Use a minus sign to go back.'] }) },
  { id: 'loan', nav: 'Loan payment', title: 'Loan payment, estimate only', say: ['borrow ', n('x', 'the amount', '12000', 7), 'at ', n('r', 'the yearly rate', '7.5', 4), '% a year, over ', n('y', 'the years', '4', 4), 'years'], run: (v) => {
    const r = c.loan(v.x, v.r, v.y); return { main: `${money(r.payment)} a month`, notes: [`${plural(r.months, 'payment')}. Total about ${money(r.total)}, with ${money(r.interest)} interest.`, 'Assumes a fixed rate, equal monthly payments and no fees. A lender may work it out differently. This is an estimate, not financial advice.'] }; } },
];

const cap = (s) => s[0].toUpperCase() + s.slice(1);
let toastTimer; const toast = (t) => { $('toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2500); };
const hashFor = (calc) => `#${calc.id}?${new URLSearchParams(calc.say.filter((p) => p.key).map((p) => [p.key, p.input.value]))}`;

function fillTo(calc, want) {
  const from = calc.say.find((p) => p.type === 'from').input, to = calc.say.find((p) => p.type === 'to').input, units = c.KINDS[c.kindOf(from.value)], keep = want ?? to.value;
  to.replaceChildren(...Object.entries(units).map(([k, u]) => new Option(u.name, k)));
  to.value = Object.hasOwn(units, keep) ? keep : Object.keys(units).find((k) => k !== from.value);
}
function update(calc, share) {
  const v = {}; let bad = null;
  for (const p of calc.say) if (p.key) {
    p.input.removeAttribute('aria-invalid');
    try { v[p.key] = p.type === 'number' ? parse(p.input.value, p.label) : p.type === 'date' ? c.parseDate(p.input.value, p.label) : p.input.value; } catch (e) { p.input.setAttribute('aria-invalid', 'true'); bad ??= e; }
  }
  try { if (bad) throw bad; const r = calc.run(v), s = el('strong', r.main); if (r.main.length > 18) s.className = 'long'; calc.out.replaceChildren(s, ...r.notes.map((t) => el('p', t))); }
  catch (e) { calc.out.replaceChildren(el('p', e.message, 'err')); }
  if (share) { clearTimeout(update.t); update.t = setTimeout(() => history.replaceState(null, '', hashFor(calc)), 300); }
}
for (const calc of CALCS) {
  const sec = el('section'), h = el('h2'), say = el('div', null, 'say'), link = el('button', 'Copy link'), eq = el('div', '=', 'eq'); let line = null;
  sec.id = calc.id; h.id = calc.id + '-t'; sec.setAttribute('aria-labelledby', h.id); link.type = 'button'; link.setAttribute('aria-label', `Copy link to ${calc.title}`); eq.setAttribute('aria-hidden', 'true'); h.append(calc.title, link);
  for (const p of calc.say) {
    if (typeof p === 'string') { if (/^%/.test(p) && line) { const [a, ...b] = p.split(' '); line.append(a + ' '); if (b.join(' ')) say.append(b.join(' ') + ' '); } else say.append(p.trim() + ' '); continue; }
    line = el('span'); const i = p.input = el(p.type === 'from' || p.type === 'to' ? 'select' : 'input'); i.setAttribute('aria-label', cap(p.label.replace(/^the /, '')));
    if (p.type === 'number') { i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.maxLength = 40; i.style.width = p.width + 'ch'; i.style.width = `calc(${p.width}ch + 20px)`; } else if (p.type === 'date') { i.type = 'date'; i.min = '1600-01-01'; i.max = '9999-12-31'; }
    else if (p.type === 'from') for (const [k, units] of Object.entries(c.KINDS)) { const g = el('optgroup'); g.label = k; g.append(...Object.entries(units).map(([u, d]) => new Option(d.name, u))); i.append(g); }
    if (p.type !== 'to') i.value = p.value; i.oninput = () => { if (p.type === 'from') fillTo(calc); update(calc, true); }; line.append(i, ' '); say.append(line, ' ');
  }
  if (calc.id === 'units') fillTo(calc, 'km');
  calc.out = el('output'); calc.out.setAttribute('aria-live', 'polite'); sec.append(h, say, eq, calc.out); $('calcs').append(sec);
  link.onclick = async () => { const url = location.origin + location.pathname + hashFor(calc); history.replaceState(null, '', url); try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { toast('Copy the link from the address bar.'); } };
  if (calc.nav) { const a = el('a', calc.nav); a.href = '#' + calc.id; $('nav').append(a); }
  update(calc);
}
function route() {
  const [id, query] = location.hash.slice(1).split('?'), calc = CALCS.find((x) => x.id === id); if (!calc || !query) return;
  const q = new URLSearchParams(query);
  for (const p of calc.say) if (p.key && q.has(p.key)) {
    const v = q.get(p.key).slice(0, 40);
    if (p.type === 'from') { if (c.kindOf(v)) { p.input.value = v; fillTo(calc); } } else if (p.type === 'to') fillTo(calc, v); else p.input.value = v;
  }
  update(calc); $(id).scrollIntoView();
}
addEventListener('hashchange', route); route();
