#!/usr/bin/env node
// Mutation gate for StrykerJS reports.
//   node mutation-gate.mjs report <mutation.json> [options]   gate an existing report
//   node mutation-gate.mjs changed [options]                  mutate what changed since --base, then gate
// Options: --scope lines|files (default lines: only the changed lines; files: every line of each changed file)
//          --break <n> (default 85)  --high <n> (default 90)  --base <ref> (default origin/main)
//          --report <path> (default reports/mutation/mutation.json)  --summary <file.md>  --html <file.html>
//          --config <path> (default: the first stryker.config.* or .stryker.conf.* in the working directory)
//          --full-report <href> (default mutation.html: Stryker's own report, linked from each file in the html page)
// Exit 0: score >= break (or nothing to mutate); 1: score < break; 2: unusable report, invocation or Stryker failure.
// Uncommitted edits count as changed; --base HEAD covers only those.
// Run it from the package directory: changed files are read relative to it, so it also works inside a monorepo.
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SOURCE = /\.(c|m)?(j|t)sx?$|\.(svelte|vue)$/;
const TEST = /(^|\/)(__tests__|__mocks__)\/|\.(test|spec)\.[^/]+$|\.d\.ts$|\.config\.[^/]+$/;
const CONFIGS = ['stryker.config.mjs', 'stryker.config.js', 'stryker.config.cjs', 'stryker.config.json', '.stryker.conf.mjs', '.stryker.conf.js', '.stryker.conf.cjs', '.stryker.conf.json'];
const OPTIONS = ['scope', 'break', 'high', 'base', 'report', 'summary', 'html', 'config', 'full-report'];
const CAUGHT = new Set(['Killed', 'Timeout']);
const MISSED = new Set(['Survived', 'NoCoverage']);
const SUMMARY_LIMIT = 200; // survivor lines in summary.md, so it stays readable and fits a CI step summary

function fail(message) {
  console.error(`mutation-gate: ${message}`);
  process.exit(2);
}

function parseArgs(argv) {
  const [mode, ...rest] = argv;
  const opts = { scope: 'lines', break: 85, high: 90, base: 'origin/main', report: 'reports/mutation/mutation.json', 'full-report': 'mutation.html' };
  if (mode === 'report') opts.report = rest.shift();
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i]?.replace(/^--/, '');
    if (!OPTIONS.includes(key) || rest[i + 1] === undefined) fail(`unknown or incomplete option ${rest[i]}`);
    opts[key] = ['break', 'high'].includes(key) ? Number(rest[i + 1]) : rest[i + 1];
  }
  if (!['report', 'changed'].includes(mode) || !opts.report) {
    fail('usage: mutation-gate.mjs report <mutation.json> | changed [--scope lines|files] [--base <ref>] [--break 85] [--high 90] [--summary out.md] [--html out.html] [--config stryker.config.mjs] [--full-report mutation.html]');
  }
  if (![opts.break, opts.high].every(n => Number.isFinite(n) && n >= 0 && n <= 100) || opts.break > opts.high) {
    fail('--break and --high must be numbers from 0 to 100, with break <= high');
  }
  if (!['lines', 'files'].includes(opts.scope)) fail('--scope must be lines or files');
  return { mode, opts };
}

const git = (...args) => spawnSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// A small matcher for Stryker's mutate globs: **, *, ?, {a,b} and [..]; a leading ! excludes.
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        i++;
        if (glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*';
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if (c === '{' && glob.indexOf('}', i) > i) {
      const end = glob.indexOf('}', i);
      re += `(?:${glob.slice(i + 1, end).split(',').map(p => globToRegExp(p).source.slice(1, -1)).join('|')})`;
      i = end;
    } else if (c === '[' && glob.indexOf(']', i) > i) {
      const end = glob.indexOf(']', i);
      re += glob.slice(i, end + 1).replace(/^\[!/, '[^');
      i = end;
    } else re += /[.+^$()|\\]/.test(c) ? '\\' + c : c;
  }
  return new RegExp(`^${re}$`);
}

