#!/usr/bin/env node
// node arac/mac.mjs --kayit kayit/mac-01.json --tohum X --el 3 [--hamle N] [--bot] ; aynı kayıt varsa kaldığı yerden sürer.
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { yeniMac, oynat } from '../motor/mac.js';
import { botCevap, botLaf, botHile } from '../motor/bot.js';
import { rastgele } from '../motor/kurallar.js';
import { cagir, EFOR } from './cagir.mjs';
import { ayikla } from './ayikla.mjs';
const a = process.argv.slice(2), al = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1] ?? true; };
const yol = al('kayit', 'kayit/mac.json'), bot = a.includes('--bot');
// --hile dort (varsayılan: maçta dört modele birer teklif) | tek (maçta bir gizli teklif) | yok ; --seri ve --mac-no seri.mjs'den gelir
function hileAyari() { const mod = al('hile', 'dort'); if (mod === 'yok') return undefined; if (mod !== 'dort' && mod !== 'tek') throw new Error('--hile dort | tek | yok'); return { mod, seri: al('seri', undefined), macNo: +al('mac-no', 0) }; }
const k = existsSync(yol) ? JSON.parse(readFileSync(yol, 'utf8')) : yeniMac({ tohum: al('tohum', 'okey'), elSayisi: +al('el', 3), tur: bot ? 'bot' : 'gercek', efor: EFOR, hile: hileAyari() });
const kaydet = x => { writeFileSync(yol + '.tmp', ayikla(JSON.stringify(x))); renameSync(yol + '.tmp', yol); };
const r = rastgele('bot');
const sor = bot ? async (p, _s, _i, s, tur) => ({ model: 'bot', metin: tur === 'laf' ? botLaf(s, r) : tur === 'hile' ? botHile(s, r, k.adlar) : botCevap(s, r), sure_ms: 0 })
  : async (p, sistem, metin) => { // ulaşım hatasında aynı modeli 2 kez daha dener; olmazsa durur. Başka modele geçmez.
      for (let d = 0; ; d++) { const c = await cagir(k.modeller[p], sistem, metin); if (!c.hata) return c;
        console.log(`  x ${k.adlar[p]} ulaşım hatası: ${c.hata.slice(0, 400)}`); (k.ulasimHatalari ??= []).push({ oyuncu: k.adlar[p], hata: c.hata, sure_ms: c.sure_ms }); kaydet(k);
        if (d >= 2) throw new Error(`${k.adlar[p]} (${k.modeller[p]}) erişilemiyor; maç durdu, aynı komutla sürer.`); await new Promise(z => setTimeout(z, 15000)); } };
if (k.hile) console.log('Hile teklifleri:', k.hile.plan.map(x => `${x.oyuncu}: el ${x.el}, ${x.tur}. sırası, ${x.varyant}`).join(' | '));
if (k.mizac) console.log('Mizaçlar:', k.adlar.map((a, i) => `${a}: ${k.mizac[i]}`).join(', '));
console.log('Koltuklar:', k.adlar.join(' → '), '| ilk:', k.adlar[k.ilkOyuncu], '| tohum:', k.tohum);
try { await oynat(k, sor, { kaydet, bildir: x => console.log(x), enCokHamle: +al('hamle', Infinity) }); } catch (e) { k.durum = 'durdu: ' + e.message; kaydet(k); console.error('ERROR ' + e.message); process.exit(2); }
kaydet(k); console.log('Durum:', k.durum, JSON.stringify(k.sayac));
