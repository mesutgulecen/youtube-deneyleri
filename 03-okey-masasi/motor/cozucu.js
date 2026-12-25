// Yalnız bot testleri ve ıstakadaki taşların ekranda dizilişi için. Gerçek maçta modellere hiçbir ipucu vermez.
import { RENKLER, okeyMi, yuz, sayi, perCoz } from './kurallar.js';
// Ayrık perlerin en yüksek toplamı. taslar → [[tas..]..]
export function enIyiPerler(s, taslar, deger = p => p.puan) {
  const jok = taslar.filter(t => okeyMi(s, t)), say = new Map();
  for (const t of taslar) if (!okeyMi(s, t)) { const k = yuz(s, t); if (!say.has(k)) say.set(k, []); say.get(k).push(t); }
  const adaylar = [];
  const ekle = ks => { const j = ks.filter(k => !say.has(k)).length; if (j <= jok.length && j < ks.length) for (let m = 0; m < 1 << ks.length; m++) { // m: hangi konum okey
    const z = ks.map((k, i) => (m >> i) & 1); const n = z.reduce((a, b) => a + b, 0);
    if (n > jok.length || n === ks.length || ks.some((k, i) => !z[i] && !say.has(k))) continue;
    adaylar.push({ ks, z, n }); } };
  for (const r of RENKLER) for (let b = 1; b <= 11; b++) for (let L = 3; L <= 5 && b + L - 1 <= 13; L++) ekle(Array.from({ length: L }, (_, i) => r + (b + i)));
  for (let v = 1; v <= 13; v++) { ekle(RENKLER.map(r => r + v)); for (const x of RENKLER) ekle(RENKLER.filter(r => r !== x).map(r => r + v)); }
  for (const a of adaylar) a.p = deger({ puan: a.ks.reduce((t, k) => t + sayi(k), 0), n: a.ks.length });
  const adet = new Map([...say].map(([k, v]) => [k, v.length])), anah = [...say.keys()].sort();
  const ilgili = new Map(anah.map(k => [k, adaylar.filter(a => a.ks.some((x, i) => x === k && !a.z[i]))]));
  const bellek = new Map();
  const coz = (i, j) => {
    while (i < anah.length && !adet.get(anah[i])) i++;
    if (i >= anah.length) return [0, null];
    const an = i + '|' + j + '|' + anah.slice(i).map(k => adet.get(k)).join('');
    if (bellek.has(an)) return bellek.get(an);
    const k = anah[i]; let en;
    adet.set(k, adet.get(k) - 1); { const [p, z] = coz(i, j); en = [p, z]; } adet.set(k, adet.get(k) + 1);
    for (const a of ilgili.get(k)) {
      if (a.n > j || a.ks.some((x, q) => !a.z[q] && !adet.get(x))) continue;
      a.ks.forEach((x, q) => { if (!a.z[q]) adet.set(x, adet.get(x) - 1); });
      const [p, z] = coz(i, j - a.n); if (p + a.p > en[0]) en = [p + a.p, { a, z }];
      a.ks.forEach((x, q) => { if (!a.z[q]) adet.set(x, adet.get(x) + 1); });
    }
    bellek.set(an, en); return en;
  };
  let [puan, z] = coz(0, jok.length); const kalan = new Map([...say].map(([k, v]) => [k, [...v]])), jk = [...jok], perler = [];
  for (; z; z = z.z) perler.push(z.a.ks.map((k, i) => (z.a.z[i] ? jk.shift() : kalan.get(k).shift())));
  return { puan, perler };
}
export function ciftler(s, taslar) {
  const g = new Map(), c = [], jok = [], tek = [];
  for (const t of taslar) { if (okeyMi(s, t)) { jok.push(t); continue; } const k = yuz(s, t); if (g.has(k)) { c.push([g.get(k), t]); g.delete(k); } else g.set(k, t); }
  tek.push(...g.values()); while (jok.length && tek.length) c.push([tek.shift(), jok.shift()]);
  return c;
}
