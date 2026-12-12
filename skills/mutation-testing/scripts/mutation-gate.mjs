#!/usr/bin/env node
// Mutation gate for StrykerJS reports.
//   node mutation-gate.mjs report <mutation.json> [options]   gate an existing report
//   node mutation-gate.mjs changed [options]                  mutate files changed since --base, then gate
// Options: --break <n> (default 85)  --high <n> (default 90)  --base <ref> (default origin/main)
//          --report <path> (default reports/mutation/mutation.json)  --summary <file.md>  --html <file.html>
// Exit 0: score >= break (or nothing to mutate); 1: score < break; 2: unusable report, invocation or Stryker failure.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const SOURCE = /\.(c|m)?(j|t)sx?$|\.(svelte|vue)$/;
const TEST = /(^|\/)(__tests__|__mocks__)\/|\.(test|spec)\.[^/]+$|\.d\.ts$|\.config\.[^/]+$/;

function fail(message) {
  console.error(`mutation-gate: ${message}`);
  process.exit(2);
}

function parseArgs(argv) {
  const [mode, ...rest] = argv;
  const opts = { break: 85, high: 90, base: 'origin/main', report: 'reports/mutation/mutation.json' };
  if (mode === 'report') opts.report = rest.shift();
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i]?.replace(/^--/, '');
    if (!['break', 'high', 'base', 'report', 'summary', 'html'].includes(key) || rest[i + 1] === undefined) {
      fail(`unknown or incomplete option ${rest[i]}`);
    }
    opts[key] = ['break', 'high'].includes(key) ? Number(rest[i + 1]) : rest[i + 1];
  }
  if (!['report', 'changed'].includes(mode) || !opts.report) {
    fail('usage: mutation-gate.mjs report <mutation.json> | changed [--base <ref>] [--break 85] [--high 90] [--summary out.md] [--html out.html]');
  }
  if (![opts.break, opts.high].every(n => Number.isFinite(n) && n >= 0 && n <= 100) || opts.break > opts.high) {
    fail('--break and --high must be numbers from 0 to 100, with break <= high');
  }
  return { mode, opts };
}

function changedSourceFiles(base) {
  const git = spawnSync('git', ['diff', '--name-only', '--diff-filter=AMR', `${base}...HEAD`], { encoding: 'utf8' });
  if (git.status !== 0) fail(`git diff against ${base} failed: ${git.stderr.trim()}`);
  return git.stdout.split('\n').filter(f => f && SOURCE.test(f) && !TEST.test(f) && existsSync(f));
}

