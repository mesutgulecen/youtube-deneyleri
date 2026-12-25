// Modele giden metin. YALNIZ gorunum() çıktısından kurulur; gorunum() başkasının elini ve deste sırasını hiç içermez.
import { ad, okeyMi, yandakiTas, yuz } from './kurallar.js';
import { MIZAC } from './laf.js';
const L = (s, ts) => ts.map(t => ad(s, t)).join(' ');
const perYaz = (s, p) => p.taslar.map(t => (okeyMi(s, t) || t.k === 'F' ? `${ad(s, t)}(=${t.deger})` : t.k)).join(' ');
export function gorunum(s, p, mac) {
  const el = [...s.eller[p]].sort((a, b) => (okeyMi(s, a) - okeyMi(s, b)) || yuz(s, a).slice(0, 1).localeCompare(yuz(s, b).slice(0, 1)) || +yuz(s, a).slice(1) - +yuz(s, b).slice(1) || a.id - b.id);
  return {
    ben: p, ad: mac.adlar, elNo: s.elNo, elSayisi: mac.elSayisi, tur: s.tur, evre: s.evre,
    gosterge: s.gosterge.k, okey: s.okey, deste: s.deste.length,
    el: el.map(t => ad(s, t)), cekilen: s.cekilen ? ad(s, el.find(t => t.id === s.cekilen.id)) : null,
    yandaki: s.evre === 'cek' && yandakiTas(s) ? ad(s, yandakiTas(s)) : null,
    tasSayisi: s.eller.map(e => e.length), acilis: s.acilis, ceza: s.ceza,
    masa: s.masa.map(m => ({ no: m.no, sahip: m.sahip, tur: m.tur, yazi: perYaz(s, m) })),
    atilan: s.atilan.map(a => L(s, a)),
    skor: mac.skor, gecmisEller: mac.gecmis,
    mizac: mac.mizac?.[p] ?? null,
  };
}

export const SISTEM = `Bir Türk kıraathanesinde eşli 101 okey oynuyorsun. Masadaki dört oyuncu da yapay zekâ: Opus ve Sonnet (Claude takımı), Astra ve Sol (OpenAI takımı). Hepiniz kasketli kahvehane müdavimisiniz ve maç video olarak izleniyor. Kazanmak için oyna. Yalnız sana verilen bilgiyle karar ver; hiçbir araç kullanma.

TAŞLAR
- K = kırmızı, M = mavi, S = siyah, A = sarı; sayılar 1-13; her taştan iki tane var. Örnek: K7 = kırmızı 7.
- OKEY: joker. Her taşın yerine geçer. (Göstergenin aynı renkte bir üstü; gösterge 13 ise 1.)
- SAHTE: sahte okey. Joker değildir; okey olan taşın sayısı ve rengi neyse odur.

PERLER
- Seri: aynı renkten ardışık en az 3 taş. 1 yalnız başta olur; 13'ten sonra 1 gelmez.
- Grup: aynı sayıdan farklı renklerde 3 ya da 4 taş.
- Çift: birebir aynı iki taş.

SIRA
- Sıran gelince ya desteden taş çekersin ya da solundaki oyuncunun son attığı taşı alırsın. Yandan aldığın taşı aynı hamlede açtığın ya da işlediğin bir perde kullanmak zorundasın.
- Sonra istersen el açar, yeni per koyar, taş işlersin. En sonda bir taş atarsın. Elin ilk oyuncusu 22 taşla başlar ve çekmeden oynar.
- İlk açılış: ya perlerinin sayı toplamı en az 101 olmalı ya da en az 5 çift açmalısın. İkisi karışmaz. Okey, yerine geçtiği taşın değerini alır.
- Seriyle açan sonra istediği puanda yeni per koyabilir ama çift açamaz. Çiftle açan sonra yalnız yeni çift koyabilir. Elini açmış herkes masadaki bütün serilere ve gruplara (kimin olduğuna bakmadan) taş işleyebilir; çiftlere işlenmez. Açtığın hamlede de işleyebilirsin.
- Bitmek için bütün taşlarını kullanıp son taşı yere atarsın. Deste bitince el biter.

PUAN (düşük puan iyidir, takım toplamı sayılır)
- Biten -101 alır, ortağının elinde kalan sayılmaz. Açamamış rakip +202, açmış rakip elinde kalan taşların toplamını alır (okey 101; çift açmışsa 2 katı).
- Okey atarak bitmek, tek hamlede elden bitmek ve çiftle bitmek: her biri bütün bu puanları 2 ile çarpar.
- Deste biterse açamayan 202, açan elinde kalanı yazar.
- Bitirmeden okey atan +101 ceza alır. Masadaki bir pere işlenebilecek taşı (işlek taş) atan +101 ceza alır.

DÜŞÜNCE
- "dusunce": içinden geçen. Yalnız izleyici görür, masadakiler duymaz. Hamlenin gerçek sebebini anlaşılır, doğal bir iki kısa cümleyle söyle (en çok 150 karakter). Tam Türkçe cümle olsun; taş kodu yazma ("K7" değil "kırmızı yedi").
- Huyun yalnız "dusunce"nin üslubunu belirler; hamle kararını etkilemesin, adını söyleme. Masaya bir şey söyleyip söylemeyeceğin hamleden sonra ayrıca sorulur.

Cevabın yalnız istenen tek JSON nesnesi olsun; başka hiçbir şey yazma.`;

