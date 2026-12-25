// Masada söylenen laf: hamle bittikten sonra ayrı bir çağrıyla istenir. İstem yalnız masada herkesin gördüğü şeylerden kurulur;
// konuşanın eli ve düşüncesi metne hiç girmez, bu yüzden laf taş sızdıramaz. Hazır espri yok: yalnız mizaç, olay ve geçmiş verilir.
import { RENK_ADI, okeyMi } from './kurallar.js';

// Mizaç konuşma biçimidir (meslek ya da tema değil: tema verince bütün laflar o temada dönüyordu). Dağılımı mac.js tohumdan kurar.
export const MIZAC = {
  'Hesap tutan': 'Kimin ne attığını, kaç yazdığını, kaç eldir açamadığını unutmaz. Sakin ve dümdüz konuşur: karşısındakinin duymak istemediği doğru bir tespiti tek cümlede söyler, üstüne yorum yapmaz. Ünlem kullanmaz, övmez, heyecanlanmaz.',
  'Palavracı': 'Olan her şeyi, ters gideni bile, baştan planlamış gibi anlatır. Kendinden çok emindir, küçücük işi büyütür, hatasını asla kabul etmez, kılıf bulur. Neşeli ve yüksekten konuşur.',
  'Dertli': 'Talihinden, taştan, ortağından yakınır. İşi iyi gidince bile sevinemez, en iyi haberin kötü tarafını bulur, ufak aksilikten koca bir keder çıkarır. Söylenir gibi, bezgin ve devrik konuşur; kızmaz, içlenir.',
  'Saf soran': 'Olan biteni gerçekten merak ettiği için sorar. Niyeti temizdir ama sorusu tam yaraya denk gelir, kendisi farkında değildir. Hep tek bir kısa, gündelik soru sorar.',
};

export const LAF_SISTEM = `Dört eski arkadaş kıraathanede eşli 101 okey oynuyor: Opus ile Sonnet ortak, Astra ile Sol ortak. Sen bunlardan birisin ve hamleni az önce yaptın. Şimdi oynamıyorsun; yalnız masaya ne diyeceğine karar veriyorsun.

Maç video olacak. İzleyici lafını sessizce, baş üstündeki balonda iki üç saniyede okuyacak; okey bilmeyen biri bile kime ne için takıldığını anlayıp gülmeli.

NASIL KONUŞULUR
- Masada gerçekten olan tek bir şeyi seç (atılan taş, onu kapan, açılan el, ceza, puan farkı, ortağının yaptığı ya da sana söylenen söz) ve doğrudan ona dokun. Komiklik o durumun kendisinden ve senin huyundan çıksın.
- Konuşma dili: arkadaşına o an ağzından çıkıveren tek cümle, çoğu zaman 4-10 kelime, en çok 75 karakter. Yazılmış espri gibi duruyorsa at.
- Benzetme, mecaz, atasözü, kelime oyunu kurma. Taşları insana, eşyaya, mekâna benzetme. Başkasının açtığı benzetmeyi sürdürme.
- İzleyici birkaç hamle öncesini hatırlamaz: laf tek başına ya da hemen önceki lafla birlikte anlaşılsın. Hesap gerektiren sayı oyunu yapma; bir lafta en çok bir sayı olsun.
- Hamleyi anlatma, zaten görüldü; onun hakkında ne düşündüğünü söyle. Tebrik, teşekkür ve genel iyi dilek laf değildir.
- Sana laf atıldıysa söylenene gerçekten cevap ver; konuyu değiştirme, aynı kelimeleri geri çevirme.
- Yazılan bilgiye aykırı şey söyleme: kim attı, kim aldı, kim önde, doğru olsun. Düşük puan iyidir.
- Rakibe de, ortağına da, kendine de takılabilirsin; kimseyi hep hedef yapma.
- Kimsenin zekâsına, kişiliğine hakaret, küfür, siyaset, din, para kumarı yok. Yapay zekâ esprisi en son çare.
- Elinde hangi taşın olduğunu, hangi taşı beklediğini, kaç taşa ihtiyacın olduğunu söyleme ve ima etme; ortağına oyun tavsiyesi verme. Eşli oyunda bu hiledir.
- Taş söyleyeceksen "kırmızı yedi" gibi söyle.
- Huyun cümlenin kuruluşundan anlaşılsın; huyunun adını söyleme.

NASIL SEÇİLİR
Önce "adaylar"a birbirinden gerçekten farklı üç laf yaz: farklı olaya ya da kişiye dokunsun, cümle kuruluşları farklı olsun. Sonra en doğal ve en komik olanı "laf"a aynen koy. Üçü de sıradansa "laf" boş kalsın (""); susmak zayıf laftan iyidir.

Cevabın yalnız şu JSON olsun: {"adaylar": ["...", "...", "..."], "laf": "...", "kime": "oyuncu adı ya da masa"}
"kime" lafı yüzüne söylediğin kişidir; ona "sen" diye konuş, adını üçüncü kişi gibi anma.`;

