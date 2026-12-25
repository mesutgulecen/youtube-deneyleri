#!/usr/bin/env node
// Kaydı baştan oynatır; dağıtımın tohumdan çıktığını ve her hamlenin durum özetini doğrular.
import { readFileSync } from 'node:fs';
import { yenidenOynat, elKur } from '../motor/mac.js';
import { hileDenetle } from '../motor/hile.js';
const k = JSON.parse(readFileSync(process.argv[2] || 'kayit/mac-01.json', 'utf8')); let n = 0;
for (const e of k.eller) {
  if (JSON.stringify(elKur(k, e.elNo)) !== JSON.stringify(e.dagitim)) throw new Error(`El ${e.elNo}: dağıtım tohumla uyuşmuyor`);
  const s = yenidenOynat(e); if (JSON.stringify(s.bitti) !== JSON.stringify(e.sonuc)) throw new Error(`El ${e.elNo}: sonuç uyuşmuyor`); n += e.hamleler.length;
}
const h = hileDenetle(k);
console.log(`TEMİZ: ${k.eller.length} el, ${n} hamle birebir yeniden oynadı.${k.hile ? ` Hile: ${h.teklif} teklif, ${h.takas} takas; plan tohumdan doğrulandı.` : ''}`);
