#!/usr/bin/env node

'use strict';

// Contract test for the staged-secret scans documented in
// references/security-checklist.md,
// skills/security-and-hardening/references/hardening-patterns.md, and
// skills/git-workflow-and-versioning/SKILL.md (issue #717). The earlier form
// piped the staged diff through a printing grep, so a staged credential's raw
// value was echoed into terminal output and any agent tool log. Each
// documented command is extracted verbatim and run against fixture repos: the
// staged file must be named in the output while the sentinel value itself
// never reaches stdout or stderr. The later tests cover the branch scan in
// skills/pr/SKILL.md, and /ship-check, which runs that scan by reference.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { after, test } = require('node:test');

const ROOT = path.join(__dirname, '..');
const DOCS = [
  'references/security-checklist.md',
  'skills/security-and-hardening/references/hardening-patterns.md',
  'skills/git-workflow-and-versioning/SKILL.md',
];
const SENTINEL = 'FAKE_SENTINEL_FOR_TEST_ONLY_4b8d2f1a';
// Only a --name-only pickaxe scan can satisfy the contract: any form that
// prints matched diff lines leaks the value it was meant to flag.
const SCAN = /git diff --(?:staged|cached) [^`\n]*--name-only/g;

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: 'Secret Scan Test',
  GIT_AUTHOR_EMAIL: 'secret-scan@example.invalid',
  GIT_COMMITTER_NAME: 'Secret Scan Test',
  GIT_COMMITTER_EMAIL: 'secret-scan@example.invalid',
  GIT_CONFIG_GLOBAL: '/dev/null',
};

const sandboxes = [];
after(() => {
  for (const dir of sandboxes) fs.rmSync(dir, { recursive: true, force: true });
});

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', env: GIT_ENV });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
}

function fixture(file, contents) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'staged-secret-scan-'));
  sandboxes.push(dir);
  git(dir, 'init', '-q');
  fs.writeFileSync(path.join(dir, file), contents);
  git(dir, 'add', file);
  return dir;
}

function documentedScans() {
  return DOCS.map((rel) => {
    const md = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const cmds = md.match(SCAN) || [];
    assert.equal(cmds.length, 1, `${rel} must document exactly one --name-only staged-secret scan`);
    return { rel, command: cmds[0] };
  });
}

test('documented staged-secret scans name the file, never the secret', (t) => {
  if (spawnSync('bash', ['-c', 'true']).status !== 0) return t.skip('bash unavailable');
  const secret = fixture('config.env', `API_KEY=${SENTINEL}\n`);
  const clean = fixture('notes.txt', 'nothing sensitive here\n');
  for (const { rel, command } of documentedScans()) {
    const hit = spawnSync('bash', ['-c', command], { cwd: secret, env: GIT_ENV, encoding: 'utf8' });
    assert.match(hit.stdout, /config\.env/, `${rel}: the staged file must be named`);
    assert.ok(
      !(hit.stdout + hit.stderr).includes(SENTINEL),
      `${rel}: the secret value must never be printed`,
    );
    const miss = spawnSync('bash', ['-c', command], { cwd: clean, env: GIT_ENV, encoding: 'utf8' });
    assert.equal((miss.stdout + miss.stderr).trim(), '', `${rel}: a clean diff must print nothing`);
  }
});

// /pr scans every commit the push would publish. The staged scan reads an
// empty index once work is committed, and a scan of the net diff misses a
// secret one commit adds and a later one removes.
test('the /pr branch scan names committed files, even when the secret was removed later', (t) => {
  if (spawnSync('bash', ['-c', 'true']).status !== 0) return t.skip('bash unavailable');
  const md = fs.readFileSync(path.join(ROOT, 'skills/pr/SKILL.md'), 'utf8');
  const cmds = md.match(/git log origin\/<base>\.\.HEAD [^`\n]*--name-only[^`\n]*/g) || [];
  assert.equal(cmds.length, 1, 'skills/pr/SKILL.md must document exactly one branch scan');
  const command = cmds[0].replace('<base>', 'main');

  const dir = fixture('notes.txt', 'nothing sensitive here\n');
  git(dir, 'commit', '-qm', 'base');
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const scan = () => spawnSync('bash', ['-c', command], { cwd: dir, env: GIT_ENV, encoding: 'utf8' });
  const commit = (contents, message) => {
    fs.writeFileSync(path.join(dir, 'config.env'), contents);
    git(dir, 'add', 'config.env');
    git(dir, 'commit', '-qm', message);
  };

  commit('PORT=3000\n', 'add config');
  const clean = scan();
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(clean.stdout.trim(), '', 'a clean branch must print nothing');

  commit(`API_KEY=${SENTINEL}\n`, 'add key');
  assert.match(scan().stdout, /config\.env/, 'a committed secret must be named');

  commit('PORT=3000\n', 'drop key');
  const hit = scan();
  assert.match(hit.stdout, /config\.env/, 'a secret removed later is still in the history');
  assert.ok(!(hit.stdout + hit.stderr).includes(SENTINEL), 'the value must never be printed');
});

// Made-up values, assembled at run time so this file holds nothing that looks like a key.
test('the /pr branch scan knows the common kinds of secret, and looks inside merges', (t) => {
  if (spawnSync('bash', ['-c', 'true']).status !== 0) return t.skip('bash unavailable');
  const md = fs.readFileSync(path.join(ROOT, 'skills/pr/SKILL.md'), 'utf8');
  const command = md.match(/git log origin\/<base>\.\.HEAD [^`\n]*/)[0].replace('<base>', 'main');
  const x = (n) => 'X'.repeat(n);
  const kinds = {
    'camel.js': `const apiKey = '${x(12)}'`,
    'aws.txt': `id: ${'AK' + 'IA'}${x(16)}`,
    'pem.txt': `-----${'BEGIN'} RSA PRIVATE KEY-----`,
    'url.txt': `DB=postgres://app:${x(8)}@db/main`,
    'stripe.txt': `pay: ${'sk' + '_live_'}${x(12)}`,
    'github.txt': `ci: ${'gh' + 'p_'}${x(20)}`,
    'passwd.txt': `passwd=${x(8)}`,
    'header.txt': `Authorization: Bearer ${x(12)}`,
    'google.txt': `maps: ${'AI' + 'za'}${x(35)}`,
    'slack.txt': `hook: ${'xo' + 'xb-'}${x(12)}`,
    'jwt.txt': `t: ${'ey' + 'J'}${x(12)}`,
    'plain.txt': `password=${x(8)}`,
    'redis.txt': `cache: redis://:${x(8)}@cache`,
    'dbpass.txt': `DB_PASS=${x(8)}`,
    'mysql.txt': `MYSQL_PWD=${x(8)}`,
    'crypt.txt': `ENCRYPTION_KEY=${x(8)}`,
    'azure.txt': `AccountKey=${x(8)}`,
    'gitlab.txt': `ci: ${'gl' + 'pat-'}${x(20)}`,
    'npm.txt': `ci: ${'np' + 'm_'}${x(36)}`,
    'mail.txt': `send: ${'S' + 'G.'}${x(22)}`,
  };
  const harmless = { 'a.md': 'Run the task-list check at https://example.com:8080/a and ask @team.\n', 'b.js': 'const monkey = risk_level(disk_usage); // task-test, disk-project, first-pass\n' };

  const dir = fixture('f.txt', 'base\n');
  const commit = (message) => { git(dir, 'add', '-A'); git(dir, 'commit', '-qm', message); };
  const scan = () => spawnSync('bash', ['-c', command], { cwd: dir, env: GIT_ENV, encoding: 'utf8' });
  git(dir, 'checkout', '-qB', 'main');
  commit('base');
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(dir, 'checkout', '-qb', 'feature');
  for (const [file, text] of Object.entries(harmless)) fs.writeFileSync(path.join(dir, file), text);
  commit('harmless');
  assert.equal(scan().stdout.trim(), '', 'ordinary words must not match');
  for (const [file, text] of Object.entries(kinds)) {
    fs.writeFileSync(path.join(dir, file), `${text}\n`);
    commit(file);
  }
  const found = scan();
  for (const file of Object.keys(kinds)) assert.ok(found.stdout.split('\n').includes(file), `${file} must be named`);
  assert.ok(!found.stdout.includes(x(8)), 'no value may be printed');

  // A secret typed while resolving a conflict is in no ordinary commit.
  git(dir, 'checkout', '-q', 'main');
  fs.writeFileSync(path.join(dir, 'f.txt'), 'main\n');
  commit('main');
  git(dir, 'checkout', '-q', 'feature');
  fs.writeFileSync(path.join(dir, 'f.txt'), 'feature\n');
  commit('feature');
  assert.ok(!scan().stdout.split('\n').includes('f.txt'));
  spawnSync('git', ['merge', '-q', 'main'], { cwd: dir, env: GIT_ENV });
  fs.writeFileSync(path.join(dir, 'f.txt'), `password=${x(8)}\n`);
  commit('merge');
  assert.ok(scan().stdout.split('\n').includes('f.txt'), 'a merge commit must be scanned');
});

