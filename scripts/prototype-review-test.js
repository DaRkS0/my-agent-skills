#!/usr/bin/env node
'use strict';

// The prototype skill's review tool: the list of ratings, and the server run as a CLI.
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { get } = require('node:http');
const { createServer } = require('node:net');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { before, test } = require('node:test');
const { pathToFileURL } = require('node:url');

const SKILL = join(__dirname, '..', 'skills', 'prototype');
const SERVE = join(SKILL, 'scripts', 'serve.py');

let asMarkdown, keyOf, numberOf, onPage, put, remove;
before(async () => {
  // A browser module, so it is imported rather than required.
  ({ asMarkdown, keyOf, numberOf, onPage, put, remove } = await import(
    pathToFileURL(join(SKILL, 'page', 'ratings.js')).href
  ));
});

const nav = {
  proto: 'shop/g',
  route: '#/customer/home',
  size: 'phone',
  selector: 'nav.tabs',
  kind: 'nav',
  label: 'Main menu',
  lang: 'ar',
  theme: 'light',
  verdict: 'keep',
  reasons: ['colour', 'type'],
  note: 'أكبر\nشوية',
  mix: true,
  everywhere: true
};
const card = {
  ...nav,
  selector: '.card',
  kind: 'card',
  label: '',
  verdict: 'drop',
  reasons: [],
  note: '',
  mix: false,
  everywhere: false
};

test('rating the same part again replaces the first rating', () => {
  const list = put(put([], nav), { ...nav, route: '#/customer/bookings', verdict: 'drop' });
  assert.equal(list.length, 1);
  assert.equal(list[0].verdict, 'drop');
});

test('editing a rating keeps its place, so its number stays the same', () => {
  const list = put(put([], nav), card);
  assert.deepEqual([numberOf(list, nav), numberOf(list, card)], [1, 2]);
  const again = { ...nav, verdict: 'change', everywhere: false };
  const edited = put(list, again, keyOf(nav));
  assert.deepEqual(edited, [card, again]);
  assert.equal(numberOf(edited, again), 1);
  assert.equal(numberOf([{ ...nav, proto: 'shop/a' }, ...edited], card), 2);
});

test('phone and desktop ratings of one part are kept apart', () => {
  assert.equal(put(put([], nav), { ...nav, size: 'desktop' }).length, 2);
});

test('narrowing a rating from every page to one page does not leave the old one behind', () => {
  assert.deepEqual(put([nav], { ...nav, everywhere: false }, keyOf(nav)), [
    { ...nav, everywhere: false }
  ]);
});

test('a page shows its own ratings and the shared ones', () => {
  const list = [nav, card];
  assert.deepEqual(onPage(list, { ...nav, route: '#/customer/bookings' }), [nav]);
  assert.deepEqual(onPage(list, nav), list);
  assert.deepEqual(onPage(list, { ...nav, size: 'desktop' }), []);
  assert.deepEqual(remove(list, keyOf(card)), [nav]);
});

test('the copied list holds what is needed to find and act on each part', () => {
  const text = asMarkdown([nav, card], { 'shop/g': 'Desk', 'shop/a': 'Warm' }, '2026-12-26');
  assert.match(text, /2 ratings: 1 keep, 0 change, 1 drop\. 1 marked for the mix\./);
  assert.match(text, /## Desk \(`shop\/g`\)/);
  assert.doesNotMatch(text, /Warm|### Change/);
  assert.match(
    text,
    /- \*\*nav\*\* "Main menu"\n {2}- Note: أكبر شوية\n {2}- Why: colours, font and text size/
  );
  assert.match(
    text,
    /Take this into the mix\n {2}- Where: `#\/customer\/home`, on every page \(phone, ar, light\)/
  );
  assert.match(text, /Selector: `\.card`/);
});

const freePort = () =>
  new Promise((done) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });

/** node:http sends the path as written, so `..` reaches the server. */
const read = (port, path) =>
  new Promise((done, fail) => {
    get({ host: '127.0.0.1', port, path }, (res) => {
      let body = '';
      res.on('data', (part) => (body += part));
      res.on('end', () => done({ status: res.statusCode, body }));
    }).on('error', fail);
  });

test('serves a folder and a branch side by side, and nothing outside them', async () => {
  const root = mkdtempSync(join(tmpdir(), 'prototype-review-test-'));
  const write = (path, text) => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' });
  write('set/a/index.html', '<title>A &amp; co</title>');
  write('set/tool/index.html', '<title>Tool</title>');
  write('set/shared/x.js', 'shared');
  write('solo/index.html', '<title>Solo</title>');
  write('secret.txt', 'secret');
  git('init', '-q');
  git('add', 'solo');
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.invalid',
    'commit',
    '-qm',
    'x',
    '--no-verify'
  );
  rmSync(join(root, 'solo'), { recursive: true });

  const port = await freePort();
  const args = [SERVE, 'set', 'HEAD:solo', '--skip', 'tool', '--port', String(port)];
  const server = spawn('python3', args, { cwd: root });
  try {
    let errors = '';
    server.stderr.on('data', (part) => (errors += part));
    await new Promise((done, fail) => {
      server.stdout.once('data', done);
      server.once('exit', () => fail(new Error(errors)));
    });
    const list = JSON.parse((await read(port, '/prototypes.json')).body);
    assert.deepEqual(
      list.map((p) => [p.id, p.title, p.base]),
      [
        ['set/a', 'A & co', '/p/set/a/'],
        ['solo', 'Solo', '/p/solo/']
      ]
    );
    assert.match((await read(port, '/p/solo/')).body, /Solo/);
    assert.equal((await read(port, '/p/set/shared/x.js')).body, 'shared');
    assert.match((await read(port, '/')).body, /app\.js/);
    for (const path of ['/p/set/../secret.txt', '/p/set/%2e%2e/secret.txt', '/p/other/x'])
      assert.equal((await read(port, path)).status, 404, path);
  } finally {
    server.kill();
    await new Promise((done) => server.once('close', done));
    rmSync(root, { recursive: true, force: true });
  }
});