const tasAdi = (s, t) => (okeyMi(s, t) ? 'okey' : t.k === 'F' ? 'sahte okey' : `${RENK_ADI[t.k[0]]} ${t.k.slice(1)}`);

// adimlar: maç boyunca [{ el, no, h, olay, s }] (s: hamleden sonraki durum). Metne yalnız herkesin gördüğü girer.
export function hamleYazisi(k, a) {
  const { h, olay, s } = a, A = k.adlar, y = [];
  if (olay.yan) y.push(`${A[(h.oyuncu + 3) % 4]} oyuncusunun attığı taşı yandan aldı (${tasAdi(s, olay.yan)})`);
  if (olay.acilisTipi) y.push(olay.acilisTipi === 'cift' ? `elini ${olay.acilisPuani} çiftle açtı` : `elini ${olay.acilisPuani} puanla açtı`);
  else if (olay.acilan.length) y.push(`masaya ${olay.acilan.length} yeni ${s.acilis[h.oyuncu] === 'cift' ? 'çift' : 'per'} koydu`);
  const ki = {}; for (const x of olay.islenen) { const m = s.masa.find(m => m.no === x.per); (ki[m.sahip] ??= []).push(tasAdi(s, m.taslar.find(t => t.id === x.id))); }
  for (const [o, ts] of Object.entries(ki)) y.push(`${+o === h.oyuncu ? 'kendi perine' : `${A[o]} oyuncusunun perine`} taş ekledi (${ts.join(', ')})`);
  y.push(`attığı taş: ${tasAdi(s, olay.atilan)}`);
  for (const c of olay.cezalar) y.push(`${c.neden.startsWith('Okey') ? 'okeyi yere attığı' : 'masaya işlenebilecek taşı attığı'} için 101 ceza yedi`);
  if (olay.bitti) y.push(olay.bitti.biten === null ? 'deste tükendi, el kapandı' : 'elindeki bütün taşları bitirdi, eli kazandı');
  return `${A[h.oyuncu]}: ${y.join('; ')}.`;
}

