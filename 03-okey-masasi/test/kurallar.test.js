import test from 'node:test'; import assert from 'node:assert/strict';
import * as K from '../motor/kurallar.js'; import { gorunum, istem, cevapCoz, SISTEM } from '../motor/istem.js'; import { MIZAC, LAF_SISTEM, lafIstem, lafSirasi, eskiyenler, donenKonular } from '../motor/laf.js';
import { yeniMac, oynat, yenidenOynat, macGorunumu, elKur, adimlar } from '../motor/mac.js'; import { botCevap, botLaf } from '../motor/bot.js';
import { enIyiPerler } from '../motor/cozucu.js'; import { ayikla } from '../arac/ayikla.mjs';
// Elle kurulan durum: gösterge K6 → okey K7
function durum(el, { evre = 'oyna', masa = [], acilis = null, yan = null, deste = 5 } = {}) {
  let id = 0; const T = k => ({ id: id++, k });
  const s = K.yeniEl({ elNo: 1, ilk: 0, gosterge: T('K6'), okey: 'K7', eller: [el.split(' ').map(T), ...[1, 2, 3].map(() => ['M1', 'M2'].map(T))], deste: Array.from({ length: deste }, () => T('S1')) });
  s.evre = evre; s.acilis[0] = acilis; if (acilis) s.acilisTuru[0] = -5; if (yan) s.atilan[3].push(T(yan));
  masa.forEach((m, i) => { const c = m.split(' ').map(T); const r = c.length === 2 ? K.ciftCoz(s, c) : K.perCoz(s, c); assert.ok(!r.hata, r.hata); s.masa.push({ no: i + 1, sahip: 1, tur: r.tur, taslar: r.taslar }); });
  return s;
}
const per = (t, s = durum('M1')) => { let i = 900; return K.perCoz(s, t.split(' ').map(k => ({ id: i++, k }))); };

