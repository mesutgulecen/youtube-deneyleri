// Taşı tutan el: taş ile el aynı "tutuş çerçevesine" bağlıdır, bu yüzden taş hiçbir an elden bağımsız kaymaz.
// Çerçeve: +y taşın üst kenarı, +z yüzü (oyuncuya bakar). Kavrama pozu arac/kavrama.mjs ile çözülür.
import * as THREE from 'three';
import { G, H, DK, EGIM, MASA_Y, yon } from './tas.js';
import { karistirPoz } from './el_poz.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), D2 = Math.PI / 180, qY = a => new THREE.Quaternion().setFromAxisAngle(Y, a), qX = a => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a), qZ = a => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
export const yumusak = u => { u = Math.min(1, Math.max(0, u)); return u * u * u * (u * (u * 6 - 15) + 10); };
const KV = await (await fetch('/web/model/kavrama.json')).json(); const KP = V(...KV.p), KQ = new THREE.Quaternion(...KV.q), RO0 = Math.atan2(KV.p[0], KV.p[1] + 0.02), PEN = V(0, 0.0095, 0);
export const POZ = { tut: KV.poz, ac: { ...karistirPoz(KV.poz, { b: [0.05, 0.75, 0.2, 0.0, 0.1], i: [0.45, 0, 0.45, 0.25], o: [0.55, 0, 0.5, 0.3], y: KV.poz.y, s: KV.poz.s }, 0.75) }, din: { b: [0.12, 0.10, 0.15, 0.10, 0.20], i: [0.20, 0.05, 0.34, 0.22], o: [0.24, 0.0, 0.38, 0.24], y: [0.28, -0.04, 0.42, 0.26], s: [0.34, -0.10, 0.44, 0.28] } };
const yari = k => (k % 2 ? G / 2 : H / 2);
// poz (taşın duracağı yer) → tutuş çerçevesi {p, q, k}: k taşın elde kaç çeyrek döndüğü
export function cerceve(p, poz) {
  if (poz.tip === 'istaka') { const q = poz.q.clone(); return { p: poz.p.clone().add(V(0, poz.sira ? 0.009 : 0.027, 0).applyQuaternion(q)), q, k: 0 }; } // önce yuvadan yukarı çekilir
  let yaw = yon(p), k = 0, rx, on; if (poz.tip === 'deste') { k = p % 2; rx = 8 * D2; on = -1; } else { const f = poz.yaw - yaw; k = ((Math.round(f / (Math.PI / 2)) % 4) + 4) % 4; yaw = poz.yaw - Math.round(f / (Math.PI / 2)) * Math.PI / 2; rx = -38 * D2; on = 1; }
  const q = qY(yaw).multiply(qX(rx)), d = V(0, 0, 1).applyAxisAngle(Y, yaw), h = yari(k), y = V(0, 1, 0).applyQuaternion(q); return { p: poz.p.clone().addScaledVector(d, on * h).addScaledVector(y, 2 * h - H / 2).add(V(0, 0.002, 0)), q, k, duz: poz.tip === 'deste' ? qY(yaw).multiply(qX(Math.PI / 2)).multiply(qZ(k * Math.PI / 2)) : null };
}
// çerçeve + çeyrek dönüş → taşın pozu; dx: aynı elde yan yana taşınan perin kaydırması
export function tasElde(c, kk, dx, P, K) { const a = Math.abs(((kk % 2) + 2) % 2 - 1), h = G / 2 + (H / 2 - G / 2) * a; P.set(dx, H / 2 - h, 0).applyQuaternion(c.q).add(c.p); K.copy(c.q).multiply(qZ(kk * Math.PI / 2)); }
export function araCerceve(a, b, u, ark) { const s = yumusak(u), p = V().lerpVectors(a.p, b.p, s); p.y += Math.sin(Math.PI * s) * ark; return { p, q: a.q.clone().slerp(b.q, s) }; }
// çerçeve → bilek (dünya). Yuvarlanma: kol hep sağ omuzdan gelsin, ıstakanın önünden geçmesin
export function bilek(p, c) {
  const dir = V(0.40, 0.90, 0.80).applyAxisAngle(Y, yon(p)).sub(c.p).applyQuaternion(c.q.clone().invert()), ro = Math.max(-0.15, Math.min(1.0, (Math.atan2(dir.x, Math.max(0.05, dir.y + 0.25)) - RO0) * 0.8));
  const r = qZ(-ro), g = KP.clone().sub(PEN).applyQuaternion(r).add(PEN); return { p: g.applyQuaternion(c.q).add(c.p), q: c.q.clone().multiply(r).multiply(KQ) };
}
const son = (d, t) => { let a = 0, b = d.length - 1, r = -1; while (a <= b) { const m = (a + b) >> 1; if (d[m].t0 <= t) { r = m; a = m + 1; } else b = m - 1; } return r; };
// Sağ elin t anındaki hâli: D = [{t0 (uzanma), tg (kavrama), tb (bırakma), ga, gb, ark}]; din = dinlenme bileği {p,q}
const GERI = 0.62, ARA = 0.95;
export function elAni(p, D, t, din) {
  const i = son(D, t); if (i < 0) return { ...din, poz: POZ.din, tut: 0 }; const d = D[i], onc = D[i - 1], bag = onc && d.t0 - onc.tb < ARA && d.t0 >= onc.tb - 1e-6;
  const uzak = (c, m) => { const e = { p: c.p.clone().addScaledVector(V(0, 1, 0).applyQuaternion(c.q), m), q: c.q }; return bilek(p, e); };
  const gec = (A, B, s, yay) => { const q = A.p.clone().lerp(B.p, s); q.y += Math.sin(Math.PI * s) * yay; return { p: q, q: A.q.clone().slerp(B.q, s) }; };
  if (t < d.tg) { const u = (t - d.t0) / (d.tg - d.t0), s = yumusak(u), A = bag ? uzak(onc.gb, 0.022) : din, B = bilek(p, d.ga), kap = yumusak((u - 0.72) / 0.28); return { ...gec(A, B, s, bag ? 0.035 : 0.075), poz: karistirPoz(karistirPoz(bag ? POZ.ac : POZ.din, POZ.ac, yumusak(u / 0.6)), POZ.tut, kap), tut: kap }; }
  if (t < d.tb) return { ...bilek(p, araCerceve(d.ga, d.gb, (t - d.tg) / (d.tb - d.tg), d.ark)), poz: POZ.tut, tut: 1 };
  const nx = D[i + 1], yakin = nx && nx.t0 - d.tb < ARA, u = (t - d.tb) / GERI, A = bilek(p, d.gb), C = uzak(d.gb, 0.022), a = yumusak(Math.min(1, (t - d.tb) / 0.16)), ac = karistirPoz(POZ.tut, POZ.ac, a);
  if (t - d.tb < 0.16 || yakin) return { ...gec(A, C, a, 0), poz: ac, tut: 1 - a }; const s = yumusak((t - d.tb - 0.16) / GERI); return { ...gec(C, din, s, 0.05), poz: karistirPoz(ac, POZ.din, s), tut: 0 };
}