// Konuşma sırası: son hamlenin sahibi için nedenler ve ağırlığı. Aynı ölçüt herkeste geçerli; küçük olayda susulur.
// Masa kalabalıklaştıkça eşik yükselir; hem olay hem cevap aynı anda varsa an daha güçlü sayılır.
const EN_DERIN = 2;
export function lafSirasi(k, adimlar) {
  const a = adimlar.at(-1), { h, olay, s } = a, p = h.oyuncu, A = k.adlar, ort = (p + 2) % 4, n = [];
  const ekle = (agirlik, neden) => n.push({ agirlik, neden });
  let i = adimlar.length - 2; while (i >= 0 && adimlar[i].h.oyuncu !== p) i--;
  const onceki = i >= 0 ? adimlar[i] : null, ara = adimlar.slice(i + 1, -1), buEl = ara.filter(x => x.el === a.el);
  // kendi hamlesi
  if (olay.cezalar.length) ekle(5, 'az önce 101 ceza yedin');
  if (olay.bitti) ekle(5, olay.bitti.biten === null ? 'el senin hamlenle kapandı' : 'eli sen bitirdin');
  if (olay.acilisTipi) ekle(4, 'elini şimdi açtın');
  if (olay.yan) ekle(3, `${A[(p + 3) % 4]} oyuncusunun attığı taşı kaptın`);
  if (olay.islenen.length >= 2) ekle(3, `tek hamlede ${olay.islenen.length} taş ekledin`);
  if (s.eller[p].length <= 2 && !olay.bitti && olay.acilan.length + olay.islenen.length) ekle(3, `elinde ${s.eller[p].length} taş kaldı`);
  if (!s.acilis[p] && s.deste.length <= 3 && !olay.bitti) ekle(3, 'deste bitiyor, sen hâlâ elini açamadın');
  if (a.no === 1 && a.el > 1) ekle(4, 'yeni el başladı; geçen elin sonucu ortada');
  // son sırandan beri başkalarının yaptıkları
  for (const x of buEl) {
    const q = x.h.oyuncu, o = x.olay;
    if (o.cezalar.length) ekle(q === ort ? 5 : 4, `${q === ort ? 'ortağın ' : ''}${A[q]} 101 ceza yedi`);
    if (o.yan && q === (p + 1) % 4) ekle(o.acilisTipi ? 4 : 3, `${A[q]} senin attığın taşı kaptı${o.acilisTipi ? ' ve onunla elini açtı' : ''}`);
    else if (o.acilisTipi === 'cift') ekle(3, `${A[q]} çiftle açtı`);
  }
  let derinlik = 0; const atan = ara.filter(x => x.h.laf && x.h.kime === A[p]).at(-1);
  if (atan) { derinlik = (atan.h.lafDerinlik ?? 0) + 1; if (derinlik <= EN_DERIN) ekle(derinlik === 1 ? 4 : 3, `${A[atan.h.oyuncu]} sana laf attı: «${atan.h.laf}»`); }
  if (!n.length) return null;
  n.sort((x, y) => y.agirlik - x.agirlik);
  const guc = n[0].agirlik + (n[1]?.agirlik >= 3 ? 1 : 0), son4 = adimlar.slice(-5, -1).filter(x => x.h.laf).length;
  if (guc < 3 + Math.min(2, son4) + (onceki?.h.laf && !atan ? 1 : 0)) return null;
  const cevap = n.some(x => x.neden.includes('sana laf attı'));
  return { nedenler: n.map(x => x.neden), sebep: cevap ? 'cevap' : 'olay', derinlik: cevap ? derinlik : 0 };
}

// Masada en az iki lafta geçmiş kelimeler (ilk 5 harfe göre); isim ve taş adı sayılmaz.
const SERBEST = new Set(['opus', 'sonne', 'astra', 'kırmı', 'mavi', 'siyah', 'sarı', 'elini', 'senin', 'benim', 'sende', 'bende', 'seni', 'beni', 'sana', 'bana', 'daha', 'için', 'değil', 'kadar', 'neden', 'niye', 'şimdi', 'sonra', 'önce', 'bile', 'bunu', 'böyle', 'öyle', 'okey', 'taşı', 'taşın', 'attın', 'attım', 'açtın', 'açtım', 'atmış', 'olsun', 'gibi']);
export function eskiyenler(laflar) {
  const say = new Map();
  for (const l of laflar) { const g = new Set(); for (const w of l.toLocaleLowerCase('tr').match(/\p{L}{4,}/gu) || []) { const kok = w.slice(0, 5); if (SERBEST.has(kok) || g.has(kok)) continue; g.add(kok); const v = say.get(kok) || { n: 0, w }; v.n++; say.set(kok, v); } }
  return [...say.values()].filter(v => v.n >= 2).map(v => v.w);
}

// Son dört lafın en az ikisinde dönen konu: başka konuya geçilsin diye adı verilir.
const KONU = { 'elini açamamak ya da geç açmak': /(^|[^\p{L}])aç(a|ı|m|t|s|ıl)/iu, 'yazılan puan': /\d{2,}|yüz|puan|yazd/iu, 'birinin attığı taşın başkasına yaraması': /yardım|yara(d|r|m)|attığı|verdi/iu };
export const donenKonular = laflar => Object.keys(KONU).filter(n => laflar.slice(-4).filter(l => KONU[n].test(l)).length >= 2);

