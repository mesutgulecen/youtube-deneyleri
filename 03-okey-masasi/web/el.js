// Rigli insan eli (MakeHuman CC0 ağı, arac/blender/el_pisir.py ile pişirildi). Sağ el: köken bilek, parmaklar -z, el sırtı +y, başparmak -x.
// Bu dosya three.js nesnesi kurar; poz matematiği el_poz.js içindedir (Node'daki çözücüyle ortak).
import * as THREE from 'three';
import { iskelet, pozUygula } from './el_poz.js';
let VER;
export async function elYukle() {
  const j = await (await fetch('/web/model/el.json')).json(), b = await (await fetch('/web/model/el.bin')).arrayBuffer(), n = j.n; let o = 0; const al = (T, k) => { const a = new T(b, o, k); o += a.byteLength; return a; };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(al(Float32Array, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(al(Float32Array, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(al(Float32Array, n * 2), 2)); g.setAttribute('skinWeight', new THREE.BufferAttribute(al(Float32Array, n * 4), 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(al(Uint16Array, n * 4), 4)); g.setIndex(new THREE.BufferAttribute(al(Uint32Array, j.ucgen * 3), 1));
  const L = new THREE.TextureLoader(), t = await Promise.all(['renk', 'normal', 'puruz'].map(a => L.loadAsync(`/web/model/el_${a}.jpg`))); t[0].colorSpace = THREE.SRGBColorSpace; t.forEach(x => (x.anisotropy = 16)); VER = { g, t, sk: iskelet(j) }; return VER;
}
export function elMalzemesi(ten) {
  const m = new THREE.MeshPhysicalMaterial({ color: ten, map: VER.t[0], normalMap: VER.t[1], normalScale: new THREE.Vector2(1, 1), roughnessMap: VER.t[2], roughness: 1, specularIntensity: 0.55, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ff8f70') });
  m.onBeforeCompile = s => { // ışık sınırında deri altı kızarması (ucuz yüzey altı saçılım yaklaşımı)
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void deriIsik( const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r ) { RE_Direct_Physical( l, p, n, v, cn, m, r ); float d = dot( n, l.direction ); vec3 sar = clamp( ( vec3( d ) + vec3( .34, .12, .07 ) ) / ( 1. + vec3( .34, .12, .07 ) ), 0., 1. ) - clamp( d, 0., 1. ); r.directDiffuse += max( sar, 0. ) * l.color * BRDF_Lambert( m.diffuseColor ); }
      #undef RE_Direct
      #define RE_Direct deriIsik`); };
  return m;
}
export class El {
  constructor(mat, taraf) { // taraf: 1 sağ, -1 sol (aynalı)
    const { g, sk } = VER; this.kok = new THREE.Group(); this.kok.scale.x = taraf; this.taraf = taraf; this.kemik = sk.k.map(() => new THREE.Bone()); sk.k.forEach((k, i) => { const b = this.kemik[i]; if (k.ana >= 0) this.kemik[k.ana].add(b); b.position.fromArray(k.yp); b.quaternion.fromArray(k.yq); });
    this.mesh = new THREE.SkinnedMesh(g, mat); this.mesh.add(this.kemik[1]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.kemik)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.kok.add(this.mesh); this.q = new Float64Array(sk.k.length * 4);
  }
  poz(P, kol = null) { pozUygula(VER.sk, P, this.q, kol); this.kemik.forEach((b, i) => b.quaternion.set(this.q[i * 4], this.q[i * 4 + 1], this.q[i * 4 + 2], this.q[i * 4 + 3])); }
}
