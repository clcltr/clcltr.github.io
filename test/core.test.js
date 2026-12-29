import test from 'node:test';
import assert from 'node:assert/strict';
import { F, parse, show, fixed, add, cmp, round } from '../fraction.js';
import * as c from '../core.js';
const p = parse, s = (f) => show(f).text, m = (f) => fixed(f, 2);

test('decimals stay exact', () => { assert.equal(s(add(p('0.1'), p('0.2'))), '0.3'); assert.deepEqual(show(add(p('1.1'), p('2.2'))), { text: '3.3', exact: true }); });
test('reads common ways to type a number', () => {
  for (const [t, v] of [['1,234.50', '1,234.5'], ['$12', '12'], ['-£3', '−3'], ['15%', '15'], ['.5', '0.5'], ['5.', '5'], ['+7', '7'], ['−2', '−2'], ['007', '7'], ['-0.0', '0']]) assert.equal(s(p(t)), v);
  for (const t of ['', '.', '-', 'abc', '1e5', '1.2.3', '12,34', '1,5', '1 2', '1'.repeat(31)]) assert.throws(() => p(t), Error, t);
  assert.throws(() => p('1,5'), /point for decimals/);
});
test('rounding is half away from zero', () => { assert.equal(m(p('1.005')), '1.01'); assert.equal(m(p('-1.005')), '−1.01'); assert.equal(m(p('-0.001')), '0.00'); assert.equal(fixed(p('2.5'), 0), '3'); assert.equal(m(p('1234567.1')), '1,234,567.10'); });
test('display keeps whole digits, small values and says when it rounds', () => {
  assert.deepEqual(show(F(1, 3)), { text: '0.3333333333', exact: false }); assert.equal(s(p('123456789012345')), '123,456,789,012,345'); assert.equal(s(p('0.00000012')), '0.00000012'); assert.equal(s(F(100)), '100');
});
test('three percentage forms', () => {
  assert.equal(s(c.percentOf(p('15'), p('80'))), '12'); assert.equal(s(c.percentOf(p('7'), p('0.07'))), '0.0049'); assert.equal(s(c.whatPercent(p('12'), p('80'))), '15'); assert.equal(s(c.percentChange(p('80'), p('100'))), '25'); assert.equal(s(c.percentChange(p('-50'), p('-25'))), '50');
  assert.throws(() => c.whatPercent(p('1'), p('0')), /zero/); assert.throws(() => c.percentChange(p('0'), p('5')), /zero/);
});
test('discount pays and saves add up to the price', () => { const d = c.discount(p('19.99'), p('15')); assert.equal(m(d.pay), '16.99'); assert.equal(m(d.saved), '3.00'); assert.equal(m(c.discount(p('5'), p('100')).pay), '0.00'); assert.throws(() => c.discount(p('5'), p('101'))); });
test('split shares always add up to the total', () => {
  for (const [b, t, n] of [['100', '0', '3'], ['47.35', '18', '4'], ['0.01', '0', '7'], ['999.99', '12.5', '13']]) {
    const r = c.tipSplit(p(b), p(t), p(n)); let sum = F(0); for (let i = 0; i < r.people; i++) sum = add(sum, i < r.extra ? r.high : r.share); assert.equal(cmp(sum, r.total), 0);
  }
  assert.throws(() => c.tipSplit(p('1'), p('1'), p('2.5')), /whole/); assert.throws(() => c.tipSplit(p('1'), p('1'), p('0')));
});
test('unit conversions match their definitions', () => {
  for (const [v, a, b, r] of [['1', 'mi', 'km', '1.609344'], ['212', 'F', 'C', '100'], ['-40', 'C', 'F', '−40'], ['0', 'K', 'F', '−459.67'], ['1', 'lb', 'g', '453.59237'], ['1', 'st', 'lb', '14'], ['1', 'usgal', 'cup', '16'], ['1', 'usgal', 'usfloz', '128'], ['1', 'cup', 'tbsp', '16'], ['1', 'tbsp', 'tsp', '3'], ['1', 'ukgal', 'ukpt', '8'], ['1', 'ukpt', 'ukfloz', '20'], ['1', 'ac', 'ft2', '43,560'], ['1', 'mi2', 'ac', '640'], ['36', 'kmh', 'ms', '10'], ['1', 'kn', 'kmh', '1.852'], ['1', 'GiB', 'MiB', '1,024'], ['1', 'lb', 'oz', '16']]) assert.equal(s(c.convert(p(v), a, b)), r, `${v} ${a} to ${b}`);
  assert.throws(() => c.convert(p('1'), 'km', 'kg'), /same kind/); assert.throws(() => c.convert(p('-300'), 'C', 'F'), /absolute zero/); assert.throws(() => c.convert(p('-1'), 'm', 'km'), /negative/);
});
test('every unit converts to every other and back exactly', () => { for (const k in c.KINDS) for (const a in c.KINDS[k]) for (const b in c.KINDS[k]) assert.equal(cmp(c.convert(c.convert(p('12.5'), a, b), b, a), p('12.5')), 0); });
test('date differences handle leap days, month ends and order', () => {
  const d = (a, b) => c.dateDiff(c.parseDate(a), c.parseDate(b)), pick = ({ total, years, months, days }) => [total, years, months, days];
  assert.deepEqual(pick(d('2024-02-28', '2024-03-01')), [2, 0, 0, 2]); assert.deepEqual(pick(d('2024-01-31', '2024-02-29')), [29, 0, 1, 0]); assert.deepEqual(pick(d('2024-02-29', '2025-02-28')), [365, 1, 0, 0]); assert.deepEqual(pick(d('2020-05-10', '2026-04-09')), [2160, 5, 10, 30]); assert.deepEqual(pick(d('2025-01-01', '2025-01-01')), [0, 0, 0, 0]);
  assert.equal(d('2025-02-01', '2025-01-01').back, true); assert.throws(() => c.parseDate('2025-02-30'), /real date/); assert.throws(() => c.parseDate(''), /Enter/);
});
test('adding days crosses years and clock changes', () => { const a = (t, n) => c.iso(c.addDays(c.parseDate(t), p(n))); assert.equal(a('2024-12-31', '60'), '2025-03-01'); assert.equal(a('2025-03-01', '-1'), '2025-02-28'); assert.throws(() => a('2025-01-01', '1.5'), /whole/); assert.throws(() => a('9999-12-31', '1'), /outside/); });
test('loan payments match the standard formula', () => {
  const l = c.loan(p('200000'), p('6'), p('30')); assert.equal(m(l.payment), '1,199.10'); assert.equal(l.months, 360);
  const i = 0.06 / 12, f = 200000 * i / (1 - (1 + i) ** -360); assert.ok(Math.abs(Number(l.total.n) / Number(l.total.d) - f * 360) < 0.01);
  const z = c.loan(p('1200'), p('0'), p('1')); assert.equal(m(z.payment), '100.00'); assert.equal(m(z.interest), '0.00');
  assert.throws(() => c.loan(p('1'), p('5'), p('0.1')), /whole months/); assert.throws(() => c.loan(p('0'), p('5'), p('1'))); assert.equal(cmp(round(l.payment, 2), l.payment), 0);
});