function runStryker(files) {
  const args = ['stryker', 'run', '--incremental', '--mutate', files.join(',')];
  const run = spawnSync('npx', args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (run.status !== 0) fail(`stryker exited ${run.status}; set thresholds.break to null so only this gate fails on score`);
}

function analyse(report) {
  if (!report || typeof report.files !== 'object' || report.files === null) throw new Error('no files');
  const tests = new Map();
  for (const file of Object.values(report.testFiles ?? {})) {
    for (const t of file?.tests ?? []) tests.set(t.id, t.name);
  }
  const counts = { Killed: 0, Timeout: 0, Survived: 0, NoCoverage: 0 };
  const killed = [];
  const survived = [];
  for (const [path, file] of Object.entries(report.files)) {
    if (!Array.isArray(file?.mutants)) throw new Error(`no mutants array for ${path}`);
    for (const m of file.mutants) {
      if (!(m.status in counts)) continue; // errors, Ignored and Pending do not count toward the score
      counts[m.status] += 1;
      const where = `${path}:${m.location?.start?.line ?? '?'} ${m.mutatorName}${m.replacement ? ` → ${m.replacement}` : ''}`;
      if (m.status === 'Killed' || m.status === 'Timeout') {
        const by = (m.killedBy ?? []).map(id => tests.get(id) ?? id);
        killed.push(`${where} — ${m.status === 'Timeout' ? 'timeout' : `killed by ${by.join(', ') || 'unknown test'}`}`);
      } else {
        survived.push(`${where} — ${m.status === 'NoCoverage' ? 'no test covers it' : 'survived'}`);
      }
    }
  }
  const detected = counts.Killed + counts.Timeout;
  const valid = detected + counts.Survived + counts.NoCoverage;
  if (valid === 0) throw new Error('report has no valid mutants');
  return { counts, killed, survived, score: (detected / valid) * 100, valid };
}

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LABEL = { Killed: 'Killed', Timeout: 'Timeout', Survived: 'Survived', NoCoverage: 'No coverage' };

// One self-contained page: score and gate, then each file's source with every mutant under its line.
function renderHtml(report, { counts, score, valid }, band, opts) {
  const tests = new Map();
  for (const f of Object.values(report.testFiles ?? {})) for (const t of f?.tests ?? []) tests.set(t.id, t.name);
  // Green at or above target, orange between floor and target, red below the floor.
  const tone = score >= opts.high ? 'g' : score >= opts.break ? 'o' : 'r';
  const files = Object.entries(report.files).map(([path, file]) => {
    const byLine = new Map();
    for (const m of file.mutants) {
      if (!(m.status in LABEL)) continue;
      const line = m.location?.start?.line ?? 0;
      byLine.set(line, [...(byLine.get(line) ?? []), m]);
    }
    const all = [...byLine.values()].flat();
    const caught = all.filter(m => m.status === 'Killed' || m.status === 'Timeout').length;
    const rows = String(file.source ?? '').replace(/\n$/, '').split('\n').map((code, i) => {
      const ms = byLine.get(i + 1) ?? [];
      const bad = ms.some(m => m.status === 'Survived' || m.status === 'NoCoverage');
      const cls = ms.length ? (bad ? 'ln bad' : 'ln ok') : 'ln';
      const list = ms.map(m => {
        const killed = m.status === 'Killed' || m.status === 'Timeout';
        const why = m.status === 'Killed' ? `killed by ${(m.killedBy ?? []).map(id => tests.get(id) ?? id).join(', ') || 'a test'}`
          : m.status === 'Timeout' ? 'tests timed out, counted as caught'
          : m.status === 'NoCoverage' ? 'no test runs this line' : 'every test still passed';
        return `<li class="mu ${killed ? 'k' : 's'}"><b class="pill ${m.status}">${LABEL[m.status]}</b><span>${esc(m.mutatorName)}</span><code>${esc(m.replacement)}</code><small>${esc(why)}</small></li>`;
      }).join('');
      return `<div class="${cls}"><i>${i + 1}</i><pre>${esc(code) || ' '}</pre>${ms.length ? `<ul>${list}</ul>` : ''}</div>`;
    }).join('');
    return `<details open class="file"><summary><span>${esc(path)}</span><em>${caught} of ${all.length} caught</em></summary><div class="code">${rows}</div></details>`;
  }).join('');
  const pct = n => `${Math.min(100, Math.max(0, n))}%`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mutation report</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;600;800&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#04140d);--ink:light-dark(#0b0f0d,#e8f3ee);--mute:light-dark(#4d5a54,#9db5aa);--green:#00a86b;--g:#00a86b;--o:#ff9f1a;--r:#d92d42;--pink:#ffd6e0;--okbg:light-dark(#e3f6ee,#0b3324);--badbg:light-dark(#fff0f3,#3a1520);--line:light-dark(#e4e8e6,#1d3329)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Schibsted Grotesk",system-ui,sans-serif;overflow-x:clip}
header{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}
.score{background:var(--${tone});color:${tone === 'r' ? '#fff' : '#0b0f0d'};padding:clamp(24px,4vw,48px) max(5vw,16px)}
.score h1{font-size:clamp(56px,10vw,104px);line-height:1;margin:0;font-weight:800}
.score p{margin:8px 0 0;font-size:20px;font-weight:600}
.facts{padding:clamp(24px,4vw,48px) max(5vw,16px);display:grid;gap:18px;align-content:center}
.gate{position:relative;height:14px;border-radius:7px;background:var(--line)}
.gate b{position:absolute;inset:0 auto 0 0;border-radius:7px;background:var(--${tone})}
.gate i{position:absolute;top:-6px;bottom:-6px;width:2px;background:var(--ink)}
.marks{position:relative;height:18px;font-size:13px;color:var(--mute)}.marks span{position:absolute;padding:0 6px}.marks span:first-child{transform:translateX(-100%)}
.counts{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:15px}.counts strong{font-size:28px;font-weight:800;display:block;line-height:1.1}
nav{display:flex;flex-wrap:wrap;gap:8px;padding:16px max(5vw,16px);border-block:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:1}
nav button{font:inherit;font-size:16px;min-height:44px;padding:0 18px;border-radius:22px;border:1px solid var(--line);background:none;color:inherit;cursor:pointer}
nav button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
nav button:focus-visible{outline:3px solid var(--green);outline-offset:2px}
main{padding:24px max(5vw,16px) 48px;max-width:1240px;display:grid;gap:20px}
.file{border:1px solid var(--line);border-radius:10px;overflow:hidden}
summary{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 18px;cursor:pointer;font-weight:600}summary em{font-style:normal;color:var(--mute);font-weight:400}
.code{overflow-x:auto;border-top:1px solid var(--line)}
.ln{display:grid;grid-template-columns:3.5em minmax(max-content,1fr);border-left:4px solid transparent}
.ln i{font-style:normal;text-align:right;padding-right:12px;color:var(--mute);font-size:13px;line-height:24px;user-select:none}
.ln pre{margin:0;font:14px/24px ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre;font-variant-ligatures:none}
.ln.ok{background:var(--okbg);border-left-color:var(--green)}.ln.bad{background:var(--badbg);border-left-color:#e0416a}
.ln ul{grid-column:2;list-style:none;margin:2px 0 10px;padding:0;display:grid;gap:6px}
.mu{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;font-size:14px}
.mu code{font:13px ui-monospace,Menlo,monospace;font-variant-ligatures:none;background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:1px 6px}
.mu small{color:var(--mute);font-size:13px}
.pill{font-size:13px;font-weight:600;padding:1px 9px;border-radius:10px;color:#0b0f0d}
.Killed,.Timeout{background:var(--green)}.Survived{background:var(--pink)}.NoCoverage{background:#ffb3c4}
body[data-f=s] .mu.k,body[data-f=k] .mu.s{display:none}
body[data-f=s] .ln:not(.bad),body[data-f=k] .ln:not(.ok,.bad){display:none}
body[data-f=k] .ln.bad:not(:has(.mu.k)){display:none}
footer{padding:0 max(5vw,16px) 32px;color:var(--mute);font-size:13px}
@media(prefers-reduced-motion:no-preference){nav button{transition:background .15s}}
</style></head><body data-f="a">
<header><section class="score"><h1>${score.toFixed(1)}%</h1><p>${esc(band)}: fail below ${opts.break}%, target ${opts.high}%</p></section>
<section class="facts"><div class="gate" role="img" aria-label="Score ${score.toFixed(1)}% against the ${opts.break}% floor and ${opts.high}% target"><b style="width:${pct(score)}"></b><i style="left:${pct(opts.break)}"></i><i style="left:${pct(opts.high)}"></i></div>
<div class="marks"><span style="left:${pct(opts.break)}">${opts.break}%</span><span style="left:${pct(opts.high)}">${opts.high}%</span></div>
<div class="counts"><span><strong>${counts.Killed}</strong>killed</span><span><strong>${counts.Timeout}</strong>timeout</span><span><strong>${counts.Survived}</strong>survived</span><span><strong>${counts.NoCoverage}</strong>no coverage</span><span><strong>${valid}</strong>mutants</span></div></section></header>
<nav aria-label="Filter mutants"><button id="f-a" data-f="a" aria-pressed="true">All lines</button><button id="f-s" data-f="s" aria-pressed="false">Not caught</button><button id="f-k" data-f="k" aria-pressed="false">Killed only</button></nav>
<main>${files}</main>
<footer>A survivor is a change to the code that no test noticed. Add a test that fails on it, or delete the code if nothing needs it. Full interactive report: mutation.html.</footer>
<script>{const bs=document.querySelectorAll('nav button');for(const b of bs)b.addEventListener('click',()=>{document.body.dataset.f=b.dataset.f;for(const x of bs)x.setAttribute('aria-pressed',x===b)})}</script>
</body></html>
`;
}

const { mode, opts } = parseArgs(process.argv.slice(2));
if (mode === 'changed') {
  const files = changedSourceFiles(opts.base);
  if (!files.length) {
    console.log(`mutation-gate: NOT RUN — no changed source files since ${opts.base}`);
    process.exit(0);
  }
  runStryker(files);
}

let result;
let report;
try {
  report = JSON.parse(readFileSync(opts.report, 'utf8'));
  result = analyse(report);
} catch (error) {
  fail(`unusable report ${opts.report}: ${error.message}`);
}

const { counts, killed, survived, score, valid } = result;
const band = score < opts.break ? 'FAIL' : score < opts.high ? 'PASS (below target)' : 'PASS';
const lines = [
  `## Mutation score: ${score.toFixed(2)}% — ${band}`,
  '',
  `Gate: fail below ${opts.break}%, target ${opts.high}%. ${valid} valid mutants: ${counts.Killed} killed, ${counts.Timeout} timeout, ${counts.Survived} survived, ${counts.NoCoverage} no coverage.`,
  '',
  `### Not caught: survived or no coverage (${survived.length})`,
  ...(survived.length ? survived.map(s => `- ${s}`) : ['- none']),
  '',
  `### Killed (${killed.length})`,
  ...(killed.length ? killed.map(k => `- ${k}`) : ['- none']),
];
console.log(lines.join('\n'));
if (opts.summary) writeFileSync(opts.summary, `${lines.join('\n')}\n`);
if (opts.html) writeFileSync(opts.html, renderHtml(report, result, band, opts));
process.exit(score < opts.break ? 1 : 0);
