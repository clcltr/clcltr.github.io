// Each calculator takes parsed values and returns exact fractions or whole cents. No DOM access.
import { F, add, sub, mul, div, cmp, pow, round, ZERO, HUNDRED } from './fraction.js';
const need = (ok, message) => { if (!ok) throw new Error(message); };
const LIMIT = F(10n ** 15n);

export const percentOf = (p, x) => div(mul(p, x), HUNDRED);
export function whatPercent(a, b) { need(b.n !== 0n, "There's no percentage of zero."); return mul(div(a, b), HUNDRED); }
export function percentChange(a, b) { need(a.n !== 0n, "A change from zero has no percentage."); return mul(div(sub(b, a), a.n < 0n ? F(-a.n, a.d) : a), HUNDRED); }
export function discount(price, off) {
  need(cmp(price, ZERO) >= 0, "The price can't be negative."); need(cmp(off, ZERO) >= 0 && cmp(off, HUNDRED) <= 0, 'The discount should be from 0 to 100%.');
  const p = round(price, 2), pay = round(mul(p, div(sub(HUNDRED, off), HUNDRED)), 2); return { pay, saved: sub(p, pay) };
}
// Splits to the cent. Some people pay one cent more so the shares add up exactly.
export function tipSplit(bill, pct, people) {
  need(cmp(bill, ZERO) >= 0, "The bill can't be negative."); need(cmp(bill, LIMIT) <= 0, 'That bill is too large.'); need(cmp(pct, ZERO) >= 0 && cmp(pct, F(1000)) <= 0, 'The tip should be from 0 to 1000%.');
  need(people.d === 1n && people.n >= 1n && people.n <= 1000n, 'People should be a whole number from 1 to 1000.');
  const b = round(bill, 2), tip = round(percentOf(pct, b), 2), total = add(b, tip), cents = mul(total, HUNDRED).n, low = cents / people.n, extra = cents % people.n;
  return { tip, total, share: F(low, 100n), extra: Number(extra), high: F(low + 1n, 100n), people: Number(people.n) };
}

// Factors are exact by definition, as decimal strings in the base unit of each kind.
const U = (name, factor, offset) => ({ name, factor: dec(factor), offset: offset ?? ZERO });
function dec(s) { const [n, d] = s.split('/'), [i, f = ''] = n.split('.'); return F(BigInt(i + f), 10n ** BigInt(f.length) * BigInt(d ?? 1)); }
export const KINDS = {
  Length: { mm: U('millimetres', '0.001'), cm: U('centimetres', '0.01'), m: U('metres', '1'), km: U('kilometres', '1000'), in: U('inches', '0.0254'), ft: U('feet', '0.3048'), yd: U('yards', '0.9144'), mi: U('miles', '1609.344'), nmi: U('nautical miles', '1852') },
  Weight: { mg: U('milligrams', '0.000001'), g: U('grams', '0.001'), kg: U('kilograms', '1'), t: U('tonnes', '1000'), oz: U('ounces', '0.028349523125'), lb: U('pounds', '0.45359237'), st: U('stone', '6.35029318') },
  Temperature: { C: U('°C', '1'), F: U('°F', '5/9', F(-32)), K: U('kelvin', '1', F(-27315, 100)) },
  Volume: { ml: U('millilitres', '0.001'), l: U('litres', '1'), tsp: U('US teaspoons', '0.00492892159375'), tbsp: U('US tablespoons', '0.01478676478125'), usfloz: U('US fluid ounces', '0.0295735295625'), cup: U('US cups', '0.2365882365'), uspt: U('US pints', '0.473176473'), usgal: U('US gallons', '3.785411784'), ukfloz: U('UK fluid ounces', '0.0284130625'), ukpt: U('UK pints', '0.56826125'), ukgal: U('UK gallons', '4.54609') },
  Area: { cm2: U('square centimetres', '0.0001'), m2: U('square metres', '1'), ha: U('hectares', '10000'), km2: U('square kilometres', '1000000'), in2: U('square inches', '0.00064516'), ft2: U('square feet', '0.09290304'), ac: U('acres', '4046.8564224'), mi2: U('square miles', '2589988.110336') },
  Speed: { ms: U('metres per second', '1'), kmh: U('km per hour', '5/18'), mph: U('miles per hour', '0.44704'), kn: U('knots', '1852/3600') },
  Data: { B: U('bytes', '1'), kB: U('kilobytes (1000)', '1000'), MB: U('megabytes (1000²)', '1000000'), GB: U('gigabytes (1000³)', '1000000000'), TB: U('terabytes (1000⁴)', '1000000000000'), KiB: U('kibibytes (1024)', '1024'), MiB: U('mebibytes (1024²)', '1048576'), GiB: U('gibibytes (1024³)', '1073741824'), TiB: U('tebibytes (1024⁴)', '1099511627776') },
};
export const kindOf = (u) => Object.keys(KINDS).find((k) => Object.hasOwn(KINDS[k], u));
export function convert(v, from, to) {
  const k = kindOf(from); need(k, 'Pick a unit to convert from.'); need(kindOf(to) === k, 'Pick two units of the same kind.');
  const a = KINDS[k][from], b = KINDS[k][to], base = mul(add(v, a.offset), a.factor);
  if (k === 'Temperature') need(cmp(base, F(-27315, 100)) >= 0, 'That is below absolute zero.'); else need(cmp(v, ZERO) >= 0, `${k} can't be negative.`);
  return sub(div(base, b.factor), b.offset);
}

