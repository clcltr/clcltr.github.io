// Exact fractions with BigInt, so 0.1 + 0.2 is 0.3. No DOM access.
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; };
export function F(n, d = 1n) { n = BigInt(n); d = BigInt(d); if (d === 0n) throw new Error("You can't divide by zero."); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; }
export const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => F(a.n * b.n, a.d * b.d);
export const div = (a, b) => F(a.n * b.d, a.d * b.n);
export const cmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const neg = (a) => ({ n: -a.n, d: a.d });
export const abs = (a) => a.n < 0n ? neg(a) : a;
export const pow = (a, k) => ({ n: a.n ** BigInt(k), d: a.d ** BigInt(k) });
export const ZERO = F(0), HUNDRED = F(100);

// Reads what people type: 1,234.50, $12, 15%, .5, -3. Refuses anything ambiguous.
export function parse(text, name = 'the number') {
  const s = String(text).trim().replace(/\u2212/g, '-').replace(/^([-+]?)\s*[$£€¥]\s*/, '$1').replace(/\s*%$/, '');
  if (!s) throw new Error(`Enter ${name}.`);
  if (s.length > 30) throw new Error(`Keep ${name} under 30 characters.`);
  const m = /^([-+]?)(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || !(m[2] || m[3])) throw new Error(/^[-+]?\d+,\d+$/.test(s) ? `Use a point for decimals in ${name}, such as 1.5.` : `Check ${name}. It should look like 1234.56.`);
  const frac = m[3] ?? '';
  return F(BigInt((m[1] === '-' ? '-' : '') + (m[2].replace(/,/g, '') + frac || '0')), 10n ** BigInt(frac.length));
}
// Rounds half away from zero, which is the rule most people expect.
export function round(a, places) { const k = 10n ** BigInt(places), t = abs(a), q = (2n * t.n * k + t.d) / (2n * t.d); return F(a.n < 0n ? -q : q, k); }
const group = (s) => s.replace(/\B(?=(\d{3})+$)/g, ',');
export function fixed(a, places) {
  const r = round(a, places), v = abs(r), s = (v.n * 10n ** BigInt(places) / v.d).toString().padStart(places + 1, '0');
  return (r.n < 0n ? '−' : '') + group(places ? s.slice(0, -places) : s) + (places ? '.' + s.slice(-places) : '');
}
// Up to 10 significant digits, never rounding whole digits away. Says whether anything was dropped.
export function show(a, sig = 10) {
  const v = abs(a); let places;
  if (v.n === 0n) return { text: '0', exact: true };
  if (v.n >= v.d) places = Math.max(0, sig - (v.n / v.d).toString().length);
  else { let z = 0, t = v.n * 10n; while (t < v.d) { t *= 10n; z++; } places = z + sig; }
  const r = round(a, places), s = fixed(r, places);
  return { text: places ? s.replace(/\.?0+$/, '') : s, exact: cmp(r, a) === 0 };
}
