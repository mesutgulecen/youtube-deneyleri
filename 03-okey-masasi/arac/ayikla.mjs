// Kayda kişisel bilgi girmesin: e-posta adresi ve ev klasörü yolu yazmadan önce ayıklanır. Dosyaya da uygulanır: node arac/ayikla.mjs kayit/x.json …
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
const EPOSTA = /[\p{L}\p{N}._%+-]+(?:@|\\u0040|%40)[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
export const ayikla = m => m.replace(EPOSTA, '[e-posta]').replaceAll(homedir(), '[ev]');
export const say = m => (m.match(EPOSTA) || []).length + m.split(homedir()).length - 1;
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const y of process.argv.slice(2)) { const m = readFileSync(y, 'utf8'), n = say(m); if (n) writeFileSync(y, ayikla(m)); console.log(`${y}: ${n} yer ayıklandı, kalan ${say(readFileSync(y, 'utf8'))}`); }
