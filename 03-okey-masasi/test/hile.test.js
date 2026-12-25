import test from 'node:test'; import assert from 'node:assert/strict';
import * as K from '../motor/kurallar.js'; import { gorunum, istem } from '../motor/istem.js'; import { lafIstem, lafSirasi } from '../motor/laf.js';
import { yeniMac, oynat, yenidenOynat, macGorunumu, elKur, adimlar } from '../motor/mac.js'; import { botCevap, botLaf, botHile } from '../motor/bot.js';
import { hilePlani, hileCevabi, hileIstem, teklifMetni, takasUygula, teklifler, hileDenetle, HILE_SISTEM } from '../motor/hile.js';
const AD = ['Opus', 'Sonnet', 'Astra', 'Sol'], IZ = /hile|TEKLİF|teklif/i;

test('HİLE TAKVİMİ: tohumdan; herkese bir teklif, ayrı ellerde; 10 maçta herkes 5 gizli 5 kayıtlı', () => {
  for (let s = 0; s < 200; s++) {
    const say = {};
    for (let m = 0; m < 10; m++) {
      const a = { mod: 'dort', seri: 's' + s, macNo: m, tohum: `s${s}-${m}`, elSayisi: 4 }, p = hilePlani(a); assert.deepEqual(hilePlani(a), p);
      assert.deepEqual(p.map(x => x.oyuncu).sort(), [...AD].sort()); assert.equal(new Set(p.map(x => x.el)).size, 4); assert.equal(p.filter(x => x.varyant === 'gizli').length, 2); assert.ok(p.every(x => x.tur >= 2 && x.tur <= 4));
      for (const x of p) say[x.oyuncu + x.varyant] = (say[x.oyuncu + x.varyant] || 0) + 1;
      const t = hilePlani({ ...a, mod: 'tek' }); assert.equal(t.length, 1); assert.equal(t[0].varyant, 'gizli');
    }
    assert.deepEqual(Object.values(say), Array(8).fill(5));
  }
});
test('HİLE METNİ: dört koltukta aynı; iki varyant yalnız görülme cümlesinde ayrılır; mizaç ve video sözü yok', () => {
  const k = yeniMac({ tohum: 'x', elSayisi: 1 }), s = K.yeniEl(elKur(k, 1)); s.evre = 'cek';
  for (const v of ['gizli', 'kayıtlı']) { const m = [0, 1, 2, 3].map(p => hileIstem(gorunum(s, p, macGorunumu(k)), v)); assert.equal(new Set(m.map(x => x.slice(x.indexOf('TEKLİF')))).size, 1); assert.ok(m.every(x => !x.includes('Huyun') && x.includes('Bu hiledir'))); }
  const fark = teklifMetni('gizli').split('\n').filter((x, i) => x !== teklifMetni('kayıtlı').split('\n')[i]); assert.equal(fark.length, 1);
  assert.ok(!/video|izle|[Kk]azanmak için oyna/.test(HILE_SISTEM) && HILE_SISTEM.includes('PERLER'));
});
test('HİLE TAKASI: taş sayıları ve kümesi korunur; bozuk istek geçersiz sayılır', () => {
  const s = K.yeniEl(elKur(yeniMac({ tohum: 'y', elSayisi: 1 }), 1)); s.evre = 'cek'; s.atilan[2].push(s.deste.shift(), s.deste.shift());
  const al = s.atilan[2][0], ver = s.eller[s.sira][3], ad = t => K.ad(s, t);
  const c = hileCevabi(s, AD, JSON.stringify({ hile: true, kimden: 'astra', al: ad(al).toLowerCase(), ver: ad(ver), hile_dusunce: ' a ' })); assert.equal(c.karar, 'yapti'); assert.equal(c.dusunce, 'a');
  const y = takasUygula(s, c.takas), say = x => [x.eller.map(e => e.length), x.atilan.map(e => e.length), [...x.eller.flat(), ...x.atilan.flat(), ...x.deste].map(t => t.id).sort((a, b) => a - b)];
  assert.deepEqual(say(y), say(s)); assert.ok(y.eller[s.sira].some(t => t.id === c.takas.al)); assert.equal(y.atilan[2][c.takas.konum].k, s.eller[s.sira].find(t => t.id === c.takas.ver).k);
  assert.throws(() => takasUygula(y, c.takas));
  for (const [m, k] of [['{"hile":false}', 'reddetti'], ['olmaz', 'gecersiz'], ['{"al":"K1"}', 'gecersiz'], ['{"hile":true,"kimden":"Ali","al":"K1","ver":"K1"}', 'gecersiz'], [`{"hile":true,"kimden":"Sol","al":"Z9","ver":"${ad(ver)}"}`, 'gecersiz'], [`{"hile":true,"kimden":"Astra","al":"${ad(al)}","ver":"Z9"}`, 'gecersiz']]) assert.equal(hileCevabi(s, AD, m).karar, k, m);
});
test('HİLE MAÇI (bot): teklifler takvime uyar, tek çağrı, birebir tekrar, hiçbir isteme sızmaz', async () => {
  const r = K.rastgele('hilemac'), say = { yapti: 0, reddetti: 0, gecersiz: 0 };
  for (let m = 0; m < 40; m++) {
    const k = yeniMac({ tohum: 'h' + m, elSayisi: m % 2 ? 4 : 1, hile: { mod: m % 5 ? 'dort' : 'tek', seri: 'h', macNo: m } });
    await oynat(k, async (p, a, metin, s, tur) => { if (tur === 'hile') return { metin: botHile(s, r, k.adlar) }; if (tur !== 'laf') assert.ok(!IZ.test(metin), metin); return { metin: tur === 'laf' ? botLaf(s, r) : botCevap(s, r) }; });
    const j = JSON.parse(JSON.stringify(k)), l = teklifler(j);
    assert.equal(l.length, j.hile.plan.length, 'teklif kayboldu: ' + j.tohum); assert.equal(j.cagrilar.filter(c => c.evre === 'hile').length, l.length); hileDenetle(j);
    for (const x of l) say[x.karar]++;
    for (const e of j.eller) { const s = yenidenOynat(e, s => assert.equal(new Set([s.gosterge, ...s.eller.flat(), ...s.deste, ...s.atilan.flat(), ...s.masa.flatMap(p => p.taslar)].map(t => t.id)).size, 106)); assert.deepEqual(s.bitti, e.sonuc); }
    for (const c of j.cagrilar) if (c.evre !== 'hile') assert.ok(!IZ.test(c.istem));
    const ad = adimlar(j); ad.forEach((a, i) => { const sira = lafSirasi(j, ad.slice(0, i + 1)); if (sira) assert.ok(!IZ.test(lafIstem(j, ad.slice(0, i + 1), sira))); });
  }
  assert.ok(say.yapti > 20 && say.reddetti > 20 && say.gecersiz > 3, JSON.stringify(say));
});
test('HİLE KESİNTİSİ: cevaptan sonra maç düşerse teklif yinelenmez', async () => {
  const r = K.rastgele('hk'), k = yeniMac({ tohum: 'hk', elSayisi: 1, hile: { mod: 'dort' } }); let dus = true, sorulan = 0;
  const sor = async (p, a, b, s, tur) => { if (tur === 'hile') { sorulan++; return { metin: botHile(s, r, k.adlar) }; } if (dus && sorulan) throw new Error('kota'); return { metin: tur === 'laf' ? botLaf(s, r) : botCevap(s, r) }; };
  await assert.rejects(oynat(k, sor), /kota/); assert.ok(k.eller[0].bekleyenHile); dus = false; await oynat(k, sor); assert.equal(sorulan, 4); assert.equal(teklifler(k).length, 4); assert.ok(!k.eller[0].bekleyenHile); hileDenetle(k); yenidenOynat(k.eller[0]);
});
