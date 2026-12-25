// Okey taşları, ıstaka ve masadaki yerleşim (metre). Yerel eksen: +z oyuncuya, +x oyuncunun sağına.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { enIyiPerler, ciftler } from '../motor/cozucu.js';
import { okeyMi, yuz, sayi } from '../motor/kurallar.js';
export const G = 0.0304, H = 0.042, DK = 0.0102, MASA_Y = 0.74, EGIM = (22 * Math.PI) / 180;
const RENK = { K: '#c4141c', M: '#174a9c', S: '#17171a', A: '#cc6d00' };
function yuzDokusu(k) {
  const c = document.createElement('canvas'); c.width = 240; c.height = 336; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  if (k === 'F') { // sahte okey: dört yapraklı süs (harf yok)
    x.fillStyle = '#1f7a45'; for (let i = 0; i < 4; i++) { x.save(); x.translate(120, 150); x.rotate((i * Math.PI) / 2); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-70, -30, -52, -112, 0, -78); x.bezierCurveTo(52, -112, 70, -30, 0, 0); x.fill(); x.restore(); }
    x.strokeStyle = '#1f7a45'; x.lineWidth = 12; x.beginPath(); x.moveTo(120, 150); x.quadraticCurveTo(128, 240, 158, 290); x.stroke();
  } else {
    const r = RENK[k[0]], s = k.slice(1); x.fillStyle = r; x.font = `700 ${s.length > 1 ? 176 : 196}px "Arial Rounded MT Bold","Avenir Next",Arial`; x.save(); x.translate(120, 196); if (s.length > 1) x.scale(0.9, 1); x.fillText(s, 0, 0); x.restore();
    x.strokeStyle = r; x.lineWidth = 9; x.beginPath(); x.arc(120, 266, 25, 0, 7); x.stroke(); x.beginPath(); x.arc(120, 266, 10, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
export function taslariKur(tumu) {
  const govde = new RoundedBoxGeometry(G - 0.0008, H, DK - 0.0003, 5, 0.0026), on = new THREE.PlaneGeometry(0.0262, 0.0367), kenar = new THREE.PlaneGeometry(0.0284, 0.0406);
  const fil = new THREE.MeshPhysicalMaterial({ color: '#cbbc98', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  const cc = document.createElement('canvas'); cc.width = 142; cc.height = 203; const q = cc.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 9; q.beginPath(); q.roundRect(8, 8, 126, 187, 18); q.stroke();
  const altin = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cc), transparent: true, color: '#e0a21c', metalness: 0.5, roughness: 0.35, emissive: '#a86a00', emissiveIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -3 });
  const mat = {}, izMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cc), transparent: true, color: '#ff2fa8', toneMapped: false });
  return tumu.map(t => {
    const g = new THREE.Group(), a = new THREE.Mesh(govde, fil); a.castShadow = a.receiveShadow = true;
    mat[t.k] ??= new THREE.MeshBasicMaterial({ map: yuzDokusu(t.k), color: '#f0f0f0', transparent: true, /* boya ışıktan bağımsız: yatık taşta solmaz, ıstakada kararmaz; kırmızı, turuncu, mavi ve siyah her açıdan ayrılır */ polygonOffset: true, polygonOffsetFactor: -2 });
    const iz = new THREE.Mesh(kenar, izMat); iz.scale.set(1.3, 1.22, 1); iz.position.z = DK / 2 + 0.0002; iz.visible = false; g.add(iz); // gizli takas vurgusu
    const b = new THREE.Mesh(on, mat[t.k]), k = new THREE.Mesh(kenar, altin); b.position.z = k.position.z = DK / 2 + 0.0001; b.receiveShadow = true; k.visible = false; g.add(a, b, k); g.userData = { t, kenar: k, iz }; return g;
  });
}
// ---- pozlar: {p:Vector3, q:Quaternion} dünya ekseninde ----
const Y = new THREE.Vector3(0, 1, 0), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
export const yon = p => (p * Math.PI) / 2;
export const dunya = (p, x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(Y, yon(p));
const poz = (p, x, y, z, rx, ry = 0) => ({ p: dunya(p, x, y, z), q: Q(rx, yon(p) + ry, 0), tip: 'yatik', yaw: yon(p) + ry }); // tip: elin taşı nasıl tutacağını belirler (hareket.js)
const c = Math.cos(EGIM), s = Math.sin(EGIM);
export const SIRA = [{ z: 0.440, y: MASA_Y + 0.016 }, { z: 0.4085, y: MASA_Y + 0.062 }]; // 0: alt sıra, 1: üst sıra
export const istakaPoz = (p, sira, x) => { const b = SIRA[sira]; return { ...poz(p, x, b.y + c * H / 2 - s * DK / 2, b.z - s * H / 2 - c * DK / 2, -EGIM), tip: 'istaka', sira }; };
export const destePoz = (i) => { const sut = Math.floor(i / 5), kat = i % 5; return { p: new THREE.Vector3((sut - 1.5) * 0.0325, MASA_Y + DK * (kat + 0.5), -0.026), q: Q(Math.PI / 2, 0, 0), tip: 'deste' }; };
export const gostergePoz = () => ({ p: new THREE.Vector3(0, MASA_Y + DK / 2, 0.036), q: Q(-Math.PI / 2, 0, 0) });
export const atikPoz = (p, i) => poz(p, 0.335 + ((i * 7) % 3 - 1) * 0.0012, MASA_Y + DK * (i + 0.5), 0.452 + ((i * 5) % 3 - 1) * 0.0012, -Math.PI / 2, (((i * 37) % 11) - 5) * 0.022);
// Gizli takas sırasında taşın masanın üstünde yüzü yukarı durduğu yer
export const vitrinPoz = (p, x) => ({ ...poz(p, x, MASA_Y + 0.26, 0.04, -Math.PI / 2), tip: 'vitrin' });
// Istaka dizilişi (yalnız görüntü): bütün perler, çiftler, sonra renk ve sayı sırası
export function istakaDiz(s, el, ayri = null) {
  const kalan = el.filter(t => t !== ayri), { perler } = enIyiPerler(s, kalan, p => p.n * 10 + p.puan / 10); const alinan = new Set(perler.flat());
  const cift = ciftler(s, kalan.filter(t => !alinan.has(t) && !okeyMi(s, t))); cift.flat().forEach(t => alinan.add(t));
  const tek = kalan.filter(t => !alinan.has(t)).sort((a, b) => okeyMi(s, a) - okeyMi(s, b) || yuz(s, a)[0].localeCompare(yuz(s, b)[0]) || sayi(yuz(s, a)) - sayi(yuz(s, b)) || a.id - b.id);
  const bl = [...perler, ...cift, ...tek.map(t => [t])], KAP = 15.6;
  for (const bosluk of [0.45, 0.2, 0]) {
    const sir = [[], []], dolu = [0, 0]; let ok = true;
    for (const b of bl) { const tekli = b.length === 1, r = dolu[1] + b.length + (tekli ? 0 : bosluk) <= KAP && !sir[0].length ? 1 : 0; if (dolu[r] + b.length > KAP - (r === 0 && ayri ? 1.4 : 0)) { ok = false; break; } const son = sir[r].at(-1); if (son && !(son.tekli && tekli)) dolu[r] += bosluk; sir[r].push({ b, x: dolu[r], tekli }); dolu[r] += b.length; }
    if (!ok && bosluk) continue;
    const yer = new Map(); sir.forEach((S, r) => S.forEach(({ b, x }) => b.forEach((t, i) => yer.set(t.id, { sira: r, x: (x + i + 0.5 - KAP / 2) * G })))); if (ayri) yer.set(ayri.id, { sira: 0, x: (KAP / 2 - 0.5) * G }); return yer;
  }
}
// Masadaki perlerin yeri: her oyuncuya kendi önünde, birbirine değmeyen fırıldak biçimli bölge
export function perlerDiz(s) {
  const yer = new Map();
  for (let p = 0; p < 4; p++) { let x = -0.36, sat = 0; for (const m of s.masa.filter(m => m.sahip === p)) { const w = m.taslar.length * G; if (x + w > 0.086) { x = -0.36; sat++; } m.taslar.forEach((t, i) => yer.set(t.id, poz(p, x + (i + 0.5) * G, MASA_Y + DK / 2, 0.114 + sat * 0.0455, -Math.PI / 2))); x += w + 0.012; } }
  return yer;
}
export function istakaKur(mat) {
  const nok = [[0.462, 0], [0.462, 0.022], [0.455, 0.024], [0.449, 0.021], [0.4405, 0.0155], [0.4308, 0.0118], [0.4165, 0.0470], [0.4148, 0.0685], [0.4105, 0.0685], [0.4085, 0.0612], [0.3988, 0.0577], [0.3925, 0.0735], [0.3870, 0.0735], [0.3700, 0]];
  const sh = new THREE.Shape(nok.map(([z, y]) => new THREE.Vector2(-z, y))), U = 0.5, g = new THREE.ExtrudeGeometry(sh, { depth: U, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2 });
  g.rotateY(Math.PI / 2); g.translate(-U / 2, MASA_Y + 0.0012, 0); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