// Stryker reads mutate patterns in order: a pattern adds the files it matches, a !pattern removes them.
export function allowedByMutate(file, patterns) {
  let allowed = false;
  for (const raw of patterns) {
    const neg = raw.startsWith('!');
    const glob = raw.slice(neg ? 1 : 0).replace(/^\.\//, '').replace(/:\d+(:\d+)?-\d+(:\d+)?$/, '');
    if (globToRegExp(glob).test(file)) allowed = !neg;
  }
  return allowed;
}

async function mutatePatterns(configPath) {
  const path = configPath ?? CONFIGS.find(f => existsSync(f));
  if (!path) return null;
  try {
    const config = path.endsWith('.json')
      ? JSON.parse(readFileSync(path, 'utf8'))
      : (await import(pathToFileURL(resolve(path)).href)).default;
    return Array.isArray(config?.mutate) ? config.mutate : null;
  } catch (error) {
    console.warn(`mutation-gate: could not read mutate from ${path} (${error.message}); using every changed source file`);
    return null;
  }
}

// Added or modified line ranges per file in a --unified=0 diff. A pure deletion leaves no line to mutate.
export function parseDiffRanges(diff) {
  const ranges = new Map();
  let file = null;
  let inHeader = false;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      inHeader = true;
      file = null;
    } else if (inHeader && line.startsWith('+++ ')) {
      file = line.slice(4).replace(/\t$/, '').replace(/^b\//, '');
    } else if (line.startsWith('@@ ')) {
      inHeader = false;
      const hunk = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(line);
      const count = Number(hunk?.[2] ?? 1);
      if (!hunk || !file || count === 0) continue;
      const start = Number(hunk[1]);
      ranges.set(file, [...(ranges.get(file) ?? []), [start, start + count - 1]]);
    }
  }
  return ranges;
}

// The source changed since the merge base with --base, committed or not, as a scope: a map from each
// file to its changed line ranges ([[start, end], ...], 1-based, inclusive), or to true for every line.
async function changedScope({ base, scope, config }) {
  const run = (...args) => {
    const r = git(...args);
    if (r.status !== 0) fail(`git ${args[0]} against ${base} failed: ${(r.stderr || r.error?.message || 'no common commit').trim()}`);
    return r.stdout;
  };
  const from = run('merge-base', base, 'HEAD').trim();
  const changed = parseDiffRanges(run('diff', '--relative', '--unified=0', '--no-color', '--no-ext-diff',
    '--src-prefix=a/', '--dst-prefix=b/', '--diff-filter=AMR', from, '--', '.'));
  for (const file of run('ls-files', '--others', '--exclude-standard').split('\n')) {
    if (!isSource(file) || file.startsWith('.stryker-tmp/')) continue;
    changed.set(file, [[1, Math.max(1, readFileSync(file, 'utf8').replace(/\n$/, '').split('\n').length)]]);
  }
  const files = [...changed.keys()].filter(isSource);
  const patterns = await mutatePatterns(config);
  const kept = patterns ? files.filter(f => allowedByMutate(f, patterns)) : files;
  const skipped = files.filter(f => !kept.includes(f));
  if (skipped.length) console.log(`mutation-gate: skipped ${skipped.length} changed file(s) outside the config's mutate patterns: ${skipped.join(', ')}`);
  return new Map(kept.map(f => [f, scope === 'files' ? true : changed.get(f)]));
}

const isSource = f => SOURCE.test(f) && !TEST.test(f) && existsSync(f);