test('106 taş; dağıtım 22+21x3, tohumla aynı, tohumlar farklı', () => {
  const t = K.tumTaslar(); assert.equal(t.length, 106); assert.equal(t.filter(x => x.k === 'F').length, 2);
  const d = K.dagit('a', 1, 2); assert.deepEqual(d.eller.map(e => e.length), [21, 21, 22, 21]); assert.equal(d.deste.length, 20);
  assert.equal(new Set([d.gosterge, ...d.eller.flat(), ...d.deste].map(x => x.id)).size, 106);
  assert.deepEqual(K.dagit('a', 1, 2), d); assert.notDeepEqual(K.dagit('b', 1, 2), d); assert.notDeepEqual(K.dagit('a', 2, 2).eller, d.eller);
});
test('okey göstergenin bir üstü; 13 → 1', () => { for (let i = 0; i < 300; i++) { const d = K.dagit('o' + i, 1, 0), n = +d.gosterge.k.slice(1); assert.equal(d.okey, d.gosterge.k[0] + (n === 13 ? 1 : n + 1)); } });
test('perler: seri, grup, okey, sahte okey', () => {
  assert.equal(per('M4 M5 M6').puan, 15); assert.equal(per('M6 M4 M5').tur, 'seri'); assert.equal(per('K9 M9 S9 A9').puan, 36);
  assert.equal(per('M4 K7 M6').puan, 15); assert.equal(per('M4 M5 K7').taslar[2].deger, 'M6'); assert.equal(per('K7 M12 M13').puan, 36); assert.equal(per('M12 M13 K7').puan, 36);
  assert.equal(per('K9 M9 K7').puan, 27); assert.equal(per('K5 K6 F').taslar[2].deger, 'K7'); assert.equal(per('F M7 S7').puan, 21); // sahte = K7
  assert.equal(per('S5 K7 K7').tur, 'seri');
  for (const x of ['M4 M5', 'M4 M5 M7', 'M12 M13 M1', 'M4 M4 M5', 'K9 K9 M9', 'M4 S5 M6', 'F M5 M6', 'K7 K7 K7', 'K9 M9 S9 A9 K7']) assert.ok(per(x).hata, x);
});
test('açma: 100 yetmez, 101 yeter, 4 çift yetmez, 5 çift yeter, karışmaz', () => {
  const e = 'M11 M12 M13 K11 S11 A11 S8 S9 S10 A1 A5'; // 36+33+27=96
  assert.match(K.oyna(durum(e), { ac: [['M11', 'M12', 'M13'], ['K11', 'S11', 'A11'], ['S8', 'S9', 'S10']], at: 'A1' }).hata, /96/);
  const r = K.oyna(durum(e + ' S11'), { ac: [['M11', 'M12', 'M13'], ['K11', 'S11', 'A11'], ['S8', 'S9', 'S10', 'S11']], at: 'A1' }); assert.ok(!r.hata); assert.equal(r.olay.acilisPuani, 107); assert.equal(r.s.acilis[0], 'seri');
  const c = 'M1 M1 M2 M2 M3 M3 M4 M4 S9 K7 A2 A3 A4';
  assert.match(K.oyna(durum(c), { ac: [['M1', 'M1'], ['M2', 'M2'], ['M3', 'M3'], ['M4', 'M4']], at: 'A2' }).hata, /5 çift/);
  assert.equal(K.oyna(durum(c), { ac: [['M1', 'M1'], ['M2', 'M2'], ['M3', 'M3'], ['M4', 'M4'], ['S9', 'OKEY']], at: 'A2' }).s.acilis[0], 'cift');
  assert.match(K.oyna(durum(c), { ac: [['M1', 'M1'], ['A2', 'A3', 'A4']], at: 'S9' }).hata, /karıştır/);
});
test('açmadan işlenmez; açınca başkasının perine işlenir; çiftli yeni per açamaz', () => {
  const m = { masa: ['M4 M5 M6', 'S2 S2'] };
  assert.match(K.oyna(durum('M7 M8 A1', m), { isle: [{ tas: 'M7', per: 1 }], at: 'A1' }).hata, /açmadan/);
  const r = K.oyna(durum('M8 M7 M3 A1 A9', { ...m, acilis: 'cift' }), { isle: [{ tas: 'M7', per: 1 }, { tas: 'M8', per: 1 }, { tas: 'M3', per: 1 }], at: 'A9' }); assert.ok(!r.hata, r.hata); assert.deepEqual(r.s.masa[0].taslar.map(t => t.deger), ['M3', 'M4', 'M5', 'M6', 'M7', 'M8']);
  assert.ok(K.oyna(durum('S2 A1 A9', { ...m, acilis: 'seri' }), { isle: [{ tas: 'S2', per: 2 }], at: 'A9' }).hata);
  assert.match(K.oyna(durum('M7 M8 M9 A1', { acilis: 'cift' }), { ac: [['M7', 'M8', 'M9']], at: 'A1' }).hata, /Çiftle açan/);
  assert.match(K.oyna(durum('M7 M7 A1', { acilis: 'seri' }), { ac: [['M7', 'M7']], at: 'A1' }).hata, /Seriyle açan/);
});
test('yandan alınan taş kullanılmak zorunda', () => {
  const o = { evre: 'cek', acilis: 'seri', yan: 'M6' };
  assert.match(K.oyna(durum('M7 M8 A1 A9', o), { yan: true, at: 'A9' }).hata, /zorundasın/);
  const r = K.oyna(durum('M7 M8 A1 A9', o), { yan: true, ac: [['M6', 'M7', 'M8']], at: 'A9' }); assert.ok(!r.hata); assert.equal(r.s.atilan[3].length, 0);
  assert.match(K.oyna(durum('M7 M8 A1 A9', { ...o, acilis: null }), { yan: true, ac: [['M6', 'M7', 'M8']], at: 'A9' }).hata, /101/);
  assert.match(K.oyna(durum('A1', { evre: 'cek' }), { yan: true, at: 'A1' }).hata, /taş yok/);
  assert.match(K.oyna(durum('A1 A2', { evre: 'cek' }), { at: 'A1' }).hata, /çekilmeli/);
});
test('cezalar: okey atmak, işlek taş atmak', () => {
  assert.equal(K.oyna(durum('K7 A1'), { at: 'OKEY' }).s.ceza[0], 101);
  assert.equal(K.oyna(durum('M7 A1', { masa: ['M4 M5 M6'] }), { at: 'M7' }).s.ceza[0], 101);
  assert.equal(K.oyna(durum('M8 A1', { masa: ['M4 M5 M6'] }), { at: 'M8' }).s.ceza[0], 0);
});
test('bitiş ve eşli puanlama', () => {
  const r = K.oyna(durum('M7 A9', { acilis: 'seri', masa: ['M4 M5 M6'] }), { isle: [{ tas: 'M7', per: 1 }], at: 'A9' }).s.bitti;
  assert.equal(r.biten, 0); assert.deepEqual(r.oyuncu.map(o => o.toplam), [-101, 202, 0, 202]); assert.deepEqual(r.takim, [-101, 404]);
  const o = K.oyna(durum('M7 K7', { acilis: 'seri', masa: ['M4 M5 M6'] }), { isle: [{ tas: 'M7', per: 1 }], at: 'OKEY' }).s.bitti; assert.equal(o.carpan, 2); assert.deepEqual(o.takim, [-202, 808]);
  const e = K.oyna(durum('M10 M11 M12 M13 S10 S11 S12 S13 A9 A10 A11 K1'), { ac: [['M10', 'M11', 'M12', 'M13'], ['S10', 'S11', 'S12', 'S13'], ['A9', 'A10', 'A11']], at: 'K1' }).s.bitti; assert.ok(e.elden); assert.equal(e.carpan, 2);
  assert.match(K.oyna(durum('M7', { acilis: 'seri', masa: ['M4 M5 M6'] }), { isle: [{ tas: 'M7', per: 1 }], at: 'M7' }).hata, /atarak bitir/);
  const b = durum('A9 A5 K7', { acilis: 'cift', deste: 0 }); b.acilis[1] = 'seri'; const d = K.oyna(b, { at: 'A9' }).s.bitti; assert.equal(d.biten, null); assert.deepEqual(d.oyuncu.map(x => x.toplam), [212, 3, 202, 202]);
});
test('geçersiz hamle durumu değiştirmez; olmayan ya da fazla taş yakalanır', () => {
  const s = durum('M7 M8 A1'), o = K.ozet(s);
  for (const h of [{ at: 'K1' }, { at: 'A1', ac: [['M7', 'M7', 'M8']] }, { ac: 'x', at: 'A1' }, { at: null }, { at: 'A1', isle: [3] }]) { assert.ok(K.oyna(s, h).hata); assert.equal(K.ozet(s), o); }
  assert.ok(!K.oyna(s, { at: ' a1 ' }).hata);
});
test('cevap ayıklama', () => { assert.equal(cevapCoz('```json\n{"at":"K1"}\n```').c.at, 'K1'); assert.ok(cevapCoz('yok').hata); assert.ok(cevapCoz('{bozuk}').hata); });

