// El iskeleti ve pozları: saf matematik (tarayıcı + Node). Açılar radyan, bağlanma pozuna göre; bükülme + yöndür.
// Poz: { b: [kapanma, açılma, dönme, orta, uç] (başparmak), i, o, y, s: [kök, yan, orta, uç] } → işaret, orta, yüzük, serçe
const nz = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sb = (a, b) => a.map((x, i) => x - b[i]);
export const qc = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qe = (e, a) => { const s = Math.sin(a / 2); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(a / 2)]; }, qt = q => [-q[0], -q[1], -q[2], q[3]];
export const qv = (q, v) => { const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2]; return [ix * w - iw * x - iy * z + iz * y, iy * w - iw * y - iz * x + ix * z, iz * w - iw * z - ix * y + iy * x]; };
const mq = (X, Y, Z) => { // sütunlardan kuaterniyon
  const [a, d, g] = X, [b, e, h] = Y, [c, f, i] = Z, t = a + e + i; let q; if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); q = [(h - f) * s, (c - g) * s, (d - b) * s, 0.25 / s]; } else if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); q = [0.25 * s, (b + d) / s, (c + g) / s, (h - f) / s]; } else if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); q = [(b + d) / s, 0.25 * s, (f + h) / s, (c - g) / s]; } else { const s = 2 * Math.sqrt(1 + i - a - e); q = [(c + g) / s, (f + h) / s, 0.25 * s, (d - b) / s]; } return q; };
const SIRT = { 1: [-0.62, 0.55, -0.1], 2: [-0.12, 1, 0], 3: [0, 1, 0], 4: [0.08, 1, 0], 5: [0.18, 1, 0] };
export function iskelet(j) { // kemik: dünya (bağlanma) p,q ve anaya göre yp,yq. Yerel eksen: -z uca, +y sırta, x bükülme ekseni
  const k = [{ ad: 'kol', ana: 1, p: [0, 0, 0], q: [0, 0, 0, 1] }, { ad: 'el', ana: -1, p: [0, 0, 0], q: [0, 0, 0, 1] }];
  for (let f = 1; f <= 5; f++) { const e = j.eklem['p' + f]; for (let b = 0; b < 3; b++) { const Z = nz(sb(e[b], e[b + 1])); let Y = SIRT[f]; Y = nz(sb(Y, Z.map(x => x * dt(Y, Z)))); const X = cr(Y, Z); k.push({ ad: `p${f}${b + 1}`, ana: b ? k.length - 1 : 1, p: e[b], q: mq(X, Y, Z), uc: Math.hypot(...sb(e[b], e[b + 1])) }); } }
  for (const x of k) { const a = k[x.ana]; if (x.ana < 0) { x.yp = x.p; x.yq = x.q; } else { x.yp = qv(qt(a.q), sb(x.p, a.p)); x.yq = qc(qt(a.q), x.q); } }
  return { k, dirsek: j.dirsek };
}
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
export function pozUygula(sk, P, out, kol) {
  const yaz = (i, q) => { out[i * 4] = q[0]; out[i * 4 + 1] = q[1]; out[i * 4 + 2] = q[2]; out[i * 4 + 3] = q[3]; }; sk.k.forEach((k, i) => yaz(i, k.yq));
  if (kol) yaz(0, kol);
  const [a, b, c, d, e] = P.b; yaz(2, qc(sk.k[2].yq, qc(qe(Y, -b), qc(qe(Z, c), qe(X, -a))))); yaz(3, qc(sk.k[3].yq, qe(X, -d))); yaz(4, qc(sk.k[4].yq, qe(X, -e)));
  [P.i, P.o, P.y, P.s].forEach(([a, b, c, d], n) => { const i = 5 + n * 3; yaz(i, qc(sk.k[i].yq, qc(qe(Y, -b), qe(X, -a)))); yaz(i + 1, qc(sk.k[i + 1].yq, qe(X, -c))); yaz(i + 2, qc(sk.k[i + 2].yq, qe(X, -d))); });
}
export const karistirPoz = (A, B, s) => Object.fromEntries('b i o y s'.split(' ').map(k => [k, A[k].map((x, i) => x + (B[k][i] - x) * s)]));
export const BAG = { b: [0, 0, 0, 0, 0], i: [0, 0, 0, 0], o: [0, 0, 0, 0], y: [0, 0, 0, 0], s: [0, 0, 0, 0] };