// Stryker reads each --mutate path as a glob, so a route like [id]/+page.server.ts must be escaped to match itself.
// It undoes the escape on a pattern with no line range, so an escaped whole file gets a range covering all of it.
export function strykerPatterns(scope) {
  return [...scope].flatMap(([file, ranges]) => {
    const literal = file.replace(/[[*?{]/g, '[$&]');
    if (ranges === true) return [literal === file ? file : `${literal}:1-999999`];
    return ranges.map(([start, end]) => `${literal}:${start}-${end}`);
  });
}

// An incremental report also carries mutants remembered from earlier runs, on other files and lines.
// Keep only those inside the scope, so they cannot move this change's score.
export function scopeReport(report, scope) {
  const files = {};
  for (const [path, file] of Object.entries(report.files)) {
    const ranges = scope.get(path);
    if (!ranges || !Array.isArray(file?.mutants)) continue;
    const mutants = file.mutants.filter(({ location: l }) => ranges === true || ranges.some(([start, end]) => l.start.line >= start && l.end.line <= end));
    if (mutants.length) files[path] = { ...file, mutants };
  }
  return { ...report, files };
}

function runStryker(patterns) {
  const args = ['stryker', 'run', '--incremental', '--mutate', patterns.join(',')];
  const run = spawnSync('npx', args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (run.status !== 0) fail(`stryker exited ${run.status}; set thresholds.break to null so only this gate fails on score`);
}

const blank = () => ({ Killed: 0, Timeout: 0, Survived: 0, NoCoverage: 0, RuntimeError: 0, CompileError: 0 });
const validOf = c => c.Killed + c.Timeout + c.Survived + c.NoCoverage;
const scoreOf = c => (validOf(c) ? ((c.Killed + c.Timeout) / validOf(c)) * 100 : null);

export function analyse(report) {
  if (!report || typeof report.files !== 'object' || report.files === null) throw new Error('no files');
  const tests = new Map();
  for (const file of Object.values(report.testFiles ?? {})) {
    for (const t of file?.tests ?? []) tests.set(t.id, t.name);
  }
  const counts = blank();
  const files = [];
  const mutants = [];
  for (const [path, file] of Object.entries(report.files)) {
    if (!Array.isArray(file?.mutants)) throw new Error(`no mutants array for ${path}`);
    const fc = blank();
    for (const m of file.mutants) {
      if (!(m.status in counts)) continue; // Ignored and Pending are not results
      counts[m.status] += 1;
      fc[m.status] += 1;
      mutants.push({
        ...m,
        path,
        line: m.location?.start?.line ?? 0,
        killers: (m.killedBy ?? []).map(id => tests.get(id) ?? id),
        covering: (m.coveredBy ?? []).length,
      });
    }
    files.push({ path, counts: fc, valid: validOf(fc), score: scoreOf(fc) });
  }
  const valid = validOf(counts);
  if (valid === 0) throw new Error('report has no valid mutants');
  files.sort((a, b) => (a.score ?? 101) - (b.score ?? 101) || b.valid - a.valid);
  // When one file holds most of the mutants, it decides the score; report the score without it too.
  let dominant = null;
  const big = files.length > 1 ? files.find(f => f.valid / valid > 0.5) : undefined;
  if (big) {
    const rest = blank();
    for (const f of files) if (f !== big) for (const k in rest) rest[k] += f.counts[k];
    dominant = { path: big.path, share: (big.valid / valid) * 100, without: scoreOf(rest) };
  }
  const order = new Map(files.map((f, i) => [f.path, i]));
  mutants.sort((a, b) => order.get(a.path) - order.get(b.path) || a.line - b.line);
  return { counts, files, mutants, valid, score: scoreOf(counts), dominant };
}

const oneLine = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const clip = (s, n = 80) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
// Markdown inline code whose fence is longer than any backtick run inside it.
const md = s => {
  const fence = '`'.repeat(Math.max(0, ...(s.match(/`+/g) ?? []).map(r => r.length)) + 1);
  return fence.length > 1 ? `${fence} ${s} ${fence}` : `${fence}${s}${fence}`;
};
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// Sorted line numbers as ranges: 3, 5-7, 12.
export function lineRanges(lines) {
  const out = [];
  for (const n of [...new Set(lines)].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && n === last[1] + 1) last[1] = n;
    else out.push([n, n]);
  }
  return out.map(([a, b]) => (a === b ? String(a) : `${a}-${b}`)).join(', ');
}

function runFacts(opts, scope) {
  const head = git('rev-parse', '--short', 'HEAD');
  const dirty = scope && git('--literal-pathspecs', 'status', '--porcelain', '--', ...scope.keys()).stdout;
  return {
    commit: head.status === 0 ? head.stdout.trim() + (dirty ? ' plus uncommitted edits' : '') : null,
    base: scope ? `${opts.scope === 'lines' ? 'changed lines' : 'whole changed files'} against ${opts.base}` : null,
    at: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
  };
}

const factsLine = f => [f.commit && `commit ${f.commit}`, f.base, f.at].filter(Boolean).join(', ');

export function renderSummary(result, band, opts, facts) {
  const { counts, files, mutants, valid, score, dominant } = result;
  const errors = counts.RuntimeError + counts.CompileError;
  const out = [
    `## Mutation score: ${score.toFixed(2)}% — ${band}`,
    '',
    `Gate: fail below ${opts.break}%, target ${opts.high}%. ${valid} valid mutants: ${counts.Killed} killed, ${counts.Timeout} timeout, ${counts.Survived} survived, ${counts.NoCoverage} no coverage.` +
      (errors ? ` Not counted: ${plural(errors, 'error')}.` : ''),
    '',
    `Run: ${factsLine(facts)}.`,
  ];
  if (dominant) {
    const without = dominant.without === null ? 'not measurable' : `${dominant.without.toFixed(2)}%`;
    out.push('', `> ${md(dominant.path)} holds ${dominant.share.toFixed(0)}% of the mutants. Without it the score is ${without}.`);
  }
  out.push('', '### By file, worst first', '', '| File | Score | Caught | Survived | No coverage | Errors |', '|---|---|---|---|---|---|');
  for (const f of files) {
    const c = f.counts;
    const s = f.score === null ? 'n/a' : `${f.score.toFixed(1)}%`;
    out.push(`| ${md(f.path)} | ${s} | ${c.Killed + c.Timeout} | ${c.Survived} | ${c.NoCoverage} | ${c.RuntimeError + c.CompileError} |`);
  }
  const survived = mutants.filter(m => m.status === 'Survived');
  out.push('', `### Survived (${survived.length}): a test runs this code, but no assertion notices the change`);
  if (!survived.length) out.push('- none');
  for (const m of survived.slice(0, SUMMARY_LIMIT)) {
    const why = m.covering ? `covered by ${plural(m.covering, 'test')}` : m.static ? 'static: every test ran' : 'survived';
    out.push(`- ${md(`${m.path}:${m.line}`)} ${m.mutatorName} → ${md(clip(oneLine(m.replacement)))} — ${why}`);
  }
  if (survived.length > SUMMARY_LIMIT) out.push(`- …and ${survived.length - SUMMARY_LIMIT} more in gate.html`);
  const uncovered = new Map();
  for (const m of mutants) if (m.status === 'NoCoverage') uncovered.set(m.path, [...(uncovered.get(m.path) ?? []), m.line]);
  out.push('', `### No coverage (${counts.NoCoverage}): no test runs this code`);
  if (!uncovered.size) out.push('- none');
  for (const [path, lines] of uncovered) out.push(`- ${md(path)}: ${plural(lines.length, 'mutant')} on lines ${lineRanges(lines)}`);
  if (errors) {
    out.push('', `### Errors (${errors}): not counted in the score`);
    for (const m of mutants.filter(x => x.status === 'RuntimeError')) {
      out.push(`- ${md(`${m.path}:${m.line}`)} ${m.mutatorName} — runtime error: ${clip(oneLine(m.statusReason) || 'no reason given', 160)}`);
    }
    if (counts.CompileError) out.push(`- ${plural(counts.CompileError, 'compile error')}: mutants the type checker rejected`);
  }
  out.push('', `### Caught: ${counts.Killed + counts.Timeout}`, '', 'gate.html lists each caught mutant and the test that caught it.');
  return out.join('\n');
}

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LABEL = { Killed: 'Killed', Timeout: 'Timeout', Survived: 'Survived', NoCoverage: 'No coverage', RuntimeError: 'Runtime error', CompileError: 'Compile error' };

// The code a mutant replaced and the code after the mutation, each with the changed part marked.
// Stryker locations are 1-based; the end column points just past the replaced text.
export function mutantDiff(lines, m) {
  const s = m.location?.start;
  const e = m.location?.end;
  if (!s || !e || lines[s.line - 1] === undefined) return null;
  const first = lines[s.line - 1];
  const last = lines[e.line - 1] ?? '';
  const before = first.slice(0, s.column - 1);
  const after = last.slice(e.column - 1);
  let removed = s.line === e.line
    ? first.slice(s.column - 1, e.column - 1)
    : [first.slice(s.column - 1), ...lines.slice(s.line, e.line - 1), last.slice(0, e.column - 1)].join('\n');
  const parts = removed.split('\n');
  if (parts.length > 8) removed = [...parts.slice(0, 3), `    ⋯ ${parts.length - 5} more lines ⋯`, ...parts.slice(-2)].join('\n');
  return {
    del: `${esc(before)}<mark>${esc(removed)}</mark>${esc(after)}`,
    add: `${esc(before)}<mark>${esc(m.replacement ?? '')}</mark>${esc(after)}`,
  };
}

// Stryker's report names each file by its path below the directory all the files share.
export function reportRoute(paths, path) {
  const dirs = paths.map(p => p.split('/').slice(0, -1));
  let n = 0;
  while (dirs.every(d => d.length > n && d[n] === dirs[0][n])) n++;
  return path.split('/').slice(n).join('/');
}

function why(m) {
  if (m.status === 'Survived') return m.covering ? `covered by ${plural(m.covering, 'test')}, none failed` : m.static ? 'static: every test ran, none failed' : 'every test still passed';
  if (m.status === 'NoCoverage') return 'no test runs this line';
  if (m.status === 'Timeout') return 'tests timed out, counted as caught';
  if (m.status === 'Killed') return `killed by ${m.killers.join(', ') || 'a test'}`;
  return oneLine(m.statusReason) || 'not counted in the score';
}

function renderMutant(lines, m) {
  const d = mutantDiff(lines, m);
  const diff = d
    ? `<div class="diff"><div class="del"><i aria-label="before">-</i><pre>${d.del}</pre></div><div class="add"><i aria-label="after">+</i><pre>${d.add}</pre></div></div>`
    : `<p><code>${esc(m.replacement)}</code></p>`;
  return `<div class="mu s"><p><b class="pill ${m.status}">${LABEL[m.status]}</b><span>${esc(m.mutatorName)}</span><small>${esc(clip(why(m), 300))}</small></p>${diff}</div>`;
}

function renderKilled(killed) {
  if (!killed.length) return '';
  const items = killed.map(m => `<li><b class="pill ${m.status}">${LABEL[m.status]}</b><span>${esc(m.mutatorName)}</span><code>${esc(clip(oneLine(m.replacement), 120))}</code><small>${esc(why(m))}</small></li>`);
  return `<details class="mu k"><summary>${killed.length} caught</summary><ul>${items.join('')}</ul></details>`;
}

function renderFile(report, result, opts, path) {
  const lines = String(report.files[path].source ?? '').replace(/\n$/, '').split('\n');
  const byLine = new Map();
  for (const m of result.mutants) if (m.path === path) byLine.set(m.line, [...(byLine.get(m.line) ?? []), m]);
  const bad = new Set([...byLine].filter(([, ms]) => ms.some(m => MISSED.has(m.status))).map(([l]) => l));
  const near = new Set([...bad].flatMap(l => [l - 2, l - 1, l + 1, l + 2]));
  const scored = [...byLine.values()].flat().filter(m => CAUGHT.has(m.status) || MISSED.has(m.status));
  const caught = scored.filter(m => CAUGHT.has(m.status)).length;
  const rows = lines.map((text, i) => {
    const n = i + 1;
    const ms = byLine.get(n) ?? [];
    const killed = ms.filter(m => CAUGHT.has(m.status));
    const cards = ms.filter(m => !CAUGHT.has(m.status)).map(m => renderMutant(lines, m)).join('') + renderKilled(killed);
    const cls = ['ln', bad.has(n) ? 'bad' : killed.length ? 'ok' : '', near.has(n) ? 'ctx' : ''].filter(Boolean).join(' ');
    const shownInFilter = bad.has(n) || near.has(n);
    const gap = shownInFilter && n > 1 && !bad.has(n - 1) && !near.has(n - 1) ? '<div class="ln skip" aria-hidden="true"><i>⋯</i></div>' : '';
    return `${gap}<div class="${cls}"><i>${n}</i><pre>${esc(text) || ' '}</pre>${cards ? `<div class="mus">${cards}</div>` : ''}</div>`;
  }).join('');
  const href = `${opts['full-report']}#mutant/${reportRoute(Object.keys(report.files), path)}`;
  return `<details open class="file"><summary><span>${esc(path)}</span><em>${caught} of ${scored.length} caught</em><a href="${esc(href)}">Open in full report</a></summary><div class="code">${rows}</div></details>`;
}

// One self-contained page: the score and gate, then each file's source, worst file first.
// An uncaught mutant shows as a diff under its line; caught ones fold into a count.
export function renderHtml(report, result, band, opts, facts) {
  const { counts, score, valid, dominant } = result;
  const tone = score >= opts.high ? 'g' : score >= opts.break ? 'o' : 'r';
  const errors = counts.RuntimeError + counts.CompileError;
  const files = result.files.map(f => renderFile(report, result, opts, f.path)).join('');
  const pct = n => `${Math.min(100, Math.max(0, n))}%`;
  const note = dominant
    ? `<p class="note"><code>${esc(dominant.path)}</code> holds ${dominant.share.toFixed(0)}% of the mutants. Without it the score is ${dominant.without === null ? 'not measurable' : `${dominant.without.toFixed(1)}%`}.</p>`
    : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mutation report</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;600;800&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#04140d);--ink:light-dark(#0b0f0d,#e8f3ee);--mute:light-dark(#4d5a54,#9db5aa);--green:#00a86b;--g:#00a86b;--o:#ff9f1a;--r:#d92d42;--pink:#ffd6e0;--okbg:light-dark(#e3f6ee,#0b3324);--badbg:light-dark(#fff0f3,#3a1520);--delbg:light-dark(#ffe4e9,#4a1825);--addbg:light-dark(#dcf6e8,#0e3d2a);--delmark:light-dark(#ffb3c1,#7a2338);--addmark:light-dark(#9fe8c0,#17603f);--line:light-dark(#e4e8e6,#1d3329)}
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
.run{margin:0;font-size:14px;color:var(--mute)}
.note{margin:0;font-size:14px;background:light-dark(#fff4e0,#3a2a0a);border-left:4px solid var(--o);padding:8px 12px;border-radius:4px}
nav{display:flex;flex-wrap:wrap;gap:8px;padding:16px max(5vw,16px);border-block:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:1}
nav button{font:inherit;font-size:16px;min-height:44px;padding:0 18px;border-radius:22px;border:1px solid var(--line);background:none;color:inherit;cursor:pointer}
nav button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
:focus-visible{outline:3px solid var(--green);outline-offset:2px}
main{padding:24px max(5vw,16px) 48px;max-width:1240px;display:grid;gap:20px}
.file{border:1px solid var(--line);border-radius:10px;overflow:hidden}
.file>summary{display:flex;align-items:baseline;gap:6px 16px;flex-wrap:wrap;padding:14px 18px;cursor:pointer;font-weight:600}
.file>summary em{font-style:normal;color:var(--mute);font-weight:400;margin-left:auto}.file>summary a{color:inherit;font-weight:400;font-size:14px}
.code{border-top:1px solid var(--line)}
.ln{display:grid;grid-template-columns:3.5em minmax(0,1fr);border-left:4px solid transparent}
.ln>i{font-style:normal;text-align:right;padding-right:12px;color:var(--mute);font-size:13px;line-height:24px;user-select:none}
pre{margin:0;font:14px/24px ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:4;font-variant-ligatures:none}
.ln.ok{background:var(--okbg);border-left-color:var(--green)}.ln.bad{background:var(--badbg);border-left-color:#e0416a}
.mus{grid-column:2;display:grid;gap:8px;margin:4px 12px 12px 0}
.mu.s{background:var(--bg);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.mu.s>p{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0;padding:8px 10px;font-size:14px}
.mu small{color:var(--mute);font-size:13px}
.diff{border-top:1px solid var(--line)}
.diff>div{display:grid;grid-template-columns:2em minmax(0,1fr)}
.diff i{font:14px/24px ui-monospace,Menlo,monospace;text-align:center;user-select:none}
.del{background:var(--delbg)}.add{background:var(--addbg)}
mark{color:inherit;border-radius:3px}.del mark{background:var(--delmark)}.add mark{background:var(--addmark)}
.mu.k>summary{cursor:pointer;font-size:14px;color:var(--mute);width:max-content}
.mu.k ul{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:6px}
.mu.k li{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;font-size:14px}
code{font:13px ui-monospace,Menlo,monospace;font-variant-ligatures:none;background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:1px 6px;overflow-wrap:anywhere}
.pill{font-size:13px;font-weight:600;padding:1px 9px;border-radius:10px;color:#0b0f0d}
.Killed,.Timeout{background:var(--green)}.Survived{background:var(--pink)}.NoCoverage{background:#ffb3c4}.RuntimeError,.CompileError{background:#ffe08a}
.ln.skip{display:none;border-block:1px dashed var(--line)}body[data-f=s] .ln.skip{display:grid}
body[data-f=s] .ln:not(.bad,.ctx,.skip),body[data-f=s] .mu.k,body[data-f=s] .mus:not(:has(.mu.s)){display:none}
body[data-f=k] .mus:not(:has(.mu.k)){display:none}
body[data-f=k] .ln:not(.ok,.bad),body[data-f=k] .ln.ctx:not(.ok,.bad),body[data-f=k] .ln.bad:not(:has(.mu.k)),body[data-f=k] .mu.s{display:none}
footer{padding:0 max(5vw,16px) 32px;color:var(--mute);font-size:13px;max-width:900px}
@media(prefers-reduced-motion:no-preference){nav button{transition:background .15s}}
</style></head><body data-f="s">
<header><section class="score"><h1>${score.toFixed(1)}%</h1><p>${esc(band)}: fail below ${opts.break}%, target ${opts.high}%</p></section>
<section class="facts"><div class="gate" role="img" aria-label="Score ${score.toFixed(1)}% against the ${opts.break}% floor and ${opts.high}% target"><b style="width:${pct(score)}"></b><i style="left:${pct(opts.break)}"></i><i style="left:${pct(opts.high)}"></i></div>
<div class="marks"><span style="left:${pct(opts.break)}">${opts.break}%</span><span style="left:${pct(opts.high)}">${opts.high}%</span></div>
<div class="counts"><span><strong>${counts.Killed}</strong>killed</span><span><strong>${counts.Timeout}</strong>timeout</span><span><strong>${counts.Survived}</strong>survived</span><span><strong>${counts.NoCoverage}</strong>no coverage</span><span><strong>${valid}</strong>mutants</span>${errors ? `<span><strong>${errors}</strong>errors, not counted</span>` : ''}</div>
<p class="run">Run: ${esc(factsLine(facts))}</p>${note}</section></header>
<nav aria-label="Filter mutants"><button data-f="s" aria-pressed="true">Not caught</button><button data-f="a" aria-pressed="false">All lines</button><button data-f="k" aria-pressed="false">Caught only</button></nav>
<main>${files}</main>
<footer>A survivor is a change to the code that no test noticed. "Covered by N tests" means tests run the line but none checks this behaviour, so strengthen an assertion. "No test runs this line" means a test is missing.</footer>
<script>{const bs=document.querySelectorAll('nav button');for(const b of bs)b.addEventListener('click',()=>{document.body.dataset.f=b.dataset.f;for(const x of bs)x.setAttribute('aria-pressed',x===b)})}</script>
</body></html>
`;
}

// Replace the last run's summary and page, so they cannot be read as this run's result.
function notRun(reason, opts) {
  const message = `mutation-gate: NOT RUN — ${reason}`;
  console.log(message);
  if (opts.summary) {
    mkdirSync(dirname(opts.summary), { recursive: true });
    writeFileSync(opts.summary, message + '\n');
  }
  if (opts.html) rmSync(opts.html, { force: true });
  process.exit(0);
}

async function main() {
  const { mode, opts } = parseArgs(process.argv.slice(2));
  let scope = null;
  if (mode === 'changed') {
    scope = await changedScope(opts);
    if (!scope.size) notRun(`no changed source files since ${opts.base}`, opts);
    console.log(`mutation-gate: mutating ${opts.scope === 'lines' ? 'the changed lines of' : 'all of'} ${plural(scope.size, 'changed file')}`);
    rmSync(opts.report, { force: true }); // a report left by an earlier run must not be graded
    runStryker(strykerPatterns(scope));
  }
  let report;
  let result;
  try {
    report = JSON.parse(readFileSync(opts.report, 'utf8'));
    if (scope && report?.files) {
      report = scopeReport(report, scope);
      if (!Object.keys(report.files).length) notRun(`the changed ${opts.scope} hold nothing to mutate`, opts);
    }
    result = analyse(report);
  } catch (error) {
    fail(`unusable report ${opts.report}: ${error.message}`);
  }
  const band = result.score < opts.break ? 'FAIL' : result.score < opts.high ? 'PASS (below target)' : 'PASS';
  const facts = runFacts(opts, scope);
  const summary = renderSummary(result, band, opts, facts);
  console.log(summary);
  if (opts.summary) writeFileSync(opts.summary, summary + '\n');
  if (opts.html) writeFileSync(opts.html, renderHtml(report, result, band, opts, facts));
  process.exit(result.score < opts.break ? 1 : 0);
}

// Run as a CLI, not when imported by the tests. Node resolves symlinks in import.meta.url (unless
// --preserve-symlinks-main) but not in argv[1], so resolve both sides: a gate run through a symlink
// must still run, not exit 0 having checked nothing.
const invokedPath = process.argv[1] && existsSync(process.argv[1]) ? realpathSync(process.argv[1]) : null;
if (invokedPath && invokedPath === realpathSync(fileURLToPath(import.meta.url))) await main();