// Calendar dates in UTC, so clock changes never shift a day.
const DAY = 86400000;
export function parseDate(s, name = 'the date') {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); need(m, `Enter ${name}.`);
  const t = Date.UTC(+m[1], m[2] - 1, +m[3]); need(+m[1] >= 1600 && new Date(t).toISOString().slice(0, 10) === s, `Check ${name}. Use a real date from the year 1600 on.`); return t;
}
export const iso = (t) => new Date(t).toISOString().slice(0, 10);
function addMonths(t, n) { const d = new Date(t), day = d.getUTCDate(), m = d.getUTCFullYear() * 12 + d.getUTCMonth() + n, last = new Date(Date.UTC(Math.floor(m / 12), m % 12 + 1, 0)).getUTCDate(); return Date.UTC(Math.floor(m / 12), m % 12, Math.min(day, last)); }
export function dateDiff(a, b) {
  const back = b < a, [s, e] = back ? [b, a] : [a, b], x = new Date(s), y = new Date(e);
  let months = (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + y.getUTCMonth() - x.getUTCMonth(); if (addMonths(s, months) > e) months--;
  const total = (e - s) / DAY; return { total, back, years: Math.floor(months / 12), months: months % 12, days: (e - addMonths(s, months)) / DAY, weeks: Math.floor(total / 7), extra: total % 7 };
}
export function addDays(t, n) {
  need(n.d === 1n && n.n >= -1000000n && n.n <= 1000000n, 'Days should be a whole number up to 1,000,000.');
  const r = t + Number(n.n) * DAY; need(r >= Date.UTC(1600, 0, 1) && r <= Date.UTC(9999, 11, 31), 'That date is outside the years 1600 to 9999.'); return r;
}

// Fixed rate, equal monthly payments, interest charged monthly at rate / 12.
export function loan(amount, rate, years) {
  need(cmp(amount, ZERO) > 0 && cmp(amount, LIMIT) <= 0, 'The amount should be more than zero.'); need(cmp(rate, ZERO) >= 0 && cmp(rate, HUNDRED) <= 0, 'The yearly rate should be from 0 to 100%.');
  const m = mul(years, F(12)); need(m.d === 1n && m.n >= 1n && m.n <= 600n, 'The term should be whole months, up to 50 years. Half a year is 0.5.');
  const p = round(amount, 2), i = div(rate, F(1200)); let pay;
  if (i.n === 0n) pay = div(p, m); else { const q = pow(add(F(1), i), Number(m.n)); pay = div(mul(mul(p, i), q), sub(q, F(1))); }
  const payment = round(pay, 2), total = round(mul(pay, m), 2); return { months: Number(m.n), payment, total, interest: sub(total, p) };
}