// /ship-check points at the /pr scan instead of copying it, so the two can't
// drift apart. It adds the work that is not committed yet, which /pr asks about.
test('/ship-check uses the /pr pattern, on a local base and on uncommitted work', (t) => {
  if (spawnSync('bash', ['-c', 'true']).status !== 0) return t.skip('bash unavailable');
  const pr = fs.readFileSync(path.join(ROOT, 'skills/pr/SKILL.md'), 'utf8');
  const shipCheck = fs.readFileSync(path.join(ROOT, 'skills/ship-check/SKILL.md'), 'utf8');
  assert.equal(pr.split('**Secrets.**').length, 2, 'the item /ship-check searches for must exist once in /pr');
  assert.ok(shipCheck.includes('`**Secrets.**`') && shipCheck.includes('](../pr/SKILL.md)'));
  assert.ok(!shipCheck.includes('AKIA'), 'the pattern lives in /pr only');

  const branchScan = pr.match(/git log origin\/<base>\.\.HEAD [^`\n]*/)[0];
  const pattern = branchScan.match(/-G'([^']+)'/)[1];
  const uncommitted = shipCheck.match(/^ *git (?:diff HEAD|ls-files) .*'<pattern>'.*$/gm) || [];
  assert.equal(uncommitted.length, 2, 'one command for tracked files, one for untracked files');

  const dir = fixture('notes.txt', 'nothing sensitive here\n');
  git(dir, 'checkout', '-qB', 'main');
  git(dir, 'commit', '-qm', 'base');
  git(dir, 'checkout', '-qb', 'feature');
  const bash = (command) => spawnSync('bash', ['-c', command], { cwd: dir, env: GIT_ENV, encoding: 'utf8' });
  const scan = () => uncommitted.map((command) => bash(command.replace('<pattern>', () => pattern)));
  for (const r of scan()) assert.equal(r.stdout + r.stderr, '', 'a clean tree must print nothing');

  fs.writeFileSync(path.join(dir, '.gitignore'), '.env\n');
  fs.writeFileSync(path.join(dir, '.env'), `API_KEY=${SENTINEL}\n`);
  fs.writeFileSync(path.join(dir, 'new file.env'), `API_KEY=${SENTINEL}\n`);
  fs.writeFileSync(path.join(dir, 'notes.txt'), `API_KEY=${SENTINEL}\n`);
  const [tracked, untracked] = scan();
  assert.equal(tracked.stdout.trim(), 'notes.txt');
  assert.equal(untracked.stdout.trim(), 'new file.env', 'an ignored file is not part of the change');

  git(dir, 'commit', '-qam', 'add key');
  const committed = bash(branchScan.replace('origin/<base>', 'main'));
  assert.match(committed.stdout, /notes\.txt/);
  for (const r of [tracked, untracked, committed]) {
    assert.ok(!(r.stdout + r.stderr).includes(SENTINEL), 'the value must never be printed');
  }
});
