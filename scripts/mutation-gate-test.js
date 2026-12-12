#!/usr/bin/env node
'use strict';

// Exercise the shipped mutation gate as a CLI against fixture reports, without installing Stryker.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { after, test } = require('node:test');

const gate = path.join(__dirname, '..', 'skills', 'mutation-testing', 'scripts', 'mutation-gate.mjs');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-mutation-gate-'));
after(() => fs.rmSync(scratch, { recursive: true, force: true }));

function run(report, ...args) {
  const file = path.join(scratch, 'mutation.json');
  fs.writeFileSync(file, typeof report === 'string' ? report : JSON.stringify(report));
  return spawnSync(process.execPath, [gate, 'report', file, ...args], { encoding: 'utf8' });
}

// statuses: one mutant per entry, all in src/a.ts; killed mutants are killed by test "t1".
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

test('below break fails and lists survivors', () => {
  const r = run(report(...times(8, 'Killed'), ...times(2, 'Survived')));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /80\.00% — FAIL/);
  assert.match(r.stdout, /src\/a\.ts:9 ConditionalExpression → true — survived/);
});

test('exactly at break passes below target', () => {
  const r = run(report(...times(17, 'Killed'), ...times(3, 'Survived')));
  assert.equal(r.status, 0);
  assert.match(r.stdout, /85\.00% — PASS \(below target\)/);
});

test('at or above high is a plain pass and names the killing test', () => {
  const r = run(report(...times(9, 'Killed'), 'Survived'));
  assert.equal(r.status, 0);
  assert.match(r.stdout, /90\.00% — PASS\n/);
  assert.match(r.stdout, /killed by rejects empty input/);
});

test('NoCoverage counts against the score; errors and Ignored do not', () => {
  const r = run(report(...times(17, 'Killed'), ...times(3, 'NoCoverage'), 'CompileError', 'Ignored'));
  assert.equal(r.status, 0);
  assert.match(r.stdout, /85\.00%/);
  assert.match(r.stdout, /no test covers it/);
});

test('Timeout counts as detected', () => {
  const r = run(report(...times(8, 'Killed'), 'Timeout', 'Survived'));
  assert.match(r.stdout, /90\.00%/);
});

test('custom break and summary file', () => {
  const summary = path.join(scratch, 'summary.md');
  const r = run(report(...times(7, 'Killed'), ...times(3, 'Survived')), '--break', '70', '--summary', summary);
  assert.equal(r.status, 0);
  assert.match(fs.readFileSync(summary, 'utf8'), /### Not caught: survived or no coverage \(3\)/);
});

test('html report shows each mutant under its line, escaped', () => {
  const html = path.join(scratch, 'gate.html');
  const rep = report('Killed', 'Survived');
  rep.files['src/a.ts'].source = 'if (a < b) {\n  go();\n}';
  rep.files['src/a.ts'].mutants[1].replacement = '<script>x</script>';
  const r = run(rep, '--html', html);
  assert.equal(r.status, 1);
  const page = fs.readFileSync(html, 'utf8');
  assert.match(page, /<i>1<\/i><pre>if \(a &#60; b\) \{<\/pre><ul><li class="mu k">/);
  assert.match(page, /killed by rejects empty input/);
  assert.match(page, /&#60;script&#62;x&#60;\/script&#62;/);
  assert.doesNotMatch(page, /<script>x<\/script>/);
});

test('html score is red below break, orange up to high, green at high', () => {
  const html = path.join(scratch, 'tone.html');
  const tone = (...statuses) => {
    run(report(...statuses), '--html', html);
    return fs.readFileSync(html, 'utf8').match(/\.score\{background:var\(--(.)\)/)[1];
  };
  assert.equal(tone(...times(8, 'Killed'), ...times(2, 'Survived')), 'r');
  assert.equal(tone(...times(17, 'Killed'), ...times(3, 'Survived')), 'o');
  assert.equal(tone(...times(9, 'Killed'), 'Survived'), 'g');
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

test('changed mode skips Stryker when no source file changed, and fails on a bad base', () => {
  const repo = fs.mkdtempSync(path.join(scratch, 'repo-'));
  const git = (...a) => spawnSync('git', a, { cwd: repo, encoding: 'utf8' });
  git('init', '-q');
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'base');
  fs.writeFileSync(path.join(repo, 'README.md'), 'docs only\n');
  fs.writeFileSync(path.join(repo, 'a.test.ts'), 'test\n');
  git('add', '.');
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '-m', 'docs');
  const skip = spawnSync(process.execPath, [gate, 'changed', '--base', 'HEAD~1'], { cwd: repo, encoding: 'utf8' });
  assert.equal(skip.status, 0);
  assert.match(skip.stdout, /NOT RUN/);
  const bad = spawnSync(process.execPath, [gate, 'changed', '--base', 'no-such-ref'], { cwd: repo, encoding: 'utf8' });
  assert.equal(bad.status, 2);
});
