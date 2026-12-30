#!/usr/bin/env node
'use strict';

// The prototype skill's review tool: the list of ratings, and the server run as a CLI.
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { get, request } = require('node:http');
const { createServer } = require('node:net');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { before, test } = require('node:test');
const { pathToFileURL } = require('node:url');

const SKILL = join(__dirname, '..', 'skills', 'prototype');
const SERVE = join(SKILL, 'scripts', 'serve.py');

let asMarkdown, keyOf, merge, numberOf, onPage, put, remove, connect, qr;
before(async () => {
  // Browser modules, so they are imported rather than required.
  const page = (name) => import(pathToFileURL(join(SKILL, 'page', name)).href);
  ({ asMarkdown, keyOf, merge, numberOf, onPage, put, remove } = await page('ratings.js'));
  ({ connect } = await page('sync.js'));
  ({ qr } = await page('qr.js'));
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

test('a rating keeps the real screen of the phone, and stays one rating per size', () => {
  const big = { ...nav, screen: { width: 430, height: 932 } };
  assert.match(asMarkdown([big], { 'shop/g': 'Desk' }, '2026-12-26'), /\(phone 430 × 932, ar, light\)/);
  assert.deepEqual(put([nav], big), [big]);
  assert.deepEqual(onPage([big], nav), [big]);
});

const box = {
  ...card,
  kind: 'area',
  selector: 'main',
  area: { x: 10, y: 20.5, width: 50, height: 5 },
  parts: [{ kind: 'button', label: 'Pay\nnow', selector: '.pay' }]
};

test('boxes in one part are kept apart, from each other and from the part itself', () => {
  const list = [card, { ...card, selector: 'main' }, box, { ...box, area: { ...box.area, x: 30 } }];
  assert.equal(list.reduce((all, r) => put(all, r), []).length, 4);
});

test('the copied list says where a box is and what it covers', () => {
  const text = asMarkdown([box], { 'shop/g': 'Desk' }, '2026-12-26');
  assert.match(text, /Covers: button "Pay now" \(`\.pay`\)/);
  assert.match(text, /Selector: `main`, the part the box was drawn in/);
  assert.match(text, /10 from its left, 20\.5 from its top, 50 wide, 5 high/);
  assert.match(asMarkdown([{ ...box, parts: [] }], { 'shop/g': 'Desk' }, ''), /only empty space/);
});

test('merging adds only the ratings that are missing', () => {
  assert.deepEqual(merge([nav], [{ ...nav, verdict: 'drop' }, card]), [nav, card]);
});

/** The server's side of /ratings, as serve.py does it. */
function fakeServer(list = [], session = 's1') {
  const state = { session, version: 0, list, view: { n: 0 } };
  const server = { state, down: 0, posts: 0 };
  const reply = (status, remote) => ({
    status,
    ok: status < 400,
    json: async () => structuredClone({ ...state, remote })
  });
  server.fetch = (remote) => async (url, options) => {
    if (server.down) return { status: server.down, ok: false };
    if (!options.body) {
      const known = url === `ratings?${state.session}.${state.version}.${state.view.n}`;
      return known ? { status: 204, ok: true } : reply(200, remote);
    }
    server.posts++;
    const sent = JSON.parse(options.body);
    if (sent.session !== state.session || sent.version !== state.version) return reply(409, remote);
    state.version++;
    state.list = sent.list;
    return reply(200, remote);
  };
  return server;
}
function screen(server, { remote = false, list = [], session = null } = {}) {
  const seen = { list, states: [] };
  const board = connect({
    list,
    session,
    fetch: server.fetch(remote),
    onTake: (state) => Object.assign(seen, state),
    onState: (state) => seen.states.push(state)
  });
  return { seen, ...board };
}
const settle = () => new Promise((done) => setTimeout(done, 20));

test('ratings made at the same time on the computer and the phone are both kept', async () => {
  const server = fakeServer();
  const [computer, phone] = [screen(server), screen(server, { remote: true })];
  await Promise.all([computer.run(), phone.run()]);
  computer.change((list) => put(list, nav));
  phone.change((list) => put(list, card));
  await settle();
  await computer.run();
  assert.equal(server.state.list.length, 2);
  assert.deepEqual(computer.seen.list, server.state.list);
  phone.change((list) => remove(list, keyOf(nav)));
  await settle();
  await computer.run();
  assert.deepEqual(computer.seen.list, [card]);
});

test('after a restart the computer sends its ratings again, and a phone only takes', async () => {
  const server = fakeServer();
  const phone = screen(server, { remote: true, list: [card], session: 'old' });
  await phone.run();
  assert.deepEqual([phone.seen.list, server.posts], [[], 0]);
  await screen(server, { list: [nav], session: 'old' }).run();
  assert.deepEqual(server.state.list, [nav]);
});

test('opening the page again does not bring back a rating that the phone deleted', async () => {
  const server = fakeServer([card]);
  const computer = screen(server, { list: [nav, card], session: 's1' });
  await computer.run();
  assert.deepEqual([computer.seen.list, server.posts], [[card], 0]);
});

test('a rating made while the computer is out of reach is sent later', async () => {
  const server = fakeServer();
  const phone = screen(server, { remote: true });
  await phone.run();
  server.down = 500;
  phone.change((list) => put(list, nav));
  await settle();
  assert.equal(phone.seen.states.at(-1), 'offline');
  server.down = 403;
  await phone.run();
  assert.equal(phone.seen.states.at(-1), 'expired');
  server.down = 0;
  await phone.run();
  assert.deepEqual([server.state.list, phone.seen.states.at(-1)], [[nav], 'ok']);
});

test('the QR code is the one that scanners read', () => {
  // Every length from 1 to 106 was read back with zbarimg when this was written. The hash holds that result.
  const url = 'http://192.168.1.20:8790/k/aZ3_-kQ9xBaZ3_-k';
  const rows = qr(url);
  assert.equal(rows.length, 29);
  const text = rows.map((row) => row.map(Number).join('')).join('\n');
  assert.equal(createHash('sha256').update(text).digest('hex').slice(0, 16), 'e801af6e07f943f4');
  assert.throws(() => qr('x'.repeat(107)), /Too long/);
});

const freePort = () =>
  new Promise((done) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });

/** Runs serve.py until `use` is done. */
async function serving(cwd, sources, port, use) {
  const server = spawn('python3', [SERVE, ...sources, '--port', String(port)], { cwd });
  try {
    let errors = '';
    server.stderr.on('data', (part) => (errors += part));
    await new Promise((done, fail) => {
      server.stdout.once('data', done);
      server.once('exit', () => fail(new Error(errors)));
    });
    await use();
  } finally {
    const closed = new Promise((done) => server.once('close', done));
    server.kill();
    await closed;
  }
}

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
  try {
    await serving(root, ['set', 'HEAD:solo', '--skip', 'tool'], port, async () => {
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
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/** Any request, with the headers as given. */
const ask = (url, { method = 'GET', headers = {}, body } = {}) =>
  new Promise((done, fail) => {
    const json = body && { 'Content-Type': 'application/json' };
    const req = request(url, { method, headers: { ...json, ...headers } }, (res) => {
      let text = '';
      res.on('data', (part) => (text += part));
      res.on('end', () => done({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', fail);
    req.end(body && JSON.stringify(body));
  });

test('only this computer can share the page, and the network needs the code', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'prototype-review-test-'));
  writeFileSync(join(root, 'index.html'), '<title>One</title>');
  const port = await freePort();
  const home = `http://127.0.0.1:${port}`;
  const on = { method: 'POST', body: { on: true } };
  try {
    await serving(root, ['.'], port, async () => {
      const { session, version } = JSON.parse((await ask(`${home}/ratings`)).text);
      const save = { method: 'POST', body: { session, version, list: [nav] } };
      assert.equal((await ask(`${home}/ratings`, save)).status, 200);
      const late = await ask(`${home}/ratings`, { ...save, body: { ...save.body, list: [] } });
      assert.deepEqual([late.status, JSON.parse(late.text).list], [409, [nav]]);
      assert.equal((await ask(`${home}/ratings?${session}.1.0`)).status, 204);
      assert.equal((await ask(`${home}/ratings`, { ...save, body: { list: 1 } })).status, 400);

      // What another website open in the same browser could try.
      const plain = { ...on, headers: { 'Content-Type': 'text/plain' } };
      assert.equal((await ask(`${home}/share`, plain)).status, 415);
      const posing = { ...on, headers: { Host: `evil.example:${port}` } };
      assert.equal((await ask(`${home}/share`, posing)).status, 404);
      assert.equal(JSON.parse((await ask(`${home}/share`)).text).url, null);

      // Where the computer is reaches the phone through the same question.
      const view = { method: 'POST', body: { proto: 'x', route: '#/a' } };
      assert.equal((await ask(`${home}/view`, view)).status, 200);
      const moved = await ask(`${home}/ratings?${session}.1.0`);
      assert.deepEqual(JSON.parse(moved.text).view, { n: 1, proto: 'x', route: '#/a' });
      assert.equal((await ask(`${home}/view`, { ...view, body: { proto: 1 } })).status, 400);

      const { url, error } = JSON.parse((await ask(`${home}/share`, on)).text);
      if (error === 'no-network') return t.diagnostic('no network here, so sharing was not tested');
      const { origin } = new URL(url);
      for (const path of ['/', '/ratings', '/prototypes.json', '/k/wrong'])
        assert.equal((await ask(origin + path)).status, 403, path);
      const entry = await ask(url);
      assert.deepEqual([entry.status, entry.headers.location], [303, '/']);
      const headers = { Cookie: entry.headers['set-cookie'][0].split(';')[0] };
      assert.equal((await ask(`${origin}/`, { headers })).status, 200);
      const phone = JSON.parse((await ask(`${origin}/ratings`, { headers })).text);
      assert.deepEqual([phone.remote, phone.list], [true, [nav]]);
      assert.equal((await ask(`${origin}/share`, { ...on, headers })).status, 404);
      assert.equal((await ask(`${origin}/view`, { ...view, headers })).status, 404);

      await ask(`${home}/share`, { method: 'POST', body: { on: false } });
      await assert.rejects(ask(`${origin}/`, { headers }));
      const again = JSON.parse((await ask(`${home}/share`, on)).text).url;
      assert.notEqual(again, url);
      assert.equal((await ask(`${origin}/`, { headers })).status, 403);
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
