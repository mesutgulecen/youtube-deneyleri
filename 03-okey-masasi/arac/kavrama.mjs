#!/usr/bin/env node
// Kavrama pozunu çözer: başparmak ucu taşın yüzünde, işaret ve orta parmak arkasında; parmaklar taşın içine girmez. Sonuç web/model/kavrama.json
// node arac/kavrama.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { iskelet, pozUygula, qv, qc, qt, qe } from '../web/el_poz.js';
import { rastgele } from '../motor/kurallar.js';
const j = JSON.parse(readFileSync('web/model/el.json')), b = readFileSync('web/model/el.bin'), n = j.n, F = (o, k) => new Float32Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + k * 4)); const pos = F(0, n * 3), nor = F(n * 12, n * 3), sw = F(n * 32, n * 4), si = new Uint16Array(b.buffer.slice(b.byteOffset + n * 48, b.byteOffset + n * 56));
const sk = iskelet(j), G = 0.0296, H = 0.042, DK = 0.0099, r = rastgele('kavrama');
// örnek köşeler ve parmak pedleri
const V3 = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], N3 = i => [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]], dt = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], ana = i => { let m = 0; for (let k = 1; k < 4; k++) if (sw[i * 4 + k] > sw[i * 4 + m]) m = k; return si[i * 4 + m]; };
const ped = (km, s) => { const k = sk.k[km], tn = qv(k.q, [0, 0, -1]), av = qv(k.q, [0, -1, 0]), m = k.p.map((x, i) => x + tn[i] * k.uc * s); let en = -1, ei = 0; for (let i = 0; i < n; i++) { const p = V3(i), d = p.map((x, q) => x - m[q]), a = dt(d, av), yan = Math.hypot(...d.map((x, q) => x - av[q] * a)); if (a > 0 && a < 0.02 && yan < 0.0025 && a > en) { en = a; ei = i; } } return ei; };
const pedler = [ped(4, 0.52), ped(7, 0.55), ped(10, 0.55)]; const orn = []; for (let i = 0; i < n; i++) { const a = ana(i); if (a >= 2 ? i % 9 === 0 : i % 30 === 0) orn.push(i); }
const Q = new Float64Array(sk.k.length * 4);
export function deri(P) { // kemik matrisleri → köşe
  pozUygula(sk, P, Q, null); const wq = [], wp = []; const hes = i => { if (wq[i]) return; const k = sk.k[i], q = [Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]]; if (k.ana < 0) { wq[i] = q; wp[i] = k.yp; } else { hes(k.ana); wq[i] = qc(wq[k.ana], q); const v = qv(wq[k.ana], k.yp); wp[i] = v.map((x, c) => x + wp[k.ana][c]); } }; sk.k.forEach((_, i) => hes(i));
  const fq = sk.k.map((k, i) => qc(wq[i], qt(k.q))), fp = sk.k.map((k, i) => { const v = qv(fq[i], k.p); return wp[i].map((x, c) => x - v[c]); });
  return (i, yon = false) => { const o = [0, 0, 0], v = yon ? N3(i) : V3(i); for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w < 0.01) continue; const c = si[i * 4 + k], a = qv(fq[c], v); for (let m = 0; m < 3; m++) o[m] += w * (a[m] + (yon ? 0 : fp[c][m])); } return o; };
}
// değişkenler: b5 i4 o4 y3 s3 + elin taş eksenindeki yeri (3) ve dönüşü (3: Euler vektörü, başlangıca göre)
const cozP = x => ({ b: x.slice(0, 5), i: x.slice(5, 9), o: x.slice(9, 13), y: [x[13], 0.02, x[14], x[15]], s: [x[16], 0.06, x[17], x[18]] });
const RAHAT = [0.35, 0.35, 0.25, 0.15, 0.3, 0.75, 0, 0.65, 0.35, 0.85, 0, 0.75, 0.4, 0.95, 0.85, 0.45, 1.05, 0.9, 0.45], AR = [0.25, 0.35, 0.3, 0.3, 0.4, 0.4, 0.08, 0.4, 0.25, 0.4, 0.08, 0.4, 0.25, 0.3, 0.3, 0.2, 0.3, 0.3, 0.2], ALT = [-0.3, -0.6, -0.8, -0.3, -0.3, -0.1, -0.2, 0, 0, -0.1, -0.2, 0, 0, 0, 0, 0, 0, 0, 0], UST = [1, 1.1, 1.1, 0.9, 1.1, 1.4, 0.2, 1.6, 0.9, 1.4, 0.2, 1.6, 0.9, 1.5, 1.6, 0.9, 1.5, 1.6, 0.9];
const vq = v => { const a = Math.hypot(...v) || 1e-9; return qe(v.map(x => x / a), a); };
// taş ekseni: +y üst kenar, +z yüz (oyuncuya bakar). El: parmaklar aşağı-ileri; bilek üstte ve oyuncu tarafında
const Q0 = (() => { const z = [0.3, 0.42, 0.86], l = Math.hypot(...z), Z = z.map(x => x / l), y0 = [0, 0.9, -0.45], d = dt(y0, Z), yy = y0.map((x, i) => x - Z[i] * d), ly = Math.hypot(...yy), Y = yy.map(x => x / ly), X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]]; const m = [X, Y, Z], t = X[0] + Y[1] + Z[2], s = 0.5 / Math.sqrt(t + 1); return [(Y[2] - Z[1]) * s, (Z[0] - X[2]) * s, (X[1] - Y[0]) * s, 0.25 / s]; })();
function kayip(x, ayr) {
  const P = cozP(x), D = deri(P), q = qc(vq(x.slice(22, 25)), Q0), yer = x.slice(19, 22), T = i => qv(q, D(i)).map((c, k) => c + yer[k]), TN = i => qv(q, D(i, true)); let k = 0;
  const hed = [[0.0, 0.0105, DK / 2], [-0.0062, 0.0085, -DK / 2], [0.0100, 0.0095, -DK / 2]], yn = [[0, 0, -1], [0, 0, 1], [0, 0, 1]], ag = [[0.5, 0.35, 1], [0.6, 0.4, 1], [0.4, 0.3, 1]]; const ay = [];
  pedler.forEach((p, i) => { const v = T(p), m = TN(p); ay.push([v.map(z => +(z * 1000).toFixed(1)), +dt(m, yn[i]).toFixed(2)]); for (let c = 0; c < 3; c++) k += ((v[c] - hed[i][c]) / 0.001) ** 2 * ag[i][c] * 0.6; k += (1 - dt(m, yn[i])) * 60; });
  let gir = 0, top = 0; for (const i of orn) { const v = T(i), a = G / 2 - Math.abs(v[0]), c = H / 2 - Math.abs(v[1]), d = DK / 2 - Math.abs(v[2]); const m = Math.min(a, c, d); if (m > 0) { gir = Math.max(gir, m); top += Math.max(0, m - 0.0006) ** 2 * 4e6; } if (v[1] < -0.012 && Math.abs(v[2]) < 0.03) top += ((-0.012 - v[1]) * 1000) ** 2 * 0.15; } k += top; // parmak taşın alt kenarına inmesin (masa/ıstaka payı)
  for (let i = 0; i < 19; i++) { k += ((x[i] - RAHAT[i]) / AR[i]) ** 2 * 0.8; if (x[i] < ALT[i]) k += ((ALT[i] - x[i]) * 30) ** 2; if (x[i] > UST[i]) k += ((x[i] - UST[i]) * 30) ** 2; } for (let i = 22; i < 25; i++) k += (x[i] / 0.35) ** 2 * 1.5;
  return ayr ? { k, ay, gir: gir * 1000 } : k;
}
const g01 = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
let en = null; for (let d = 0; d < 6; d++) { // (1+λ) evrim, uyarlanan adım
  let x = [...RAHAT, 0.04, 0.08, 0.135, 0, 0, 0].map((v, i) => v + g01() * (i < 19 ? 0.1 : i < 22 ? 0.004 : 0.08)), k = kayip(x), s = 0.5; const olc = [...AR, 0.012, 0.012, 0.012, 0.25, 0.25, 0.25];
  for (let i = 0; i < 26000; i++) { const y = [...x], hep = r() < 0.4; y.forEach((_, c) => { if (hep || r() < 0.18) y[c] += g01() * olc[c] * s; }); const kk = kayip(y); if (kk < k) { x = y; k = kk; s = Math.min(1, s * 1.35); } else s = Math.max(0.0008, s * 0.93 ** (1 / 1.2) ** 0.5); }
  console.log(d, k.toFixed(2)); if (!en || k < en.k) en = { x, k };
}
const a = kayip(en.x, true); console.log('ped (mm, yön uyumu):', JSON.stringify(a.ay), 'en derin giriş mm', a.gir.toFixed(2), 'kayıp', a.k.toFixed(1));
const yv = v => v.map(z => +z.toFixed(5)); writeFileSync('web/model/kavrama.json', JSON.stringify({ poz: Object.fromEntries(Object.entries(cozP(en.x)).map(([k, v]) => [k, yv(v)])), p: yv(en.x.slice(19, 22)), q: yv(qc(vq(en.x.slice(22, 25)), Q0)) }));