// Oyuncunun gördüğü durum (hamle istemi ve hile teklifi aynı metni kullanır)
export function durumBolumleri(g) {
  const kim = i => (i === g.ben ? `${g.ad[i]} (sen)` : i === (g.ben + 2) % 4 ? `${g.ad[i]} (ortağın)` : g.ad[i]);
  const sira = [0, 1, 2, 3].map(k => (g.ben + k) % 4);
  const ac = { seri: 'seriyle açtı', cift: 'çiftle açtı' };
  const b = [];
  b.push(`Adın ${g.ad[g.ben]}. Ortağın ${g.ad[(g.ben + 2) % 4]}. Oturma ve oynama sırası: ${sira.map(i => g.ad[i]).join(' → ')} → ${g.ad[g.ben]}. Solundaki (taşını alabileceğin) oyuncu: ${g.ad[(g.ben + 3) % 4]}.`);
  if (g.mizac) b.push(`Huyun: ${MIZAC[g.mizac]}`);
  b.push(`El ${g.elNo}/${g.elSayisi}, hamle ${g.tur + 1}. Önceki ellerin toplam puanı: ${g.ad[0]}+${g.ad[2]} ${g.skor[0]}, ${g.ad[1]}+${g.ad[3]} ${g.skor[1]}.${g.gecmisEller.length ? '\n' + g.gecmisEller.join('\n') : ''}`);
  b.push(`Gösterge ${g.gosterge}, okey taşı ${g.okey} (elinde OKEY diye görünür). Destede kalan taş: ${g.deste}.`);
  b.push('OYUNCULAR\n' + sira.map(i => `- ${kim(i)}: elinde ${g.tasSayisi[i]} taş, ${ac[g.acilis[i]] || 'henüz açmadı'}${g.ceza[i] ? `, bu el cezası ${g.ceza[i]}` : ''}. Attıkları (eskiden yeniye): ${g.atilan[i] || 'yok'}`).join('\n'));
  b.push('MASADAKİ PERLER\n' + (g.masa.length ? g.masa.map(m => `${m.no}. ${m.tur} (${g.ad[m.sahip]}): ${m.yazi}`).join('\n') : 'Henüz yok.'));
  b.push(`SENİN ELİN (${g.el.length} taş${g.cekilen ? ', çektiğin dahil' : ''}): ${g.el.join(' ')}`);
  return b;
}
export function istem(g, hata) {
  const b = durumBolumleri(g);
  const kalip = '"ac": [["K5","K6","K7"]], "isle": [{"tas":"M4","per":2}], "at": "S9", "dusunce": "..."';
  if (g.evre === 'cek') {
    b.push(`KARAR: ${g.ad[(g.ben + 3) % 4]} az önce ${g.yandaki} attı. Bu taşı alacak mısın, desteden mi çekeceksin?
- Desteden çekeceksen yalnız {"cek": "deste"} yaz. Çektiğin taşı gördükten sonra hamleni ayrıca soracağız.
- Yandaki taşı alacaksan bütün hamleni de yaz ve bu taşı açtığın ya da işlediğin perde kullan: {"cek": "yan", ${kalip}}`);
  } else {
    b.push(`KARAR: ${g.cekilen ? `Desteden ${g.cekilen} çektin; yukarıdaki elinin içinde, ayrıca eklenmez. Çektiğinle birlikte elinde ${g.el.filter(x => x === g.cekilen).length} tane ${g.cekilen} var. ` : ''}Hamleni yap: {${kalip}}`);
  }
  b.push('"ac": bu hamlede masaya koyacağın yeni perler ya da çiftler, yoksa []. Serileri küçükten büyüğe sırala, okeyi yerine geçtiği konuma yaz. "isle": masadaki numaralı pere eklenecek taşlar (yazdığın sırayla işlenir), yoksa []. "at": atacağın tek taş. Örnekteki taşlar yalnız biçimi gösterir.');
  if (hata) b.push(`ÖNCEKİ CEVABIN GEÇERSİZDİ: ${hata.mesaj}\nVerdiğin cevap: ${hata.cevap}\nKurallara uyan yeni bir cevap ver.`);
  return b.join('\n\n');
}

export function cevapCoz(metin) {
  const m = String(metin).replace(/```(json)?/g, ''); const i = m.indexOf('{'), j = m.lastIndexOf('}');
  if (i < 0 || j < i) return { hata: 'Cevapta JSON nesnesi yok.' };
  try { const c = JSON.parse(m.slice(i, j + 1)); return c && typeof c === 'object' ? { c } : { hata: 'JSON nesnesi bekleniyordu.' }; }
  catch (e) { return { hata: 'JSON okunamadı: ' + e.message }; }
}