test('SIZINTI: gizli taşlar karıştırılınca istem harfi harfine aynı kalır', async () => {
  let sayi = 0; const r = K.rastgele('sizinti');
  for (let m = 0; m < 6; m++) {
    const k = yeniMac({ tohum: 'sz' + m, elSayisi: 2 });
    await oynat(k, async (p, sis, metin, s, tur) => {
      if (tur === 'laf') return { metin: botLaf(s, r) };
      const gizli = K.karistir([...s.eller.flatMap((e, i) => (i === p ? [] : e)), ...s.deste], r), x = { ...s, eller: s.eller.map((e, i) => (i === p ? e : gizli.splice(0, e.length))) }; x.deste = gizli;
      if (!metin.includes('GEÇERSİZDİ')) { assert.equal(istem(gorunum(x, p, macGorunumu(k))), metin); sayi++; }
      return { metin: botCevap(s, r, 0.05) };
    });
    // düşünceler hiçbir isteme girmez
    for (const c of k.cagrilar) assert.ok(!c.istem.replace(/ÖNCEKİ CEVABIN[\s\S]*/, '').includes('Bot düşüncesi'));
  }
  assert.ok(sayi > 200);
});
test('SİMETRİ: istem kuralı dört koltukta aynı; koltuk kurası ve ilk oyuncu tohumdan, dengeli', () => {
  const say = {}, ilk = [0, 0, 0, 0]; const N = 4000;
  for (let i = 0; i < N; i++) { const k = yeniMac({ tohum: 't' + i, elSayisi: 4 }); say[k.adlar.join()] = (say[k.adlar.join()] || 0) + 1; ilk[k.ilkOyuncu]++;
    assert.deepEqual([k.adlar[0], k.adlar[2]].sort().join() === 'Opus,Sonnet' || [k.adlar[1], k.adlar[3]].sort().join() === 'Opus,Sonnet', true); if (i < 5) assert.equal(new Set([1, 2, 3, 4].map(e => elKur(k, e).ilk)).size, 4); }
  assert.equal(Object.keys(say).length, 8); for (const v of Object.values(say)) assert.ok(Math.abs(v - N / 8) < 100, v); for (const v of ilk) assert.ok(Math.abs(v - N / 4) < 120);
  const ok = [0, 0, 0, 0]; for (let i = 0; i < 6000; i++) { const d = K.dagit('q' + i, 1, i % 4); d.eller.forEach((e, p) => (ok[p] += e.filter(t => t.k === d.okey).length)); }
  const ort = ok.reduce((a, b) => a + b) / 4; for (const v of ok) assert.ok(Math.abs(v - ort) / ort < 0.08, ok.join());
});
test('BOT: 150 maçta taş korunumu, bitiş, birebir tekrar; bozuk cevaplarda çökmez', async () => {
  const r = K.rastgele('botlar'); let el = 0, biten = 0, acan = 0, gecersiz = 0;
  for (let m = 0; m < 150; m++) {
    const k = yeniMac({ tohum: 'bot' + m, elSayisi: 2 }); await oynat(k, async (p, a, b, s, tur) => ({ metin: tur === 'laf' ? botLaf(s, r) : botCevap(s, r, m % 3 ? 0 : 0.2) }));
    const j = JSON.parse(JSON.stringify(k));
    for (const e of j.eller) { el++; if (e.sonuc.biten !== null) biten++; const s = yenidenOynat(e, s => { const t = [s.gosterge, ...s.eller.flat(), ...s.deste, ...s.atilan.flat(), ...s.masa.flatMap(p => p.taslar)]; assert.equal(new Set(t.map(x => x.id)).size, 106); assert.equal(t.length, 106); }); assert.deepEqual(s.bitti, e.sonuc); acan += s.acilis.filter(Boolean).length; }
    gecersiz += k.sayac.reduce((a, x) => a + x.gecersiz, 0);
  }
  console.log({ el, biten, acan, gecersiz }); assert.ok(biten > 0 && acan > 50 && gecersiz > 50);
});
test('çözücü okeysiz ve okeyli elde doğru', () => { const s = durum('M1'); let i = 500; const T = x => x.split(' ').map(k => ({ id: i++, k })); assert.equal(enIyiPerler(s, T('M4 M5 M6 K6 S6')).puan, 18); assert.equal(enIyiPerler(s, T('M12 M13 K7 S1')).puan, 36); });

