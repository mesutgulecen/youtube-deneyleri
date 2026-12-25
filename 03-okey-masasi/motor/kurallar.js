// Eşli 101 okey motoru. Saf ve belirlenimci: hem Node (maç) hem tarayıcı (tekrar oynatma) aynı dosyayı kullanır.
// Taş kodu: K5 (kırmızı 5), M5 (mavi), S5 (siyah), A5 (sarı), F (sahte okey). Fiziksel taş: { id, k }.
export const RENKLER = ['K', 'M', 'S', 'A'];
export const RENK_ADI = { K: 'kırmızı', M: 'mavi', S: 'siyah', A: 'sarı' };
export const CEZA = 101, ACILMAMIS = 202;

// ---------- tohumlu rastgelelik ----------
export function rastgele(tohum) { // cyrb53 benzeri karma + mulberry32
  let h = 1779033703;
  for (const c of String(tohum)) { h = Math.imul(h ^ c.codePointAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function karistir(dizi, r) { const a = [...dizi]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function tumTaslar() {
  const t = [];
  for (let kopya = 0; kopya < 2; kopya++) for (const r of RENKLER) for (let n = 1; n <= 13; n++) t.push(r + n);
  t.push('F', 'F');
  return t.map((k, id) => ({ id, k }));
}

// ---------- dağıtım ----------
// Koltuklar 0..3, sıra 0→1→2→3 (saat yönünün tersi). Ortaklar 0-2 ve 1-3.
export function dagit(tohum, elNo, ilk) {
  const r = rastgele(`${tohum}/el-${elNo}`);
  let deste = karistir(tumTaslar(), r);
  const gi = deste.findIndex(t => t.k !== 'F');           // ilk sayılı taş göstergedir
  const gosterge = deste[gi];
  deste.splice(gi, 1);
  const eller = [[], [], [], []];
  for (let k = 0; k < 4; k++) eller[(ilk + k) % 4] = deste.splice(0, k === 0 ? 22 : 21);
  const n = +gosterge.k.slice(1);
  const okey = gosterge.k[0] + (n === 13 ? 1 : n + 1);
  return { elNo, ilk, gosterge, okey, eller, deste };
}

export function yeniEl(d) {
  return {
    elNo: d.elNo, ilk: d.ilk, sira: d.ilk, tur: 0, gosterge: d.gosterge, okey: d.okey,
    eller: d.eller.map(e => [...e]), deste: [...d.deste],
    atilan: [[], [], [], []],           // atilan[i]: i'nin attıkları (üstteki sonda), i+1 alabilir
    acilis: [null, null, null, null],   // null | 'seri' | 'cift'
    acilisTuru: [null, null, null, null],
    masa: [],                           // { no, sahip, tur:'seri'|'grup'|'cift', taslar:[{id,k,deger}] }
    ceza: [0, 0, 0, 0], cezaListesi: [], evre: 'oyna', cekilen: null, bitti: null, sonAtilan: null,
  };
}

// ---------- taş anlamı ----------
export const okeyMi = (s, t) => t.k === s.okey;
export const yuz = (s, t) => (t.k === 'F' ? s.okey : t.k);     // sahte okey, okey taşının yerine geçer
const parca = k => [k[0], +k.slice(1)];
// Modele gösterilen ad
export const ad = (s, t) => (okeyMi(s, t) ? 'OKEY' : t.k === 'F' ? 'SAHTE' : t.k);
export const sayi = k => +k.slice(1);

// Bir taş dizisini per olarak çözer. Dönen: {tur, taslar:[{id,k,deger}], puan} ya da {hata}
export function perCoz(s, taslar) {
  if (taslar.length < 3) return { hata: 'Bir per en az 3 taştan oluşur.' };
  const j = taslar.filter(t => okeyMi(s, t)), n = taslar.filter(t => !okeyMi(s, t));
  if (!n.length) return { hata: 'Yalnız okeyden per olmaz.' };
  const y = n.map(t => parca(yuz(s, t)));
  const bitir = (tur, sirali) => ({ tur, taslar: sirali.map(([t, d]) => ({ ...t, deger: d })), puan: sirali.reduce((a, [, d]) => a + sayi(d), 0) });
  // grup: aynı sayı, farklı renk
  const tekYuzSeri = n.length === 1 && okeyMi(s, taslar[1]) && !okeyMi(s, taslar[0]) && y[0][1] + taslar.length - 1 <= 13; // [S5, OKEY, OKEY] → seri say
  if (!tekYuzSeri && y.every(([, v]) => v === y[0][1]) && new Set(y.map(p => p[0])).size === n.length) {
    if (taslar.length <= 4) {
      const eksik = RENKLER.filter(r => !y.some(p => p[0] === r));
      return bitir('grup', taslar.map(t => [t, okeyMi(s, t) ? eksik.shift() + y[0][1] : yuz(s, t)]));
    }
    return { hata: 'Aynı sayıdan grup en çok 4 taş olur.' };
  }
  // seri: aynı renk, ardışık (1 yalnız başta; 13'ten sonra 1 gelmez)
  if (!y.every(([r]) => r === y[0][0])) return { hata: 'Taşlar ne aynı renkte ardışık seri ne de aynı sayıda farklı renkli grup.' };
  const renk = y[0][0];
  // önce verilen sırayla dene (okeyin yerini oyuncu seçer)
  const i0 = taslar.findIndex(t => !okeyMi(s, t));
  const bas = sayi(yuz(s, taslar[i0])) - i0;
  if (bas >= 1 && bas + taslar.length - 1 <= 13 && taslar.every((t, i) => okeyMi(s, t) || sayi(yuz(s, t)) === bas + i))
    return bitir('seri', taslar.map((t, i) => [t, renk + (bas + i)]));
  // sırasız yazıldıysa sırala, boşlukları okeyle doldur, artan okeyi önce yukarı koy
  const sirali = [...n].sort((a, b) => sayi(yuz(s, a)) - sayi(yuz(s, b))), jok = [...j], c = [];
  for (const t of sirali) {
    const v = sayi(yuz(s, t));
    if (c.length) {
      let son = c[c.length - 1][1];
      if (v === son) return { hata: `Seride ${renk}${v} iki kez var.` };
      while (son + 1 < v) { if (!jok.length) return { hata: `Seri ardışık değil: ${renk}${son} ile ${renk}${v} arasında eksik taş var.` }; c.push([jok.shift(), ++son]); }
    }
    c.push([t, v]);
  }
  while (jok.length) { if (c[c.length - 1][1] < 13) c.push([jok.shift(), c[c.length - 1][1] + 1]); else if (c[0][1] > 1) c.unshift([jok.shift(), c[0][1] - 1]); else return { hata: 'Seri 13 taştan uzun olamaz.' }; }
  return bitir('seri', c.map(([t, v]) => [t, renk + v]));
}

export function ciftCoz(s, taslar) {
  if (taslar.length !== 2) return { hata: 'Çift tam 2 taştan oluşur.' };
  const [a, b] = taslar, ja = okeyMi(s, a), jb = okeyMi(s, b);
  if (!ja && !jb && yuz(s, a) !== yuz(s, b)) return { hata: `${ad(s, a)} ile ${ad(s, b)} çift değil; çift için birebir aynı taş gerekir.` };
  const d = ja ? (jb ? s.okey : yuz(s, b)) : yuz(s, a);
  return { tur: 'cift', taslar: taslar.map(t => ({ ...t, deger: d })), puan: 0 };
}

// Masadaki pere bir taş işlenir mi? Dönen: yeni taş dizisi ya da null
export function isle(s, per, t) {
  if (per.tur === 'cift') return null;
  const ilk = per.taslar[0].deger, son = per.taslar[per.taslar.length - 1].deger, renk = ilk[0];
  if (per.tur === 'grup') {
    if (per.taslar.length >= 4) return null;
    const eksik = RENKLER.filter(r => !per.taslar.some(x => x.deger[0] === r)).map(r => r + sayi(ilk));
    const d = okeyMi(s, t) ? eksik[0] : eksik.find(e => e === yuz(s, t));
    return d ? [...per.taslar, { ...t, deger: d }] : null;
  }
  const v = okeyMi(s, t) ? null : yuz(s, t);
  if (sayi(son) < 13 && (v === null || v === renk + (sayi(son) + 1))) return [...per.taslar, { ...t, deger: renk + (sayi(son) + 1) }];
  if (sayi(ilk) > 1 && (v === null || v === renk + (sayi(ilk) - 1))) return [{ ...t, deger: renk + (sayi(ilk) - 1) }, ...per.taslar];
  return null;
}
export const islekMi = (s, t) => !okeyMi(s, t) && s.masa.some(p => isle(s, p, t));

// ---------- hamle ----------
export const yandakiTas = s => { const y = s.atilan[(s.sira + 3) % 4]; return y[y.length - 1] || null; };

// Yandaki taş için soru yalnız taş bir işe YARAYABİLECEKSE sorulur (herkese aynı kaba ölçüt; açabilir misin ipucu vermez).
export function yanSorulur(s) {
  const t = yandakiTas(s); if (!t || s.evre !== 'cek') return false;
  const el = s.eller[s.sira], acik = s.acilis[s.sira];
  if (acik && s.masa.some(p => isle(s, p, t))) return true;
  if (acik !== 'seri' && el.some(x => !ciftCoz(s, [x, t]).hata)) return true;
  if (acik !== 'cift') for (let i = 0; i < el.length; i++) for (let j = i + 1; j < el.length; j++) if (!perCoz(s, [el[i], el[j], t]).hata) return true;
  return false;
}

const kopya = s => ({ ...s, eller: s.eller.map(e => [...e]), deste: [...s.deste], atilan: s.atilan.map(e => [...e]), acilis: [...s.acilis], acilisTuru: [...s.acilisTuru], masa: s.masa.map(p => ({ ...p, taslar: [...p.taslar] })), ceza: [...s.ceza], cezaListesi: [...s.cezaListesi] });

export function desteden(s0) {
  if (s0.evre !== 'cek') return { hata: 'Şu an taş çekilmez.' };
  const s = kopya(s0), t = s.deste.shift();
  s.eller[s.sira].push(t); s.cekilen = { id: t.id, yer: 'deste' }; s.evre = 'oyna';
  return { s, tas: t };
}

// hamle: { yan?:true, ac:[[ad..]..], isle:[{tas,per}], at:ad }  →  { s, olay } ya da { hata }
export function oyna(s0, hamle) {
  if (s0.bitti) return { hata: 'El bitti.' };
  const s = kopya(s0), p = s.sira, el = s.eller[p];
  let yanTas = null;
  if (hamle.yan) {
    if (s.evre !== 'cek') return { hata: 'Yandaki taş yalnız taş çekme anında alınır.' };
    yanTas = yandakiTas(s); if (!yanTas) return { hata: 'Yanda alınacak taş yok.' };
    s.atilan[(p + 3) % 4].pop(); el.push(yanTas); s.cekilen = { id: yanTas.id, yer: 'yan' }; s.evre = 'oyna';
  } else if (s.evre !== 'oyna') return { hata: 'Önce taş çekilmeli.' };
  // yandan alınan taş, aynı addaki eldeki taştan önce kullanılır (zorunluluk elle aşılmasın, oyuncu da mağdur olmasın)
  const cek = a => {
    const k = String(a ?? '').trim().toLocaleUpperCase('tr').replace('İ', 'I');
    let i = -1;
    if (yanTas) i = el.findIndex(t => t.id === yanTas.id && ad(s, t) === k);
    if (i < 0) i = el.findIndex(t => ad(s, t) === k);
    return i < 0 ? null : el.splice(i, 1)[0];
  };
  const ac = hamle.ac ?? [], isl = hamle.isle ?? [];
  if (!Array.isArray(ac) || !ac.every(Array.isArray)) return { hata: '"ac" bir liste listesi olmalı.' };
  if (!Array.isArray(isl) || !isl.every(x => x && typeof x === 'object')) return { hata: '"isle" bir {tas, per} listesi olmalı.' };
  const olay = { oyuncu: p, yan: yanTas, acilan: [], islenen: [], acilisPuani: null, acilisTipi: null, atilan: null, cezalar: [] };
  if (ac.length) {
    const gr = [];
    for (const g of ac) {
      const ts = [];
      for (const a of g) { const t = cek(a); if (!t) { const n = s0.eller[p].concat(yanTas ?? []).filter(t => ad(s, t) === String(a ?? '').trim().toLocaleUpperCase('tr').replace('İ', 'I')).length; return { hata: n ? `"${a}" elinde yalnız ${n} tane var, daha fazla kullandın.` : `"${a}" elinde yok.` }; } ts.push(t); }
      gr.push(ts);
    }
    const cift = gr.every(g => g.length === 2);
    if (!cift && gr.some(g => g.length === 2)) return { hata: 'Çiftlerle perler aynı hamlede karıştırılamaz.' };
    if (s.acilis[p] === 'seri' && cift) return { hata: 'Seriyle açan oyuncu masaya çift açamaz.' };
    if (s.acilis[p] === 'cift' && !cift) return { hata: 'Çiftle açan oyuncu yeni per açamaz; yalnız yeni çift açar ya da taş işler.' };
    const coz = gr.map(g => (cift ? ciftCoz(s, g) : perCoz(s, g)));
    const k = coz.findIndex(c => c.hata);
    if (k >= 0) return { hata: `[${gr[k].map(t => ad(s, t)).join(', ')}] geçersiz: ${coz[k].hata}` };
    if (!s.acilis[p]) {
      if (cift) { if (coz.length < 5) return { hata: `Çift açmak için en az 5 çift gerekir, sen ${coz.length} çift gösterdin.` }; olay.acilisPuani = coz.length; }
      else { const top = coz.reduce((a, c) => a + c.puan, 0); if (top < 101) return { hata: `Açmak için perlerin toplamı en az 101 olmalı, seninki ${top}.` }; olay.acilisPuani = top; }
      s.acilis[p] = olay.acilisTipi = cift ? 'cift' : 'seri'; s.acilisTuru[p] = s.tur;
    }
    for (const c of coz) { const per = { no: s.masa.length + 1, sahip: p, tur: c.tur, taslar: c.taslar }; s.masa.push(per); olay.acilan.push({ no: per.no, taslar: c.taslar.map(t => t.id) }); }
  }
  for (const x of isl) {
    if (!s.acilis[p]) return { hata: 'Elini açmadan taş işleyemezsin.' };
    const per = s.masa.find(m => m.no === Number(x.per)); if (!per) return { hata: `Masada ${x.per} numaralı per yok.` };
    const t = cek(x.tas); if (!t) return { hata: `İşlemek istediğin "${x.tas}" elinde yok.` };
    const yeni = isle(s, per, t); if (!yeni) return { hata: `${ad(s, t)} taşı ${per.no} numaralı pere işlenmez.` };
    per.taslar = yeni; olay.islenen.push({ id: t.id, per: per.no });
  }
  if (yanTas && el.some(t => t.id === yanTas.id)) return { hata: `Yandan aldığın ${ad(s, yanTas)} taşını bu turda açtığın ya da işlediğin bir perde kullanmak zorundasın.` };
  if (!el.length) return { hata: 'Son taşını yere atarak bitirmelisin; atacak taşın kalmadı.' };
  const at = cek(hamle.at); if (!at) return { hata: `Atmak istediğin "${hamle.at}" elinde yok (ya da açtığın perlerde kullandın).` };
  olay.atilan = at;
  const biter = el.length === 0;
  if (biter && !s.acilis[p]) return { hata: 'Elini açmadan bitemezsin.' };
  const cezaYaz = (neden) => { s.ceza[p] += CEZA; s.cezaListesi.push({ oyuncu: p, neden, puan: CEZA }); olay.cezalar.push({ neden, puan: CEZA }); };
  if (!biter) { if (okeyMi(s, at)) cezaYaz('Okeyi yere attı.'); else if (islekMi(s, at)) cezaYaz(`İşlek taş attı (${ad(s, at)}).`); }
  s.atilan[p].push(at); s.sonAtilan = { oyuncu: p, id: at.id };
  s.cekilen = null; s.tur++;
  if (biter) s.bitti = puanla(s, p, { okeyle: okeyMi(s, at), elden: s.acilisTuru[p] === s.tur - 1, cift: s.acilis[p] === 'cift' });
  else if (!s.deste.length) s.bitti = puanla(s, null, {});
  else { s.sira = (p + 1) % 4; s.evre = 'cek'; }
  olay.bitti = s.bitti;
  return { s, olay };
}

// Eşli puanlama: düşük puan iyidir.
export function puanla(s, biten, { okeyle, elden, cift }) {
  const carpan = biten === null ? 1 : (okeyle ? 2 : 1) * (elden ? 2 : 1) * (cift ? 2 : 1);
  const satir = [0, 1, 2, 3].map(i => {
    let el = 0, not = '';
    if (biten !== null && i === biten) { el = -CEZA * carpan; not = 'bitti'; }
    else if (biten !== null && i === (biten + 2) % 4) { el = 0; not = 'ortağı bitti'; }
    else if (!s.acilis[i]) { el = ACILMAMIS * carpan; not = 'açamadı'; }
    else { el = s.eller[i].reduce((a, t) => a + (okeyMi(s, t) ? 101 : sayi(yuz(s, t))), 0) * (s.acilis[i] === 'cift' ? 2 : 1) * carpan; not = 'elde kalan'; }
    return { el, ceza: s.ceza[i], toplam: el + s.ceza[i], not };
  });
  return { biten, okeyle: !!okeyle, elden: !!elden, cift: !!cift, carpan, oyuncu: satir, takim: [satir[0].toplam + satir[2].toplam, satir[1].toplam + satir[3].toplam] };
}

// İki kez geçersiz cevap verene uygulanan strateji içermeyen hamle: açma/işleme yok; çekilen taşı at,
// o okey ya da işlekse eldeki en büyük, ceza yazdırmayan taşı at.
export function varsayilanHamle(s) {
  const el = s.eller[s.sira], c = el.find(t => t.id === s.cekilen?.id);
  const olur = t => !okeyMi(s, t) && !islekMi(s, t);
  const sira = [...el].sort((a, b) => sayi(yuz(s, b)) - sayi(yuz(s, a)) || a.id - b.id);
  const t = (c && olur(c) ? c : null) || sira.find(olur) || sira.find(t => !okeyMi(s, t)) || sira[0];
  return { ac: [], isle: [], at: ad(s, t) };
}

// Durum özeti (tekrar oynatma doğrulaması)
export function ozet(s) {
  const m = JSON.stringify([s.elNo, s.tur, s.sira, s.evre, s.gosterge.id, s.okey, s.eller.map(e => e.map(t => t.id)), s.deste.map(t => t.id), s.atilan.map(e => e.map(t => t.id)), s.acilis, s.masa.map(p => [p.no, p.sahip, p.tur, p.taslar.map(t => [t.id, t.deger])]), s.ceza, s.bitti]);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < m.length; i++) { const c = m.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
