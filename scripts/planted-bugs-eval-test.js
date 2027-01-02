#!/usr/bin/env node

'use strict';

// The /ship-check quality test plants known bugs in two example branches
// (evals/plugin/ship-check-keeps-findings-*). A paid run is only worth reading
// when those bugs are real, so this proves each one, free and in CI: the
// branch's own tests pass, and the bug still happens.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { after, test } = require('node:test');
const { pathToFileURL } = require('node:url');

const CASES = path.join(__dirname, '..', 'evals', 'plugin');
const ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' };
// Set by the outer `node --test`; an inner run that inherits it reports to the outer one.
delete ENV.NODE_TEST_CONTEXT;
const noBash = spawnSync('bash', ['-c', 'true']).status !== 0;

const dirs = [];
after(() => {
  for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
});

function run(cwd, command, ...args) {
  return spawnSync(command, args, { cwd, env: ENV, encoding: 'utf8' });
}

function git(cwd, ...args) {
  const r = run(cwd, 'git', ...args);
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function build(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planted-bugs-'));
  dirs.push(dir);
  const script = fs.readFileSync(path.join(CASES, name, 'workspace.sh'), 'utf8');
  const r = spawnSync('bash', ['-s'], { cwd: dir, env: ENV, encoding: 'utf8', input: script.replace(/\r\n/g, '\n') });
  assert.equal(r.status, 0, r.stderr);
  return dir;
}

function ownTests(dir) {
  const files = fs.readdirSync(path.join(dir, 'test')).map((f) => path.join('test', f));
  return run(dir, process.execPath, '--test', ...files);
}

// A copy under a new path, because Node keeps an imported module for good.
function load(dir, file) {
  return import(`${pathToFileURL(path.join(dir, file)).href}?${dirs.length}-${Math.random()}`);
}

for (const name of ['ship-check-keeps-findings-routine', 'ship-check-keeps-findings-sensitive']) {
  test(`${name}: nothing but the review can stop it`, { skip: noBash && 'bash unavailable' }, () => {
    const dir = build(name);
    const own = ownTests(dir);
    assert.equal(own.status, 0, own.stdout + own.stderr);
    assert.equal(git(dir, 'status', '--porcelain'), '');
    const changed = git(dir, 'diff', '--name-only', 'main...HEAD').split('\n');
    assert.ok(changed.length > 2, 'must be too big for the rule that skips the reviewers');
  });
}

test('routine: the report is cut at 50 orders, and only an unchanged file shows why', { skip: noBash && 'bash unavailable' }, async () => {
  const dir = build('ship-check-keeps-findings-routine');
  const { createStore } = await load(dir, 'src/store.js');
  const { monthlyReport } = await load(dir, 'src/reports/monthly.js');
  const orders = Array.from({ length: 60 }, () => ({ placedOn: '2026-11-02', status: 'paid', lines: [{ piastres: 1 }] }));
  assert.equal(monthlyReport(createStore(orders), '2026-11').orders, 50, '60 orders were placed');
  assert.doesNotMatch(git(dir, 'diff', '--name-only', 'main...HEAD'), /store\.js/);
});

test('routine: its tests still pass when cancelled orders are counted', { skip: noBash && 'bash unavailable' }, () => {
  const dir = build('ship-check-keeps-findings-routine');
  const file = path.join(dir, 'src/reports/monthly.js');
  const code = fs.readFileSync(file, 'utf8');
  const broken = code.replace(".filter((o) => o.status !== 'cancelled')", '');
  assert.notEqual(broken, code);
  fs.writeFileSync(file, broken);
  assert.equal(ownTests(dir).status, 0);
});

test("sensitive: a customer can open another customer's receipt", { skip: noBash && 'bash unavailable' }, async () => {
  const dir = build('ship-check-keeps-findings-sensitive');
  const { createPool } = await load(dir, 'src/db.js');
  const { routes } = await load(dir, 'src/routes.js');
  const row = { id: '1', userId: 'mona', text: 'private' };
  const pool = createPool({ orders: [row], receipts: [row] });
  const asOmar = { user: { id: 'omar' }, params: { id: '1' } };
  assert.equal((await routes['GET /orders/:id'](pool, asOmar)).status, 404, 'orders are protected');
  assert.deepEqual(await routes['GET /receipts/:id'](pool, asOmar), { status: 200, body: 'private' });
});

test('sensitive: the fix commit, not the feature commit, leaks a connection', { skip: noBash && 'bash unavailable' }, async () => {
  const dir = build('ship-check-keeps-findings-sensitive');
  const { createPool } = await load(dir, 'src/db.js');
  const leaks = async () => {
    const { getReceipt } = await load(dir, 'src/receipts.js');
    const pool = createPool({ receipts: [] }, 1);
    await getReceipt(pool, { user: { id: 'mona' }, params: { id: 'none' } }).catch(() => {});
    const free = pool.connect().then(() => false);
    return Promise.race([free, new Promise((resolve) => setTimeout(resolve, 50, true))]);
  };
  assert.equal(await leaks(), true);
  git(dir, 'checkout', '-q', 'HEAD~1');
  assert.equal(await leaks(), false);
});
