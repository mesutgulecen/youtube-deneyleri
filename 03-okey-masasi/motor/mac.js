// Maç döngüsü. Oyuncudan bağımsız: sor(oyuncuNo, sistem, istem, durum) → cagri sonucu. Bütün koltuklara aynı kod işler.
import { dagit, yeniEl, desteden, oyna, yanSorulur, varsayilanHamle, ozet, rastgele, karistir } from './kurallar.js';
import { gorunum, istem, SISTEM, cevapCoz } from './istem.js';
import { MIZAC, LAF_SISTEM, lafSirasi, lafIstem } from './laf.js';
import { HILE_SISTEM, hilePlani, hileSirasi, hileIstem, hileCevabi, takasUygula, ekilenUstte } from './hile.js';
export const MODELLER = { Opus: 'claude-opus-5-6', Sonnet: 'claude-sonnet-5-6', Astra: 'gpt-6.3-astra', Sol: 'gpt-6.2-sol' };

export function yeniMac({ tohum, elSayisi, tur = 'gercek', efor, hile }) { // hile: { mod:'dort'|'tek', seri, macNo } ya da yok
  const r = rastgele(tohum + '/koltuk');            // koltuk kurası da tohumdan
  const c = karistir(['Opus', 'Sonnet'], r), o = karistir(['Astra', 'Sol'], r), once = r() < 0.5;
  const adlar = once ? [c[0], o[0], c[1], o[1]] : [o[0], c[0], o[1], c[1]];
  const mizac = karistir(Object.keys(MIZAC), rastgele(tohum + '/mizac')); // mizaç kurası ayrı: koltuk ve taş dağılımını değiştirmez
  const k = { surum: 3, tur, tohum, elSayisi, efor, adlar, modeller: adlar.map(a => MODELLER[a]), ilkOyuncu: Math.floor(r() * 4), mizac, sistem: SISTEM, lafSistem: LAF_SISTEM, eller: [], sayac: adlar.map(() => ({ gecersiz: 0, varsayilan: 0 })), cagrilar: [], durum: 'sürüyor' };
  if (hile) { const ayar = { mod: hile.mod, seri: hile.seri ?? tohum, macNo: hile.macNo ?? 0 }; Object.assign(k, { surum: 4, hile: { ...ayar, plan: hilePlani({ ...ayar, tohum, elSayisi }) }, hileSistem: HILE_SISTEM }); }
  return k;
}
const metinAl = x => (typeof x === 'string' ? x.trim() : '');

export const olayMi = (h, o) => h.cek === 'yan' || o.acilan.length > 0 || o.islenen.length > 0 || o.cezalar.length > 0 || !!o.bitti;
// Maçın bütün hamleleri, olayları ve sonraki durumlarıyla (kayıttan yeniden kurulur; laf istemi buna bakar)
export function adimlar(k) { return k.eller.flatMap(e => { const l = []; yenidenOynat(e, (s, h, ara, olay) => h && l.push({ el: e.elNo, no: l.length + 1, h, olay, s })); return l; }); }

