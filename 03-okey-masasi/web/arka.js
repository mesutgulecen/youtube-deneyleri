// Mekânın diğer insanları: ocak başındaki çaycı ve arka masalardaki müşteriler. Oyuna karışmazlar; yalnız arka plandır.
// Gövde ve kafa MakeHuman (CC0) ağından arac/blender/govde_pisir.py Cayci ile pişirildi; hepsi aynı gövdeyi paylaşır, renkleri ve duruşları farklıdır.
import * as THREE from 'three';
import { El, elMalzemesi } from './el.js';
import { POZ } from './hareket.js';
import { kasketAg } from './adam.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export async function basYukle() {
  const j = await (await fetch('/web/model/bas.json')).json(), b = await (await fetch('/web/model/bas.bin')).arrayBuffer(), n = j.n, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, n * 12, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, n * 24, n * 2), 2));
  const t = await new THREE.TextureLoader().loadAsync('/web/model/bas_renk.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; g.computeBoundingBox(); return { g, t, goz: j.goz };
}
// govde: govdeYukle('Cayci'); r: {gomlek, yelek, pant, kasket (renk ya da null), ten, onluk}
export function insan(govde, bas, dok, bardak, r) {
  const kok = new THREE.Group(), M = (g, m, u = kok) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; u.add(x); return x; };
  const kumas = (d, renk, o, ek = {}) => { const k = d.clone(); k.repeat.set(1.7 / o, 1.7 / o); k.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: k, bumpMap: k, bumpScale: 0.6, color: renk, roughness: 0.9, side: THREE.DoubleSide, ...ek }); };
  const deri = elMalzemesi(r.ten), mal = { gomlek: kumas(dok.keten, r.gomlek, 0.07), yelek: kumas(dok.tuvit, r.yelek, 0.24), pantolon: kumas(dok.keten, r.pant, 0.10), boyun: new THREE.MeshStandardMaterial({ color: new THREE.Color(r.ten).multiplyScalar(0.85), roughness: 0.6 }) };
  for (const p of govde.parca) {
    if (r.ayakta && p.ad === 'pantolon') continue; let o = p.bas; const g = new THREE.BufferGeometry(), al = (C, k) => { const a = new C(govde.bin.slice(o, o + p.n * k * C.BYTES_PER_ELEMENT)); o += a.byteLength; return a; };
    g.setAttribute('position', new THREE.BufferAttribute(al(Float32Array, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(al(Float32Array, 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(al(Float32Array, 2), 2)); o += p.n * 4 * 4 + p.n * 4 * 2; g.setIndex(new THREE.BufferAttribute(new Uint32Array(govde.bin.slice(o, o + p.ucgen * 12)), 1)); M(g, mal[p.ad]);
  }
  const kafa = new THREE.Group(), bb = bas.g.boundingBox, bm = bb.getCenter(V()), koyu = new THREE.MeshStandardMaterial({ color: r.kil ?? '#3a3028', roughness: 0.9 }); kafa.position.set(0, bb.min.y + 0.03, bm.z); kok.add(kafa); const ic = new THREE.Group(); ic.position.copy(kafa.position).negate(); kafa.add(ic);
  M(bas.g, new THREE.MeshStandardMaterial({ map: bas.t, color: new THREE.Color(r.ten).lerp(new THREE.Color('#ffffff'), 0.55), roughness: 0.6 }), ic);
  const ak = new THREE.MeshStandardMaterial({ color: '#efe9df', roughness: 0.2 }), si = new THREE.MeshStandardMaterial({ color: '#1c120c', roughness: 0.15 });
  for (const c of bas.goz.filter(g => g.length)) { M(new THREE.SphereGeometry(0.0125, 20, 14), ak, ic).position.set(c[0], c[1], c[2]); M(new THREE.SphereGeometry(0.0062, 16, 10), si, ic).position.set(c[0], c[1], c[2] - 0.0082); }
  if (r.kasket) { const k = M(kasketAg(), kumas(dok.tuvit, r.kasket, 1.7), ic); k.scale.set(0.70, 0.72, 0.80); k.position.set(0, bb.max.y - 0.102, bm.z + 0.006); k.rotation.x = 0.10; }
  if (r.biyik) { const e = bas.goz.filter(g => g.length), y = e[0][1] - 0.060, b = M(new THREE.CapsuleGeometry(0.0068, 0.036, 6, 14), koyu, ic); b.rotation.z = Math.PI / 2; b.scale.z = 0.8; b.position.set(0, y, bb.min.z + 0.016); }
  // eller: sağ elde ince belli bardak, sol el dizde ya da tezgâhta
  for (const [n, s] of [['R', 1], ['L', -1]]) { const [, E, W] = govde.kol[n].map(a => V(...a)), z = V().subVectors(E, W).normalize(), y = (s > 0 ? V(0.75, 0.55, 0.1) : V(0, 1, 0)); y.addScaledVector(z, -y.dot(z)).normalize(); const e = new El(deri, s); e.kok.position.copy(W); e.kok.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); e.poz(s > 0 ? { b: [0.25, 0.55, 0.2, 0.1, 0.2], i: [0.55, 0, 0.75, 0.4], o: [0.65, 0, 0.8, 0.45], y: [0.75, 0, 0.85, 0.5], s: [0.85, 0, 0.9, 0.5] } : POZ.din); kok.add(e.kok); if (s > 0 && r.bardak !== false) { const b = bardak(0, 0, 0, kok, true); b.children.forEach((c, i) => { if (i < 2) c.visible = false; }); b.position.copy(V(-0.045, -0.060, -0.075).applyQuaternion(e.kok.quaternion).add(W)); } }
  if (r.onluk) { const g = new THREE.CylinderGeometry(0.205, 0.215, 0.36, 40, 1, true, Math.PI * 0.55, Math.PI * 0.9); const o = M(g, kumas(dok.keten, r.onluk, 0.4), kok); o.position.set(0, 0.52, 0.76); o.scale.z = 0.86; }
  const faz = r.faz ?? 0; kok.userData.guncelle = t => { kafa.rotation.y = (r.bak ?? 0) + Math.sin(t * 0.23 + faz) * 0.28 + Math.sin(t * 0.71 + faz * 2) * 0.05; kafa.rotation.x = 0.03 * Math.sin(t * 0.5 + faz); kok.position.y = kok.userData.y + Math.sin(t * 1.4 + faz) * 0.0015; };
  return kok;
}
export function yerlestir(kok, x, y, z, donus) { // kok: oturma noktası (0,0,.76) verilen yere gelsin
  kok.rotation.y = donus; const p = V(0, 0, 0.76).applyAxisAngle(V(0, 1, 0), donus); kok.position.set(x - p.x, y, z - p.z); kok.userData.y = y; return kok;
}
