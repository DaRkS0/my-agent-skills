#!/usr/bin/env node
'use strict';

// Exercise the shipped mutation gate as a CLI against fixture reports, without installing Stryker.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const { after, before, test } = require('node:test');

const gate = path.join(__dirname, '..', 'skills', 'mutation-testing', 'scripts', 'mutation-gate.mjs');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-mutation-gate-'));
after(() => fs.rmSync(scratch, { recursive: true, force: true }));

let lib;
before(async () => {
  lib = await import(pathToFileURL(gate).href);
});

function run(report, ...args) {
  const file = path.join(scratch, 'mutation.json');
  fs.writeFileSync(file, typeof report === 'string' ? report : JSON.stringify(report));
  return spawnSync(process.execPath, [gate, 'report', file, ...args], { encoding: 'utf8' });
}

// statuses: one mutant per entry, each on its own line of src/a.ts; killed mutants are killed by test "t1".
function report(...statuses) {
  return {
    schemaVersion: '2',
    thresholds: { high: 90, low: 85 },
    files: {
      'src/a.ts': {
        language: 'typescript',
        source: '',
        mutants: statuses.map((status, i) => ({
          id: String(i),
          mutatorName: 'ConditionalExpression',
          replacement: 'true',
          location: { start: { line: i + 1, column: 1 }, end: { line: i + 1, column: 2 } },
          status,
          killedBy: status === 'Killed' ? ['t1'] : undefined,
        })),
      },
    },
    testFiles: { 'src/a.test.ts': { tests: [{ id: 't1', name: 'rejects empty input' }] } },
  };
}

const times = (n, s) => Array(n).fill(s);
const read = f => fs.readFileSync(f, 'utf8');

test('below break fails and lists survivors', () => {
  const r = run(report(...times(8, 'Killed'), ...times(2, 'Survived')));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /80\.00% — FAIL/);
  assert.match(r.stdout, /- `src\/a\.ts:9` ConditionalExpression → `true` — survived/);
});

test('exactly at break passes below target', () => {
  const r = run(report(...times(17, 'Killed'), ...times(3, 'Survived')));
  assert.equal(r.status, 0);
  assert.match(r.stdout, /85\.00% — PASS \(below target\)/);
});

test('at or above high is a plain pass; caught mutants are a count, named in the html', () => {
  const html = path.join(scratch, 'high.html');
  const r = run(report(...times(9, 'Killed'), 'Survived'), '--html', html);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /90\.00% — PASS\n/);
  assert.match(r.stdout, /### Caught: 9\n/);
  assert.doesNotMatch(r.stdout, /rejects empty input/);
  assert.match(read(html), /killed by rejects empty input/);
});