test('MİZAÇ: dört ayrı mizaç, tohumdan, dengeli; istem yalnız mizaç satırında farklı', () => {
  const say = {}, N = 4000; for (let i = 0; i < N; i++) { const k = yeniMac({ tohum: 'mz' + i, elSayisi: 1 }); assert.deepEqual([...k.mizac].sort(), Object.keys(MIZAC).sort()); k.adlar.forEach((a, p) => (say[a + '/' + k.mizac[p]] = (say[a + '/' + k.mizac[p]] || 0) + 1)); }
  assert.equal(Object.keys(say).length, 16); for (const [a, v] of Object.entries(say)) assert.ok(Math.abs(v - N / 4) < 130, a + v);
  const k = yeniMac({ tohum: 'x', elSayisi: 1 }), s = K.yeniEl(elKur(k, 1)), m = macGorunumu(k), cikar = t => t.split('\n\n').filter(b => !b.startsWith('Huyun: ')).join('\n\n');
  const hepsi = Object.keys(MIZAC).map(z => istem(gorunum(s, s.sira, { ...m, mizac: [z, z, z, z] }))); assert.equal(new Set(hepsi).size, 4); assert.equal(new Set(hepsi.map(cikar)).size, 1);
  assert.equal(k.sistem, SISTEM); for (const z of Object.keys(MIZAC)) assert.ok(!SISTEM.includes(z) && !LAF_SISTEM.includes(z));
});
const lafMaci = async (tohum, laf, r) => { const k = yeniMac({ tohum, elSayisi: 2 }); await oynat(k, async (p, a, b, s, tur) => ({ metin: tur === 'laf' ? laf(k, p) : botCevap(s, r) })); return k; };
test('LAF SIRASI: yalnız olayda ya da cevapta sorulur; cevap zinciri sınırlı; oyun akışını değiştirmez', async () => {
  let laf = 0, hamle = 0, enDerin = 0;
  for (let i = 0; i < 20; i++) {
    const k = await lafMaci('laf' + i, (k, p) => JSON.stringify({ laf: 'Deneme lafı.', kime: k.adlar[(p + 1) % 4] }), K.rastgele('l' + i)), sus = await lafMaci('laf' + i, () => 'bozuk', K.rastgele('l' + i));
    assert.deepEqual(k.eller.map(e => e.hamleler.map(h => h.hamle)), sus.eller.map(e => e.hamleler.map(h => h.hamle))); assert.ok(sus.eller.every(e => e.hamleler.every(h => !h.laf)) && sus.sayac.every(x => !x.gecersiz));
    const l = adimlar(k); l.forEach((a, j) => { hamle++; const sira = lafSirasi(k, l.slice(0, j + 1)); assert.equal(!!a.h.laf, !!sira); assert.ok(!a.h.lafBekliyor); if (a.h.laf) { laf++; enDerin = Math.max(enDerin, a.h.lafDerinlik); assert.equal(a.h.kime, k.adlar[(a.h.oyuncu + 1) % 4]); } });
  }
  assert.ok(laf > 50 && laf < hamle * 0.6 && enDerin <= 2, [laf, hamle, enDerin].join());
});
test('LAF SIZINTISI: laf istemi yalnız açık bilgiden kurulur; gizli taşlar ve düşünceler değişince aynı kalır', async () => {
  const r = K.rastgele('ls'); let sayi = 0;
  for (let i = 0; i < 5; i++) { const k = await lafMaci('ls' + i, () => '{"laf":"Deneme lafı.","kime":"masa"}', r), l = adimlar(k);
    l.forEach((a, j) => { const d = l.slice(0, j + 1), sira = lafSirasi(k, d); if (!sira) return; sayi++;
      const gizle = d.map(x => { const g = K.karistir([...x.s.eller.flat(), ...x.s.deste], r); return { ...x, h: { ...x.h, dusunce: 'BAŞKA' }, s: { ...x.s, eller: x.s.eller.map(e => g.splice(0, e.length)), deste: g } }; });
      assert.equal(lafIstem(k, gizle, lafSirasi(k, gizle)), lafIstem(k, d, sira)); assert.ok(!lafIstem(k, d, sira).includes('Bot düşüncesi')); }); }
  assert.ok(sayi > 40, sayi);
});
test('LAF KESİNTİSİ: çağrı düşerse hamle durur, sürdürünce yalnız laf yeniden sorulur', async () => {
  const r = K.rastgele('kes'), k = yeniMac({ tohum: 'kes', elSayisi: 1 }); let dus = true;
  const sor = async (p, a, b, s, tur) => { if (tur === 'laf' && dus) throw new Error('kota'); return { metin: tur === 'laf' ? '{"laf":"Geldim.","kime":"masa"}' : botCevap(s, r) }; };
  await assert.rejects(oynat(k, sor), /kota/); const son = k.eller[0].hamleler.length; assert.ok(k.eller[0].hamleler.at(-1).lafBekliyor); dus = false; await oynat(k, sor); assert.equal(k.eller[0].hamleler[son - 1].laf, 'Geldim.'); assert.equal(k.durum, 'tamam');
});
test('eskiyen kelimeler: iki lafta geçen kök yakalanır, isim ve taş adı yakalanmaz', () => assert.deepEqual(eskiyenler(['Komşuluk bitti Astra.', 'Astra, komşuluğu bilmezsin.', 'Kırmızı geldi.', 'Kırmızı gitti.']), ['komşuluk']));
test('dönen konu son dört laftan bulunur', () => { assert.deepEqual(donenKonular(['202 yazdın.', 'Selam.', 'İki yüz iki mi?']), ['yazılan puan']); assert.deepEqual(donenKonular(['202 yazdın.', '202 mi?', 'a', 'b', 'c']), []); });
test('çekilen taş istemde bir kez sayılır, hata mesajı adedi söyler', () => {
  const s = durum('K9 K10 A1'); s.cekilen = { id: s.eller[0][0].id, yer: 'deste' }; const k = yeniMac({ tohum: 'x', elSayisi: 1 }); assert.match(istem(gorunum(s, 0, macGorunumu(k))), /elinde 1 tane K9 var/);
  assert.match(K.oyna(s, { ac: [['K9', 'K9']], at: 'A1' }).hata, /yalnız 1 tane/);
});
test('AYIKLAMA: e-posta ve ev klasörü kayda girmez', () => { const x = ayikla('{"a":"ben ali.veli+1@ornek.com.tr","b":"K7 @ M4"}'); assert.equal(x, '{"a":"ben [e-posta]","b":"K7 @ M4"}'); });