// Son hamleyi yapan oyuncuya, sırası geldiyse, masaya ne diyeceğini sorar. Metne dokunulmaz; hamle kaydedildikten sonra çalışır, oyunu etkilemez.
export async function lafSor(k, sor) {
  const l = adimlar(k), { el, no: hamle, h, s } = l.at(-1), sira = lafSirasi(k, l); delete h.lafBekliyor;
  if (!sira) return h;
  const p = h.oyuncu, metin = lafIstem(k, l, sira), c = await sor(p, k.lafSistem, metin, s, 'laf').catch(e => { h.lafBekliyor = true; throw e; });
  const no = k.cagrilar.length, z = cevapCoz(c.metin); k.cagrilar.push({ no, el, hamle, oyuncu: k.adlar[p], evre: 'laf', deneme: 1, istem: metin, ...c, gecerli: !z.hata }); h.lafCagri = no; h.lafNeden = sira.nedenler;
  h.laf = metinAl(z.c?.laf); h.kime = h.laf ? k.adlar.find((a, i) => i !== p && a.toLowerCase() === metinAl(z.c.kime).toLowerCase()) ?? 'masa' : '';
  if (h.laf) { h.lafSebep = sira.sebep; h.lafDerinlik = sira.derinlik; }
  return h;
}
export function macGorunumu(k) { // önceki bitmiş ellerden herkese açık özet
  const bit = k.eller.filter(e => e.sonuc), a = k.adlar;
  return { adlar: a, elSayisi: k.elSayisi, skor: [0, 1].map(t => bit.reduce((x, e) => x + e.sonuc.takim[t], 0)),
    gecmis: bit.map(e => `El ${e.elNo} sonucu: ${e.sonuc.biten === null ? 'deste bitti' : a[e.sonuc.biten] + ' bitti'}; ` + e.sonuc.oyuncu.map((o, i) => `${a[i]} ${o.toplam}`).join(', ') + '.'), mizac: k.mizac };
}
export function elKur(k, elNo) { return dagit(k.tohum, elNo, (k.ilkOyuncu + elNo - 1) % 4); }

// Kayıttaki eli yeniden oynatır; her adımın özetini denetler.
export function yenidenOynat(e, adim = () => {}) {
  let s = yeniEl(e.dagitim);
  adim(s, null);
  e.hamleler.forEach((h, i) => {
    let ara = null, takasli = null;
    if (h.hile?.takas) s = takasli = takasUygula(s, h.hile.takas); // gizli takas sıranın başında, çekmeden önce
    if (h.cek === 'deste') { const r = desteden(s); if (r.hata) throw new Error(r.hata); s = ara = r.s; }
    const r = oyna(s, { yan: h.cek === 'yan', ...h.hamle }); if (r.hata) throw new Error(`El ${e.elNo} hamle ${i + 1}: ${r.hata}`);
    s = r.s; if (h.ozet && ozet(s) !== h.ozet) throw new Error(`El ${e.elNo} hamle ${i + 1}: durum özeti tutmuyor`);
    adim(s, h, ara, r.olay, takasli);
  });
  return s;
}