test('NoCoverage counts against the score; errors are listed but not counted, Ignored is skipped', () => {
  const rep = report(...times(17, 'Killed'), ...times(3, 'NoCoverage'), 'CompileError', 'RuntimeError', 'Ignored');
  rep.files['src/a.ts'].mutants[21].statusReason = 'Test runner crashed.\nTypeError: boom';
  const r = run(rep);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /85\.00%/);
  assert.match(r.stdout, /Not counted: 2 errors\./);
  assert.match(r.stdout, /### No coverage \(3\): no test runs this code\n- `src\/a\.ts`: 3 mutants on lines 18-20/);
  assert.match(r.stdout, /### Errors \(2\)/);
  assert.match(r.stdout, /`src\/a\.ts:22` ConditionalExpression — runtime error: Test runner crashed\. TypeError: boom/);
  assert.match(r.stdout, /1 compile error: mutants the type checker rejected/);
});

test('Timeout counts as detected', () => {
  const r = run(report(...times(8, 'Killed'), 'Timeout', 'Survived'));
  assert.match(r.stdout, /90\.00%/);
});

test('custom break and summary file', () => {
  const summary = path.join(scratch, 'summary.md');
  const r = run(report(...times(7, 'Killed'), ...times(3, 'Survived')), '--break', '70', '--summary', summary);
  assert.equal(r.status, 0);
  assert.match(read(summary), /### Survived \(3\): a test runs this code/);
});

test('a survivor says how many tests covered it, or that it is static', () => {
  const rep = report('Survived', 'Survived', 'Killed');
  rep.files['src/a.ts'].mutants[0].coveredBy = ['t1', 't2'];
  rep.files['src/a.ts'].mutants[1].static = true;
  const r = run(rep, '--break', '0');
  assert.match(r.stdout, /`src\/a\.ts:1` .* — covered by 2 tests/);
  assert.match(r.stdout, /`src\/a\.ts:2` .* — static: every test ran/);
});

test('summary lists files worst first and warns when one file holds most mutants', () => {
  const rep = report(...times(9, 'Killed'));
  rep.files['src/b.ts'] = { source: '', mutants: report('Survived', 'Killed').files['src/a.ts'].mutants };
  const r = run(rep, '--break', '0');
  const table = r.stdout.split('### By file')[1];
  assert.ok(table.indexOf('src/b.ts') < table.indexOf('src/a.ts'), 'worse file first');
  assert.match(r.stdout, /> `src\/a\.ts` holds 82% of the mutants\. Without it the score is 50\.00%\./);
  const single = run(report(...times(9, 'Killed'), 'Survived'));
  assert.doesNotMatch(single.stdout, /holds/);
});

test('summary caps the survivor list', () => {
  const r = run(report(...times(205, 'Survived'), ...times(2000, 'Killed')));
  assert.equal((r.stdout.match(/ — survived/g) ?? []).length, 200);
  assert.match(r.stdout, /- …and 5 more in gate\.html/);
});

test('html shows each uncaught mutant as a before/after diff, escaped', () => {
  const html = path.join(scratch, 'gate.html');
  const rep = report('Killed', 'Survived');
  rep.files['src/a.ts'].source = 'if (a < b) {\n  go(a < b);\n}';
  rep.files['src/a.ts'].mutants[1].location = { start: { line: 2, column: 6 }, end: { line: 2, column: 11 } };
  rep.files['src/a.ts'].mutants[1].replacement = '<script>x</script>';
  rep.files['src/a.ts'].mutants[1].coveredBy = ['t1'];
  const r = run(rep, '--html', html);
  assert.equal(r.status, 1);
  const page = read(html);
  assert.match(page, /<body data-f="s">/, 'opens on Not caught');
  assert.match(page, /<i>1<\/i><pre>if \(a &#60; b\) \{<\/pre><div class="mus"><details class="mu k"><summary>1 caught<\/summary>/);
  assert.match(page, /<pre>  go\(<mark>a &#60; b<\/mark>\);<\/pre>/);
  assert.match(page, /<pre>  go\(<mark>&#60;script&#62;x&#60;\/script&#62;<\/mark>\);<\/pre>/);
  assert.match(page, /covered by 1 test, none failed/);
  assert.doesNotMatch(page, /<script>x<\/script>/);
  assert.match(page, /<a href="mutation\.html#mutant\/a\.ts">Open in full report<\/a>/);
});

test('html score is red below break, orange up to high, green at high', () => {
  const html = path.join(scratch, 'tone.html');
  const tone = (...statuses) => {
    run(report(...statuses), '--html', html);
    return read(html).match(/\.score\{background:var\(--(.)\)/)[1];
  };
  assert.equal(tone(...times(8, 'Killed'), ...times(2, 'Survived')), 'r');
  assert.equal(tone(...times(17, 'Killed'), ...times(3, 'Survived')), 'o');
  assert.equal(tone(...times(9, 'Killed'), 'Survived'), 'g');
});

test('mutantDiff marks the replaced span and folds a long block', () => {
  const lines = ['function f() {', ...Array.from({ length: 10 }, (_, i) => '  step' + i + '();'), '}'];
  const d = lib.mutantDiff(lines, { replacement: '{}', location: { start: { line: 1, column: 14 }, end: { line: 12, column: 2 } } });
  assert.match(d.del, /^function f\(\) <mark>\{\n  step0\(\);\n  step1\(\);\n    ⋯ 7 more lines ⋯\n  step9\(\);\n\}<\/mark>$/);
  assert.equal(d.add, 'function f() <mark>{}</mark>');
  assert.equal(lib.mutantDiff(lines, { replacement: 'x' }), null);
});

test('reportRoute drops the directory every file shares, as Stryker does', () => {
  assert.equal(lib.reportRoute(['src/a/x.ts'], 'src/a/x.ts'), 'x.ts');
  assert.equal(lib.reportRoute(['src/lib/x.ts', 'src/routes/y.ts'], 'src/lib/x.ts'), 'lib/x.ts');
  assert.equal(lib.reportRoute(['a.ts', 'src/b.ts'], 'src/b.ts'), 'src/b.ts');
});

test('lineRanges joins consecutive lines', () => {
  assert.equal(lib.lineRanges([9, 3, 4, 5, 12, 4]), '3-5, 9, 12');
});

test('allowedByMutate follows Stryker globs in order, with ! excluding', () => {
  const patterns = ['src/**/*.ts', '!src/**/*.test.ts', '!src/i18n/**'];
  assert.equal(lib.allowedByMutate('src/lib/a.ts', patterns), true);
  assert.equal(lib.allowedByMutate('src/a.ts', patterns), true);
  assert.equal(lib.allowedByMutate('src/lib/a.test.ts', patterns), false);
  assert.equal(lib.allowedByMutate('src/i18n/en.ts', patterns), false);
  assert.equal(lib.allowedByMutate('src/lib/A.svelte', patterns), false);
  assert.equal(lib.allowedByMutate('src/x.tsx', ['src/**/*.{ts,tsx}']), true);
  assert.equal(lib.allowedByMutate('src/x.ts', ['./src/x.ts:1-3']), true);
});

test('a gate run through a symlinked path still runs and fails a low score', () => {
  const link = path.join(scratch, 'linked-scripts');
  fs.symlinkSync(path.dirname(gate), link, process.platform === 'win32' ? 'junction' : 'dir');
  const file = path.join(scratch, 'mutation.json');
  fs.writeFileSync(file, JSON.stringify(report('Survived')));
  for (const flags of [[], ['--preserve-symlinks-main']]) {
    const r = spawnSync(process.execPath, [...flags, path.join(link, path.basename(gate)), 'report', file], { encoding: 'utf8' });
    assert.equal(r.status, 1, `flags: ${flags.join(' ') || 'none'}`);
    assert.match(r.stdout, /FAIL/);
  }
});

test('unusable reports exit 2', () => {
  assert.equal(run('not json').status, 2);
  assert.equal(run({ files: null }).status, 2);
  assert.equal(run(report('CompileError')).status, 2);
});

test('bad invocation exits 2', () => {
  assert.equal(run(report('Killed'), '--break', '95', '--high', '90').status, 2);
  assert.equal(run(report('Killed'), '--nope', '1').status, 2);
});

function repoWith(files) {
  const repo = fs.mkdtempSync(path.join(scratch, 'repo-'));
  const git = (...a) => spawnSync('git', a, { cwd: repo, encoding: 'utf8' });
  git('init', '-q');
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'base');
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(repo, name)), { recursive: true });
    fs.writeFileSync(path.join(repo, name), text);
  }
  git('add', '.');
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '-m', 'change');
  return repo;
}

test('changed mode skips Stryker when no source file changed, and fails on a bad base', () => {
  const repo = repoWith({ 'README.md': 'docs only\n', 'a.test.ts': 'test\n' });
  const skip = spawnSync(process.execPath, [gate, 'changed', '--base', 'HEAD~1'], { cwd: repo, encoding: 'utf8' });
  assert.equal(skip.status, 0);
  assert.match(skip.stdout, /NOT RUN/);
  const bad = spawnSync(process.execPath, [gate, 'changed', '--base', 'no-such-ref'], { cwd: repo, encoding: 'utf8' });
  assert.equal(bad.status, 2);
});

test('changed mode keeps only files the config mutates, with paths relative to the package', () => {
  const repo = repoWith({
    'pkg/stryker.config.json': JSON.stringify({ mutate: ['src/**/*.ts', '!src/i18n/**'] }),
    'pkg/src/i18n/en.ts': 'export default {};\n',
    'pkg/src/View.svelte': '<p>hi</p>\n',
  });
  const r = spawnSync(process.execPath, [gate, 'changed', '--base', 'HEAD~1'], { cwd: path.join(repo, 'pkg'), encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /skipped 2 changed file\(s\) outside the config's mutate patterns: src\/(i18n\/en\.ts|View\.svelte), src\//);
  assert.match(r.stdout, /NOT RUN/);
});

// A package at <repo>/pkg whose src/a.ts and src/b.ts (ten lines each) are committed on the base commit.
const TEN = Array.from({ length: 10 }, (_, i) => `export const v${i + 1} = ${i + 1};\n`);
const withLine = (n, text) => TEN.map((l, i) => (i + 1 === n ? text + '\n' : l)).join('');
const mutantAt = (status, line, end = line) => ({
  id: `${line}-${end}`, mutatorName: 'Test', replacement: 'x', status,
  location: { start: { line, column: 1 }, end: { line: end, column: 9 } },
});

function scopeRepo() {
  const repo = fs.mkdtempSync(path.join(scratch, 'scope-'));
  const pkg = path.join(repo, 'pkg');
  const git = (...a) => {
    const r = spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  };
  const put = (name, text) => {
    fs.mkdirSync(path.dirname(path.join(pkg, name)), { recursive: true });
    fs.writeFileSync(path.join(pkg, name), text);
  };
  git('init', '-q');
  fs.writeFileSync(path.join(repo, '.gitignore'), 'bin/\nargs.json\nreports/\n');
  put('src/a.ts', TEN.join(''));
  put('src/b.ts', TEN.join(''));
  git('add', '.');
  git('commit', '-q', '-m', 'base');
  git('tag', 'start');
  // Run the gate with a fake npx that records its arguments and writes the given Stryker report.
  const changed = (files, args = [], exit = 0) => {
    const bin = path.join(repo, 'bin');
    const seen = path.join(repo, 'args.json');
    fs.mkdirSync(bin, { recursive: true });
    fs.rmSync(seen, { force: true });
    fs.writeFileSync(path.join(bin, 'npx'), `#!${process.execPath}
const fs = require('node:fs');
fs.writeFileSync(${JSON.stringify(seen)}, JSON.stringify(process.argv.slice(2)));
fs.mkdirSync('reports/mutation', { recursive: true });
${files ? `fs.writeFileSync('reports/mutation/mutation.json', ${JSON.stringify(JSON.stringify({ files }))});` : ''}
process.exit(${exit});
`, { mode: 0o755 });
    const r = spawnSync(process.execPath, [gate, 'changed', '--base', 'start', ...args], {
      cwd: pkg, encoding: 'utf8', env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH },
    });
    const argv = fs.existsSync(seen) ? JSON.parse(read(seen)) : null;
    return { ...r, mutate: argv && argv[argv.indexOf('--mutate') + 1].split(',').sort() };
  };
  return { pkg, git, put, changed };
}

// The fake npx is a shebang script, which Windows does not run.
const posix = { skip: process.platform === 'win32' };

test('lines scope (default) mutates changed lines, committed or not, and new files in full', posix, () => {
  const { git, put, changed } = scopeRepo();
  put('src/a.ts', withLine(3, 'export const v3 = 33;'));
  git('commit', '-qam', 'edit a');
  put('src/b.ts', withLine(7, 'export const v7 = 77;'));
  put('src/new.ts', 'export const n = 1;\n');
  put('src/a.test.ts', 'export {};\n');
  const r = changed({ 'src/a.ts': { mutants: [mutantAt('Killed', 3)] } });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.mutate, ['src/a.ts:3-3', 'src/b.ts:7-7', 'src/new.ts:1-1']);
  assert.match(r.stdout, /Run: commit \w+ plus uncommitted edits, changed lines against start,/);
});

test('--base HEAD covers only the uncommitted edits', posix, () => {
  const { git, put, changed } = scopeRepo();
  put('src/a.ts', withLine(3, 'export const v3 = 33;'));
  git('commit', '-qam', 'edit a');
  put('src/b.ts', withLine(7, 'export const v7 = 77;'));
  const r = changed({ 'src/b.ts': { mutants: [mutantAt('Killed', 7)] } }, ['--base', 'HEAD']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.mutate, ['src/b.ts:7-7']);
});

test('lines scope grades only the changed lines, not results Stryker remembers from earlier runs', posix, () => {
  const { put, changed } = scopeRepo();
  put('src/a.ts', withLine(3, 'export const v3 = 33;'));
  const pass = changed({
    'src/a.ts': { mutants: [mutantAt('Killed', 3), mutantAt('Survived', 5), mutantAt('Survived', 2, 4)] },
    'src/b.ts': { mutants: [mutantAt('Survived', 3)] },
  });
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /100\.00% — PASS/);
  const fail = changed({ 'src/a.ts': { mutants: [mutantAt('Survived', 3), ...[1, 2, 4, 5, 6, 7, 8, 9, 10].map(n => mutantAt('Killed', n))] } });
  assert.equal(fail.status, 1);
  assert.match(fail.stdout, / 0\.00% — FAIL/);
});

test('files scope mutates and grades every line of each changed file, and no other file', posix, () => {
  const { put, changed } = scopeRepo();
  put('src/a.ts', withLine(3, 'export const v3 = 33;'));
  const r = changed({
    'src/a.ts': { mutants: [mutantAt('Killed', 3), mutantAt('Survived', 5)] },
    'src/b.ts': { mutants: [mutantAt('Survived', 3)] },
  }, ['--scope', 'files']);
  assert.deepEqual(r.mutate, ['src/a.ts']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, / 50\.00% — FAIL/);
  assert.match(r.stdout, /whole changed files against start,/);
});

test('changed lines with nothing to mutate are NOT RUN, and replace the last run\'s reports', posix, () => {
  const { pkg, put, changed } = scopeRepo();
  put('src/a.ts', withLine(3, 'export type V3 = 3;'));
  put('reports/mutation/summary.md', 'old score');
  put('reports/mutation/gate.html', 'old page');
  const r = changed({ 'src/a.ts': { mutants: [mutantAt('Survived', 5)] } },
    ['--summary', 'reports/mutation/summary.md', '--html', 'reports/mutation/gate.html']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /NOT RUN/);
  assert.match(read(path.join(pkg, 'reports/mutation/summary.md')), /^mutation-gate: NOT RUN/);
  assert.equal(fs.existsSync(path.join(pkg, 'reports/mutation/gate.html')), false);
});

test('changed mode exits 2 on a Stryker failure, a stale report, or an unknown scope', posix, () => {
  const { put, changed } = scopeRepo();
  put('src/a.ts', withLine(3, 'export const v3 = 33;'));
  const files = { 'src/a.ts': { mutants: [mutantAt('Killed', 3)] } };
  put('reports/mutation/mutation.json', JSON.stringify({ files }));
  assert.equal(changed(null).status, 2, 'a report left by an earlier run must not be graded');
  assert.equal(changed(files, [], 1).status, 2);
  assert.equal(changed(files, ['--scope', 'everything']).status, 2);
});

test('parseDiffRanges skips deletions and is not fooled by added lines that look like headers', () => {
  const diff = ['diff --git a/x.ts b/x.ts', '--- a/x.ts', '+++ b/x.ts', '@@ -4,2 +3,0 @@', '-gone', '-gone',
    '@@ -9 +8,2 @@', '-old', '+++ b/fake.ts', '+new'].join('\n');
  assert.deepEqual([...lib.parseDiffRanges(diff)], [['x.ts', [[8, 9]]]]);
});

test('strykerPatterns escapes route parameters, which Stryker would read as globs', () => {
  const file = 'src/routes/[id]/+page.server.ts';
  assert.deepEqual(lib.strykerPatterns(new Map([[file, [[1, 2], [5, 5]]]])),
    ['src/routes/[[]id]/+page.server.ts:1-2', 'src/routes/[[]id]/+page.server.ts:5-5']);
  // Without a range Stryker undoes the escape and matches no file, so a whole route file gets a range too.
  assert.deepEqual(lib.strykerPatterns(new Map([[file, true]])), ['src/routes/[[]id]/+page.server.ts:1-999999']);
  assert.deepEqual(lib.strykerPatterns(new Map([['src/a.ts', true]])), ['src/a.ts']);
});
