// İşaretli uzaklık alanından pürüzsüz ağ (naive surface nets) + yardımcılar. Bedenler, eller ve kasketler bununla yontulur.
import * as THREE from 'three';
export const yum = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const yumMax = (a, b, k) => -yum(-a, -b, k);
export const elips = (x, y, z, c, r) => { const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2]; const k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / r[0], py / r[1], pz / r[2]); return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r); };
export const kapsul = (x, y, z, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1))); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); };
export const kutu = (x, y, z, c, h, r = 0) => { const qx = Math.abs(x - c[0]) - h[0] + r, qy = Math.abs(y - c[1]) - h[1] + r, qz = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };

export function ag(f, min, max, h, olcek = 0.3, uv = 'silindir') {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), I = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) V[I(x, y, z)] = f(min[0] + x * h, min[1] + y * h, min[2] + z * h);
  const no = new Int32Array(nx * ny * nz).fill(-1), pos = [], ind = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const d = []; let m = 0; for (let i = 0; i < 8; i++) { const v = V[I(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]; d.push(v); if (v < 0) m |= 1 << i; }
    if (m === 0 || m === 255) continue;
    let s = 0, px = 0, py = 0, pz = 0;
    for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { const j = i | b; if ((d[i] < 0) !== (d[j] < 0)) { const t = d[i] / (d[i] - d[j]); px += (i & 1) + (b === 1 ? t : 0); py += ((i >> 1) & 1) + (b === 2 ? t : 0); pz += (i >> 2) + (b === 4 ? t : 0); s++; } }
    no[I(x, y, z)] = pos.length / 3; pos.push(min[0] + (x + px / s) * h, min[1] + (y + py / s) * h, min[2] + (z + pz / s) * h);
  }
  const dort = (a, b, c, d, ters) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; ters ? ind.push(a, c, b, a, d, c) : ind.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const o = V[I(x, y, z)] < 0;
    if (o !== V[I(x + 1, y, z)] < 0) dort(no[I(x, y - 1, z - 1)], no[I(x, y, z - 1)], no[I(x, y, z)], no[I(x, y - 1, z)], !o);
    if (o !== V[I(x, y + 1, z)] < 0) dort(no[I(x - 1, y, z - 1)], no[I(x - 1, y, z)], no[I(x, y, z)], no[I(x, y, z - 1)], !o);
    if (o !== V[I(x, y, z + 1)] < 0) dort(no[I(x - 1, y - 1, z)], no[I(x, y - 1, z)], no[I(x, y, z)], no[I(x - 1, y, z)], !o);
  }
  const nor = [], UV = [], e = h * 0.6;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], L = Math.hypot(...g) || 1; nor.push(g[0] / L, g[1] / L, g[2] / L);
    if (uv === 'silindir') UV.push((Math.atan2(x, -z) * 0.16) / olcek, y / olcek); else { const r = Math.hypot(x, z) || 1e-6, q = r + Math.max(0, 0.13 - y) * 0.9; UV.push((x / r) * q / olcek, (z / r) * q / olcek); }
  }
  if (uv === 'silindir') { // arkadaki dikişte dokunun ezilmemesi için köşeleri çoğalt
    const tur = (Math.PI * 2 * 0.16) / olcek, es = new Map();
    for (let i = 0; i < ind.length; i += 3) { const u = [0, 1, 2].map(k => UV[ind[i + k] * 2]); if (Math.max(...u) - Math.min(...u) > tur / 2) for (let k = 0; k < 3; k++) if (u[k] < 0) { const a = ind[i + k]; if (!es.has(a)) { es.set(a, pos.length / 3); pos.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]); nor.push(nor[a * 3], nor[a * 3 + 1], nor[a * 3 + 2]); UV.push(UV[a * 2] + tur, UV[a * 2 + 1]); } ind[i + k] = es.get(a); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(ind); return g;
}