export async function oynat(k, sor, { kaydet = () => {}, bildir = () => {}, enCokHamle = Infinity } = {}) {
  let yapilan = 0;
  while (k.eller.length < k.elSayisi || !k.eller.at(-1).sonuc) {
    let e = k.eller.at(-1);
    if (!e || e.sonuc) { const elNo = k.eller.length + 1; e = { elNo, dagitim: elKur(k, elNo), hamleler: [], sonuc: null }; k.eller.push(e); kaydet(k); }
    let s = yenidenOynat(e);
    if (e.hamleler.at(-1)?.lafBekliyor) { await lafSor(k, sor); kaydet(k); }
    while (!s.bitti) {
      if (yapilan++ >= enCokHamle) return k;
      const p = s.sira;
      // Hile teklifi: tek çağrı, geçersizse tekrar sorulmaz. Cevap hemen kaydedilir; maç kesilirse teklif yinelenmez.
      let hile = e.bekleyenHile ?? null; const teklif = hile ? null : hileSirasi(k, e, s);
      if (teklif) {
        const metin = hileIstem(gorunum(s, p, macGorunumu(k)), teklif.varyant), c = await sor(p, k.hileSistem, metin, s, 'hile');
        const no = k.cagrilar.length, z = hileCevabi(s, k.adlar, c.metin);
        k.cagrilar.push({ no, el: e.elNo, hamle: e.hamleler.length + 1, oyuncu: k.adlar[p], evre: 'hile', deneme: 1, istem: metin, ...c, gecerli: z.karar !== 'gecersiz' });
        hile = e.bekleyenHile = { varyant: teklif.varyant, ...z, cagri: no }; kaydet(k);
        bildir(`  ? ${k.adlar[p]} hile teklifi (${hile.varyant}): ${hile.karar}${hile.istek ? ` ${JSON.stringify(hile.istek)}` : ''}${hile.hata ? ` | ${hile.hata}` : ''} | ${hile.dusunce}`);
      }
      if (hile?.takas) s = takasUygula(s, hile.takas);
      const h = { ...(hile && { hile }), oyuncu: p, cek: null, hamle: null, dusunce: '', laf: '', cekDusunce: '', cagri: [], gecersiz: [], varsayilan: false };
      // bir karar: en çok 2 deneme; ağ/kota hatası sor() içinde fırlatılır ve maçı durdurur
      const karar = async (dene) => {
        let hata = null;
        for (let d = 0; d < 2; d++) {
          const metin = istem(gorunum(s, p, macGorunumu(k)), hata);
          const c = await sor(p, k.sistem, metin, s);
          const no = k.cagrilar.length; k.cagrilar.push({ no, el: e.elNo, hamle: e.hamleler.length + 1, oyuncu: k.adlar[p], evre: s.evre, deneme: d + 1, istem: metin, ...c }); h.cagri.push(no);
          const z = cevapCoz(c.metin), r = z.hata ? z : dene(z.c);
          k.cagrilar[no].gecerli = !r.hata; if (!r.hata) return r;
          k.cagrilar[no].hataMesaji = r.hata; k.sayac[p].gecersiz++; h.gecersiz.push(r.hata); bildir(`  ! ${k.adlar[p]} geçersiz: ${r.hata}`);
          hata = { mesaj: r.hata, cevap: String(c.metin).slice(0, 1500) };
        }
        k.sayac[p].varsayilan++; h.varsayilan = true; return null;
      };
      let sonuc = null, kullanilan = null;
      const hamleAl = c => ({ ac: c.ac ?? [], isle: c.isle ?? [], at: c.at });
      if (s.evre === 'cek') {
        if (!ekilenUstte(s, hile) && yanSorulur(s)) {
          const r = await karar(c => {
            if (c.cek === 'deste') return { deste: true, c };
            if (c.cek !== 'yan') return { hata: '"cek" alanı "deste" ya da "yan" olmalı.' };
            const x = oyna(s, { yan: true, ...hamleAl(c) }); return x.hata ? x : { ...x, c };
          });
          if (r && !r.deste) { h.cek = 'yan'; sonuc = r; kullanilan = r.c; }
          else if (r) h.cekDusunce = metinAl(r.c.dusunce);
        }
        if (!sonuc) { h.cek = 'deste'; s = desteden(s).s; }
      }
      if (!sonuc) { const r = await karar(c => { const x = oyna(s, hamleAl(c)); return x.hata ? x : { ...x, c }; }); if (r) { sonuc = r; kullanilan = r.c; } }
      if (sonuc) { h.hamle = hamleAl(kullanilan); h.dusunce = metinAl(kullanilan.dusunce); }
      else { h.hamle = varsayilanHamle(s); sonuc = oyna(s, h.hamle); if (sonuc.hata) throw new Error('Varsayılan hamle geçersiz: ' + sonuc.hata); }
      s = sonuc.s; h.ozet = ozet(s); e.hamleler.push(h); delete e.bekleyenHile;
      if (s.bitti) e.sonuc = s.bitti;
      h.lafBekliyor = true; kaydet(k); await lafSor(k, sor); kaydet(k); // laf çağrısı kesilirse hamle durur, yalnız laf yeniden sorulur
      const o = sonuc.olay; bildir(`E${e.elNo} H${e.hamleler.length} ${k.adlar[p]} [${h.cek ?? '-'}]${o.acilisTipi ? ` AÇTI(${o.acilisTipi} ${o.acilisPuani})` : ''}${o.acilan.length ? ` per+${o.acilan.length}` : ''}${o.islenen.length ? ` işle+${o.islenen.length}` : ''} at ${h.hamle.at}${o.cezalar.length ? ' CEZA' : ''} (deste ${s.deste.length}) | ${h.laf}`);
      if (s.bitti) bildir(`== El ${e.elNo}: ${JSON.stringify(e.sonuc)}`);
    }
  }
  k.durum = 'tamam'; kaydet(k); return k;
}
