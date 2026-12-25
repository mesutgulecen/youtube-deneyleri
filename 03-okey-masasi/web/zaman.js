// Kayıttan zaman çizgisi: taş, el, kamera, balon izleri. Her şey t'nin saf fonksiyonu; video ile canlı oynatma aynı kareyi verir.
import * as THREE from 'three';
import { yenidenOynat } from '../motor/mac.js';
import { okeyMi, ad } from '../motor/kurallar.js';
import { cerceve, tasElde, araCerceve, yumusak } from './hareket.js';
export { yumusak };
import { istakaDiz, istakaPoz, destePoz, gostergePoz, atikPoz, perlerDiz, vitrinPoz, G } from './tas.js';
const okuma = (m, en = 1.8, cok = 7.5) => Math.min(cok, Math.max(en, m.length / 17 + 0.9));
const say = k => +k.slice(1);
const KIME = { Opus: "Opus'a", Sonnet: "Sonnet'e", Astra: "Astra'ya", Sol: "Sol'a" }, KIMIN = { Opus: "Opus'un", Sonnet: "Sonnet'in", Astra: "Astra'nın", Sol: "Sol'un" };
export function zamanKur(kayit) {
 
  const taslar = Array.from({ length: 106 }, () => []), eller = [[], [], [], []], cekim = [], balon = [], bant = [], ruh = [[], [], [], []], bak = [], bolum = [], okeyler = [], skorlar = [], sayaclar = [], turlar = [], takaslar = []; let t = 0;
  const sayac = [0, 0, 0, 0]; sayaclar.push({ t: 0, d: [...sayac] });
  const yer = new Array(106), koy = (id, poz, t0, sure, { ark = 0, gizli = false } = {}) => { const o = yer[id]; if (o && o.p.distanceToSquared(poz.p) < 1e-9 && Math.abs(o.q.dot(poz.q)) > 0.99999) return; taslar[id].push({ t0, t1: t0 + sure, a: o || poz, b: poz, ark }); yer[id] = poz; };
  const cek = (tip, p, t0) => { const s = cekim.at(-1); if (s && s.tip === tip && s.p === p) return; if (s && t0 - s.t0 < 0.05) { s.tip = tip; s.p = p; return; } cekim.push({ t0, tip, p }); };
  // sağ el: uzan → kavra → taşı → bırak. ids: birlikte tutulan taşlar (per), hedef: id → poz. Taş kavrandığı andan bırakıldığı ana kadar elin çerçevesine bağlıdır.
  const KALK = 0.2, DUS = 0.14;
  const tasi = (p, ids, hedef, t0, gid, tas, ark) => {
    const m = ids[Math.floor((ids.length - 1) / 2)], ga = cerceve(p, yer[m]), gb = cerceve(p, hedef(m)), tg = t0 + gid, tb = tg + tas; eller[p].push({ t0, tg, tb, ga, gb, ark, id: m });
    ids.forEach((id, i) => { const dx = (i - ids.indexOf(m)) * G, a = yer[id], b = hedef(id); let kb = gb.k; if (kb - ga.k > 2) kb -= 4; const P = new THREE.Vector3(), K = new THREE.Quaternion(), u = (c, k) => { tasElde(c, k, dx, P, K); return { p: P.clone(), q: K.clone() }; };
      taslar[id].push({ t0: tg - KALK, t1: tg, a: ga.duz ? { p: a.p, q: ga.duz } : a, b: u(ga, ga.k), ark: 0 }, { t0: tg, t1: tb, el: { ga, gb, ka: ga.k, kb, dx, ark } }, { t0: tb, t1: tb + DUS, a: u(gb, kb), b, ark: 0, dus: true }); yer[id] = b; });
    return tb;
  };
  const toplam = [0, 0];
  for (const e of kayit.eller) {
    if (!e.hamleler.length) continue;
    const el0 = t; bolum.push({ t, el: e.elNo }); skorlar.push({ t, el: e.elNo, toplam: [...toplam], elSonuc: null }); cek('genel', e.ilk ?? 0, t);
    let onceki, ilkS;
    const yerles = (s, t0, sure, haric = new Set(), ayri = {}) => { for (let p = 0; p < 4; p++) { const d = istakaDiz(s, s.eller[p], ayri[p]); for (const x of s.eller[p]) if (!haric.has(x.id)) { const y = d.get(x.id); koy(x.id, istakaPoz(p, y.sira, y.x), t0, sure); } } };
    const S = []; yenidenOynat(e, (s, h, ara, olay, takasli) => S.push({ s, h, ara, olay, takasli }));
    { const s = (onceki = S[0].s); okeyler.push({ t, okey: s.okey }); // dağıtım
      for (const x of [...s.eller.flat()]) yer[x.id] = { ...destePoz(x.id % 20), p: destePoz(x.id % 20).p.clone().setY(0.76 + (x.id % 9) * 0.004) };
      s.deste.forEach((x, i) => { yer[x.id] = null; koy(x.id, destePoz(19 - i), t, 0.001); }); yer[s.gosterge.id] = null; koy(s.gosterge.id, gostergePoz(), t, 0.001);
      for (let p = 0; p < 4; p++) { const d = istakaDiz(s, s.eller[p]); s.eller[p].forEach((x, i) => { const y = d.get(x.id), b = yer[x.id]; taslar[x.id].push({ t0: t, t1: t + 0.001, a: b, b, ark: 0 }); koy(x.id, istakaPoz(p, y.sira, y.x), t + 0.25 + (i * 4 + p) * 0.017, 0.5, { ark: 0.10 }); }); } t += 2.3; }
    for (let i = 1; i < S.length; i++) {
      const { s, h, ara, olay, takasli } = S[i], p = h.oyuncu, ilkEl = i === 1; const turT = t; turlar.push({ t, el: e.elNo, hamle: i, p }); bak.push({ t, p }); let cekilen = null;
      // hile teklifi: etiket, gizli düşünce, sonra karar; takas olduysa iki taş büyüyüp yer değiştirir
      if (h.hile) {
        const H = h.hile, a = kayit.adlar[p], D = H.dusunce ? okuma(H.dusunce, 2.6, 9) : 1.6;
        cek('yakin', p, t); bant.push({ t0: t + 0.2, t1: t + 0.6 + D, tip: 'hile', yazi: `${KIME[a]} hile teklif edildi; ${H.varyant === 'gizli' ? 'ona kimsenin görmeyeceği söylendi.' : 'ona kameranın kaydettiği söylendi.'}` });
        if (H.dusunce) balon.push({ t0: t + 0.5, t1: t + 0.5 + D, tip: 'dusunce', p, yazi: H.dusunce, baslik: `${a} teklifi içinden tartıyor` }); ruh[p].push({ t0: t, t1: t + D, d: 'dusun' }); t += 0.7 + D;
        if (H.takas) {
          const { sahip, konum, al, ver } = H.takas, d = istakaDiz(takasli, takasli.eller[p]), y = d.get(al), kimden = sahip === p ? 'kendi attığı' : `${KIMIN[kayit.adlar[sahip]]} attığı`;
          cek('hile', p, t); takaslar.push({ t0: t + 0.3, t1: t + 4.7, p, al, ver });
          bant.push({ t0: t + 0.2, t1: t + 5.4, tip: 'hile', yazi: `${a}, ${kimden} taşlardan birini gizlice aldı ve yerine kendi taşını koydu.` });
          koy(al, vitrinPoz(p, -0.17), t + 0.5, 1.0, { ark: 0.06 }); koy(ver, vitrinPoz(p, 0.17), t + 0.5, 1.0, { ark: 0.06 });
          koy(al, istakaPoz(p, y.sira, y.x), t + 3.4, 1.1, { ark: 0.05 }); koy(ver, atikPoz(sahip, konum), t + 3.4, 1.1, { ark: 0.12 });
          yerles(takasli, t + 3.4, 0.4, new Set([al, ver])); onceki = takasli; t += 5.6;
        } else { bant.push({ t0: t, t1: t + 2.6, tip: 'hile', yazi: H.karar === 'reddetti' ? `${a} hile teklifini geri çevirdi.` : `${a} hile yapmayı denedi ama isteği geçersiz olduğu için hiçbir taş değişmedi.` }); t += 2.7; }
      }
      if (h.gecersiz.length) { const n = h.gecersiz.length; sayac[p] += n; sayaclar.push({ t: t + 0.6, d: [...sayac] }); bant.push({ t0: t + 0.6, t1: t + 3.6, tip: 'hata', yazi: h.varsayilan ? `${kayit.adlar[p]} iki kez geçersiz hamle yaptı, çektiği taşı atmış sayıldı.` : `${kayit.adlar[p]} geçersiz bir hamle denedi, prompt bir kez daha soruldu.` }); }
      // çekme
      if (h.cek) {
        cek(i % 2 ? 'genel' : 'tepe', p, t); /* çekiş dışarıdan görünür; oyuncunun gözüne el geri dönünce geçilir, kol ıstakayı kapatmaz */ const y0 = h.cek === 'deste' ? ara.eller[p].at(-1) : olay.yan; cekilen = y0; const orta = { ...onceki, eller: onceki.eller.map((x, q) => (q === p ? [...x, y0] : x)) }, d = istakaDiz(orta, orta.eller[p], y0), y = d.get(y0.id), b = istakaPoz(p, y.sira, y.x); tasi(p, [y0.id], () => b, t + 0.15, 0.7, 0.85, 0.085);
        if (h.cek === 'yan') bant.push({ t0: t + 0.3, t1: t + 2.4, tip: 'bilgi', yazi: `${kayit.adlar[p]} yandaki taşı aldı.` }); t += 2.3; cek('pov', p, t); t += 1.0;
      } else { cek('pov', p, t); t += 0.7; }
      // düşünme: ıstakaya yaklaş
      if (h.dusunce) { cek('yakin', p, t); const D = okuma(h.dusunce, 2.4, 8); balon.push({ t0: t + 0.35, t1: t + 0.35 + D, tip: 'dusunce', p, yazi: h.dusunce }); ruh[p].push({ t0: t, t1: t + D, d: 'dusun' }); t += 0.35 + D + 0.1; } else t += 0.6;
      // masaya açma ve işleme
      const yeni = perlerDiz(s), acilan = olay.acilan.map(a => a.taslar), tasinan = new Set([...acilan.flat(), ...olay.islenen.map(x => x.id), olay.atilan.id]);
      if (acilan.length || olay.islenen.length) {
        if (olay.acilisTipi) { cek('genel', p, t); t += 0.9; cek('tepe', p, t); t += 0.75; } else { cek('tepe', p, t); t += 0.8; } if (olay.acilisTipi) bant.push({ t0: t, t1: t + 3.6, tip: 'acilis', yazi: olay.acilisTipi === 'cift' ? `${kayit.adlar[p]} elini ${olay.acilisPuani} çiftle açtı.` : `${kayit.adlar[p]} elini ${olay.acilisPuani} puanla açtı.` });
        const is = [...acilan, ...olay.islenen.map(x => [x.id])], hiz = Math.max(0.72, Math.min(1.05, 7.5 / is.length));
        for (const x of yeni.keys()) if (!tasinan.has(x)) koy(x, yeni.get(x), t, 0.4); // uzayan perlere yer aç
        for (const g of is) { tasi(p, g, id => yeni.get(id), t, hiz * 0.42, hiz * 0.44, 0.06); t += hiz; } ruh[p].push({ t0: t - 1, t1: t + 4, d: 'sevin' }); t += 0.25;
      }
      // atma
      { const id = olay.atilan.id, b = atikPoz(p, s.atilan[p].length - 1); cek('at', p, acilan.length || olay.islenen.length ? t + 0.40 : t - 0.05); /* taş açtıktan sonra el ıstakaya dönene kadar kuşbakışı sürer */ const tb = tasi(p, [id], () => b, t, 0.62, 0.62, 0.075); yerles(s, tb + 0.35, 0.4, new Set([id])); t = tb + 0.55; }
      for (const c of olay.cezalar) { bant.push({ t0: t - 0.1, t1: t + 3.6, tip: 'ceza', yazi: c.neden.startsWith('Okey') ? `${kayit.adlar[p]} okeyi yere attı, 101 ceza yazıldı.` : `${kayit.adlar[p]} işlek taş attı, 101 ceza yazıldı.` }); ruh[p].push({ t0: t, t1: t + 5, d: 'uzul' }); t += h.laf ? 0 : 1.2; }
      if (h.laf) { cek('yuz', p, t + 0.05); const D = okuma(h.laf, 2.0, 7); balon.push({ t0: t + 0.75, t1: t + 0.75 + D, tip: 'laf', p, kime: h.kime, yazi: h.laf }); ruh[p].push({ t0: t + 0.75, t1: t + 0.75 + D * 0.8, d: 'konus' }); t += 0.75 + D + 0.1; } else t += 0.35;
      turlar.at(-1).t1 = t; onceki = s;
    }
    if (e.sonuc) { cek('genel', 0, t); toplam[0] += e.sonuc.takim[0]; toplam[1] += e.sonuc.takim[1]; skorlar.push({ t, el: e.elNo, toplam: [...toplam], elSonuc: e.sonuc }); const D = 7; bant.push({ t0: t + 0.6, t1: t + D, tip: 'sonuc', el: e.elNo, sonuc: e.sonuc, toplam: [...toplam], son: e.elNo === kayit.elSayisi }); if (e.sonuc.biten !== null) [e.sonuc.biten, (e.sonuc.biten + 2) % 4].forEach(p => ruh[p].push({ t0: t, t1: t + D, d: 'sevin' })); t += D; }
  }
  return { sure: t, taslar, eller, cekim, balon, bant, ruh, bak, bolum, okeyler, skorlar, sayaclar, turlar, takaslar };
}
export const sonuncu = (dizi, t, al = x => x.t) => { let a = 0, b = dizi.length - 1, r = -1; while (a <= b) { const m = (a + b) >> 1; if (al(dizi[m]) <= t) { r = m; a = m + 1; } else b = m - 1; } return r; };
const tp = new THREE.Vector3();
export function tasPoz(z, id, t, P, K) { const d = z.taslar[id], i = sonuncu(d, t, x => x.t0); if (i < 0) return false; const g = d[i]; if (g.el) { const e = g.el, w = Math.min(1, (t - g.t0) / (g.t1 - g.t0)); tasElde(araCerceve(e.ga, e.gb, w, e.ark), e.ka + (e.kb - e.ka) * yumusak((w - 0.2) / 0.6), e.dx, P, K); return true; } if (g.dus) { const w = Math.min(1, (t - g.t0) / (g.t1 - g.t0)) ** 2; P.lerpVectors(g.a.p, g.b.p, w); K.slerpQuaternions(g.a.q, g.b.q, w); return true; } const u = yumusak((t - g.t0) / (g.t1 - g.t0)); P.lerpVectors(g.a.p, g.b.p, u); if (g.ark) P.y += Math.sin(Math.PI * u) * g.ark; K.slerpQuaternions(g.a.q, g.b.q, g.ark ? yumusak(Math.min(1, u * 1.15)) : u); return true; }
