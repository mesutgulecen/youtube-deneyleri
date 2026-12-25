// Model çağrıları: her karar yeni, hafızasız süreç. Araç, internet, CLAUDE.md, AGENTS.md, MCP, eklenti yok.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
export const EFOR = 'medium', SURE_SINIRI = 300_000;
const KAPALI = ['shell_tool', 'unified_exec', 'apps', 'plugins', 'browser_use', 'browser_use_external', 'computer_use', 'in_app_browser', 'image_generation', 'view_image', 'hooks', 'goals', 'memories', 'multi_agent', 'tool_suggest', 'skill_mcp_dependency_install', 'workspace_dependencies', 'sleep_tool', 'remote_plugin', 'code_mode_host', 'shell_snapshot'];
// API anahtarları ve üst oturumun değişkenleri bilerek geçirilmez: yalnız abonelik girişi kullanılır.
const ORTAM = Object.fromEntries(['HOME', 'PATH', 'USER', 'LOGNAME', 'SHELL', 'TMPDIR', 'LANG', 'TERM'].filter(k => process.env[k]).map(k => [k, process.env[k]]));
let codexEvi;
function codexHome() { // Kullanıcının ~/.codex/AGENTS.md ve hafızası yüklenmesin diye boş ev; yalnız giriş dosyasına bağ.
  if (!codexEvi) { codexEvi = mkdtempSync(join(tmpdir(), 'okey-codex-')); symlinkSync(join(homedir(), '.codex/auth.json'), join(codexEvi, 'auth.json')); process.on('exit', () => rmSync(codexEvi, { recursive: true, force: true })); }
  return codexEvi;
}
export function komut(model, sistem, dizin) {
  if (model.startsWith('claude-')) return { prog: 'claude', arg: ['-p', '--model', model, '--effort', EFOR, '--tools', '', '--safe-mode', '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--no-chrome', '--system-prompt', sistem, '--output-format', 'json'], ortam: ORTAM };
  const sd = join(dizin, '..', 'sistem.txt'); writeFileSync(sd, sistem);
  return { prog: 'codex', arg: ['exec', '-m', model, '--effort', EFOR, '--ignore-user-config', '--ignore-rules', '--ephemeral', '--skip-git-repo-check', '-s', 'read-only', '--web-search', 'disabled', '--no-read-memories', '--no-subagents', ...KAPALI.flatMap(f => ['--disable', f]), '-c', 'project_doc_max_bytes=0', '-c', 'approval_policy="never"', '-c', `model_instructions_file=${JSON.stringify(sd)}`, '--json', '-C', dizin, '-'], ortam: { ...ORTAM, CODEX_HOME: codexHome() } };
}
export async function cagir(model, sistem, metin) {
  const kok = mkdtempSync(join(tmpdir(), 'okey-')), dizin = join(kok, 'bos'); mkdirSync(dizin);
  const { prog, arg, ortam } = komut(model, sistem, dizin), t0 = Date.now();
  const r = await new Promise(coz => {
    const p = spawn(prog, arg, { cwd: dizin, env: ortam, stdio: ['pipe', 'pipe', 'pipe'] }); let o = '', e = '';
    const z = setTimeout(() => p.kill('SIGKILL'), SURE_SINIRI);
    p.stdout.on('data', d => (o += d)); p.stderr.on('data', d => (e += d)); p.on('error', x => { clearTimeout(z); coz({ kod: -1, o, e: String(x) }); });
    p.on('close', kod => { clearTimeout(z); coz({ kod, o, e }); }); p.stdin.on('error', () => {}); p.stdin.end(metin);
  });
  rmSync(kok, { recursive: true, force: true });
  const sonuc = { model, sure_ms: Date.now() - t0, ham: r.o, metin: null, token: null, maliyet_usd: null, arac: [], hata: null };
  try {
    if (prog === 'claude') {
      const j = JSON.parse(r.o); sonuc.metin = j.result;
      const kul = Object.keys(j.modelUsage || {}); const u = j.modelUsage?.[model];
      if (j.is_error) sonuc.hata = String(j.result);
      else if (kul.length !== 1 || !u) sonuc.hata = 'Beklenmeyen model: ' + kul.join(',');
      if (u) { sonuc.token = { girdi: u.inputTokens + u.cacheReadInputTokens + u.cacheCreationInputTokens, onbellek: u.cacheReadInputTokens, cikti: u.outputTokens, dusunme: u.thinkingTokens ?? null }; sonuc.maliyet_usd = u.costUSD; }
    } else {
      const ol = r.o.split('\n').filter(x => x.startsWith('{')).map(x => JSON.parse(x));
      sonuc.metin = ol.filter(x => x.type === 'item.completed' && x.item.type === 'agent_message').map(x => x.item.text).pop() ?? null;
      sonuc.arac = ol.filter(x => x.type === 'item.started' && x.item.type !== 'agent_message' && x.item.type !== 'reasoning').map(x => x.item.type + ':' + (x.item.tool || ''));
      const u = ol.find(x => x.type === 'turn.completed')?.usage;
      if (u) sonuc.token = { girdi: u.input_tokens, onbellek: u.cached_input_tokens, cikti: u.output_tokens, dusunme: u.reasoning_output_tokens };
      const f = ol.find(x => x.type === 'turn.failed' || x.type === 'error'); if (f || !u) sonuc.hata = JSON.stringify(f || r.e.slice(-600));
    }
  } catch (x) { sonuc.hata = `Çıktı okunamadı (kod ${r.kod}): ${x.message} ${r.e.slice(-400)}`; }
  if (!sonuc.hata && !sonuc.metin) sonuc.hata = `Boş cevap (kod ${r.kod}) ${r.e.slice(-400)}`;
  return sonuc;
}
