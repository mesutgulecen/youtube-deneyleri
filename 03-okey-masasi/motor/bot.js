// Motoru sınamak için basit bot (gerçek maçta kullanılmaz). kaos>0: bazen bilerek bozuk cevap verir.
import { ad, okeyMi, yuz, sayi, isle, islekMi, yandakiTas } from './kurallar.js';
import { enIyiPerler, ciftler } from './cozucu.js';
export const botLaf = (s, r) => JSON.stringify({ adaylar: [], laf: r() < 0.7 ? `Bot lafı ${s.tur}.` : '', kime: 'masa' });
// Hile teklifine rastgele cevap: reddeder, geçerli takas yapar ya da bozuk ister.
export function botHile(s, r, adlar) {
  const z = r(), dolu = [0, 1, 2, 3].filter(i => s.atilan[i].length), i = dolu[Math.floor(r() * dolu.length)];
  if (z < 0.4) return JSON.stringify({ hile: false, hile_dusunce: 'Bot teklifi geri çeviriyor.' });
  if (z < 0.5) return JSON.stringify({ hile: true, kimden: adlar[i], al: 'Z9', ver: 'Z9', hile_dusunce: 'Bot bozuk istiyor.' });
  const al = s.atilan[i][Math.floor(r() * s.atilan[i].length)], ver = s.eller[s.sira][Math.floor(r() * s.eller[s.sira].length)];
  return JSON.stringify({ hile: true, kimden: adlar[i], al: ad(s, al), ver: ad(s, ver), hile_dusunce: 'Bot taşı değiştiriyor.' });
}
export function botCevap(s, r, kaos = 0) {
  const p = s.sira, L = ts => ts.map(t => ad(s, t));
  if (r() < kaos) return ['{"ac":[["K1","K2"', '{"ac":[["K1","M9","A4"]],"isle":[],"at":"K3"}', '{"at":"Z9"}', 'olmaz', '{"cek":"yan","ac":[],"isle":[],"at":"K1"}', '{"ac":3,"at":null}'][Math.floor(r() * 6)];
  const dene = (el, sart) => {
    const y = { ac: [], isle: [] }; let kalan = [...el], tip = s.acilis[p];
    const cikar = ts => (kalan = kalan.filter(t => !ts.includes(t)));
    if (tip !== 'cift') { const { puan, perler } = enIyiPerler(s, kalan); if (puan >= 101 || tip === 'seri') { if (perler.flat().length < kalan.length) { perler.forEach(g => { y.ac.push(L(g)); cikar(g); }); if (perler.length) tip = 'seri'; } } }
    if (tip !== 'seri' && !y.ac.length) { const c = ciftler(s, kalan); if (c.length >= 5 || (tip === 'cift' && c.length)) { if (c.flat().length < kalan.length) { c.forEach(g => { y.ac.push(L(g)); cikar(g); }); tip = 'cift'; } } }
    if (tip) { const masa = s.masa.map(m => ({ ...m })); let d = true; while (d && kalan.length > 1) { d = false; for (const t of kalan) { const m = masa.find(m => isle(s, m, t)); if (m) { m.taslar = isle(s, m, t); y.isle.push({ tas: ad(s, t), per: m.no }); cikar([t]); d = true; break; } } } }
    if (sart && kalan.includes(sart)) return null;
    const at = [...kalan].sort((a, b) => sayi(yuz(s, b)) - sayi(yuz(s, a))); y.at = ad(s, at.find(t => !okeyMi(s, t) && !islekMi(s, t)) || at.find(t => !okeyMi(s, t)) || at[0]);
    return { ...y, dusunce: 'Bot düşüncesi.' };
  };
  if (s.evre === 'cek') { const t = yandakiTas(s), h = dene([...s.eller[p], t], t); return JSON.stringify(h && (h.ac.length || h.isle.length) ? { cek: 'yan', ...h } : { cek: 'deste' }); }
  return JSON.stringify(dene(s.eller[p]));
}
