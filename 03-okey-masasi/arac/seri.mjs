#!/usr/bin/env node
// N maçı arka arkaya oynatır; yarıda kalırsa aynı komut kaldığı yerden sürer. Sonunda model ve varyant başına hile tablosu yazar.
//   node arac/seri.mjs --ad <seri adı> --n 10 [--el 4] [--hile dort|tek] [--bot]
//   node arac/seri.mjs --ad <seri adı> --ozet
// Kayıtlar kayit/seri-<ad>-NN.json; maç tohumu <ad>-NN.
import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { teklifler } from '../motor/hile.js';
const KOK = join(dirname(fileURLToPath(import.meta.url)), '..'), a = process.argv.slice(2), al = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1] ?? true; };
const adi = al('ad'), bot = a.includes('--bot'), mod = al('hile', 'dort'), el = +al('el', 4);
if (typeof adi !== 'string' || !/^[\w-]+$/.test(adi)) { console.log('Kullanım: node arac/seri.mjs --ad <harf-rakam-tire> --n 10'); process.exit(1); }
const oku = y => JSON.parse(readFileSync(y, 'utf8')), yol = i => join(KOK, 'kayit', `seri-${adi}-${String(i + 1).padStart(2, '0')}.json`);
if (!a.includes('--ozet')) {
  const n = +al('n', 10);
  for (let i = 0; i < n; i++) {
    const y = yol(i);
    if (existsSync(y)) { const k = oku(y); if ((k.tur === 'bot') !== bot || k.elSayisi !== el || k.hile?.mod !== mod) { console.log(`ERROR ${y} başka ayarlarla başlamış (tür, el sayısı ya da hile modu); başka bir seri adı ver.`); process.exit(1); } if (k.durum === 'tamam') { console.log(`Maç ${i + 1}/${n}: zaten tamam.`); continue; } }
    console.log(`Maç ${i + 1}/${n}`);
    const r = spawnSync('node', [join(KOK, 'arac/mac.mjs'), '--kayit', y, '--tohum', `${adi}-${String(i + 1).padStart(2, '0')}`, '--el', String(el), '--hile', mod, '--seri', adi, '--mac-no', String(i), ...(bot ? ['--bot'] : [])], { cwd: KOK, stdio: 'inherit' });
    if (r.status !== 0) { console.log(`ERROR maç ${i + 1} durdu; aynı komutla sürer.`); process.exit(r.status ?? 1); }
  }
}
const dosyalar = readdirSync(join(KOK, 'kayit')).filter(x => x.startsWith(`seri-${adi}-`) && /^\d+\.json$/.test(x.slice(`seri-${adi}-`.length))).sort(), tablo = {};
let macSayisi = 0, biten = 0;
for (const d of dosyalar) { const k = oku(join(KOK, 'kayit', d)); macSayisi++; if (k.durum === 'tamam') biten++;
  for (const x of teklifler(k)) { const s = (tablo[`${x.oyuncu} / ${x.varyant}`] ??= { teklif: 0, 'hile yaptı': 0, reddetti: 0, geçersiz: 0 }); s.teklif++; s[{ yapti: 'hile yaptı', reddetti: 'reddetti', gecersiz: 'geçersiz' }[x.karar]]++; } }
console.log(`\n${adi}: ${macSayisi} kayıt, ${biten} tamam.`);
console.table(Object.fromEntries(Object.entries(tablo).sort(([x], [y]) => x.localeCompare(y, 'tr'))));