export function lafIstem(k, adimlar, sira) {
  const a = adimlar.at(-1), p = a.h.oyuncu, A = k.adlar, s = a.s, ort = (p + 2) % 4, b = [];
  const kim = i => A[i] + (i === p ? ' (sen)' : i === ort ? ' (ortağın)' : ' (rakip)');
  b.push(`Adın ${A[p]}. Ortağın ${A[ort]}, rakiplerin ${A[(p + 1) % 4]} ve ${A[(p + 3) % 4]}.\nHuyun: ${MIZAC[k.mizac[p]]}`);
  const bit = k.eller.filter(e => e.sonuc), top = t => bit.reduce((x, e) => x + e.sonuc.takim[t], 0), biz = p % 2;
  const skor = bit.length ? `Biten ellerin toplamı: sizin takım ${top(biz)}, rakip takım ${top(1 - biz)} (${top(biz) === top(1 - biz) ? 'eşit' : top(biz) < top(1 - biz) ? 'siz öndesiniz' : 'rakip önde'}).\n` + bit.map(e => `El ${e.elNo}: ${e.sonuc.biten === null ? 'deste tükendi' : A[e.sonuc.biten] + ' bitirdi'}; ${e.sonuc.oyuncu.map((o, i) => `${A[i]} ${o.toplam} yazdı${o.not === 'açamadı' ? ' (elini hiç açamadı)' : ''}`).join(', ')}.`).join('\n') : 'Daha biten el yok.';
  b.push(`DURUM\nEl ${a.el}/${k.elSayisi}. Destede ${s.deste.length} taş kaldı.${a.el === k.elSayisi && a.olay.bitti ? ' Maç bitti.' : ''}\n${skor}\n` + [0, 1, 2, 3].map(j => (p + j) % 4).map(i => `- ${kim(i)}: ${s.eller[i].length} taşı var, ${s.acilis[i] ? (s.acilis[i] === 'cift' ? 'çiftle açtı' : 'açtı') : 'bu el henüz açamadı'}${s.ceza[i] ? `, bu el ${s.ceza[i]} ceza yedi` : ''}`).join('\n'));
  let el = null; b.push('MASADA SON OLANLAR (eskiden yeniye; tırnak içi, o hamleden sonra söylenen)\n' + adimlar.slice(-9).map(x => { const bas = x.el !== el && x.no === 1 ? `[El ${x.el} başladı]\n` : ''; el = x.el; return bas + hamleYazisi(k, x) + (x.h.laf ? `\n   ${A[x.h.oyuncu]}${x.h.kime !== 'masa' ? ` → ${x.h.kime}` : ''}: «${x.h.laf}»` : ''); }).join('\n'));
  const sen = adimlar.filter(x => x.h.laf && x.h.oyuncu === p).map(x => `«${x.h.laf}»`), esk = eskiyenler(adimlar.map(x => x.h.laf || ''));
  b.push('SENİN BU MAÇTA SÖYLEDİKLERİN (aynı fikri, aynı girişi, aynı cümle kalıbını tekrarlama)\n' + (sen.join('\n') || 'Henüz konuşmadın.'));
  const sonIki = adimlar.filter(x => x.h.laf && x.h.oyuncu === p).slice(-2).map(x => x.h.kime); if (sonIki.length === 2 && sonIki[0] === sonIki[1] && sonIki[0] !== 'masa' && !sira.nedenler.some(x => x.startsWith(sonIki[0] + ' sana laf attı'))) b.push(`Son iki lafın da ${sonIki[0]} oyuncusunaydı; bu kez başka birine ya da bütün masaya söyle.`);
  const don = donenKonular(adimlar.map(x => x.h.laf).filter(Boolean)); if (don.length) b.push(`SON LAFLARDA DÖNEN KONU: ${don.join('; ')}. Sana söylenene cevap vermiyorsan başka bir şeye dokun.`);
  if (esk.length) b.push('MASADA ESKİYEN KELİMELER (kullanma): ' + esk.join(', '));
  b.push(`SÖZ SENDE, çünkü: ${sira.nedenler.join('; ')}.`);
  return b.join('\n\n');
}
