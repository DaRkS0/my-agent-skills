#!/usr/bin/env node
'use strict';

// Exercise the shipped checklist gate as a CLI, against plans in throwaway git repositories.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { after, test } = require('node:test');

const gate = path.join(__dirname, '..', 'skills', 'planning-and-task-breakdown', 'scripts', 'checklist-gate.mjs');
const env = {
  ...process.env,
  GIT_AUTHOR_NAME: 'Checklist Test', GIT_AUTHOR_EMAIL: 'checklist@example.invalid',
  GIT_COMMITTER_NAME: 'Checklist Test', GIT_COMMITTER_EMAIL: 'checklist@example.invalid',
  GIT_CONFIG_GLOBAL: '/dev/null', // not os.devNull: Git for Windows can't open \\.\nul
  GIT_CONFIG_NOSYSTEM: '1', // Git for Windows sets core.autocrlf there
};
const sandboxes = [];
after(() => sandboxes.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));

const PLAN = `# Plan
## Task List
### Phase 1
- [ ] Task 1: Contract
- [ ] Task 2: Endpoint

### Checkpoint: After Tasks 1-2
- [ ] All tests pass
- [ ] Review with human before proceeding

## Task Details
### Task 1: Contract
**Acceptance criteria:**
- [ ] Schema rejects an empty title (AC-1)
**Verification:**
- [ ] Tests pass: \`npm test contract\`

### Task 2: Endpoint
- [ ] Returns 403 for another user
- [ ] Tests pass: \`npm test endpoint\`

\`\`\`markdown
- [ ] an example, not a box
\`\`\`
`;
const tick = (text, ...labels) => labels.reduce((s, l) => {
  assert.ok(s.includes(`- [ ] ${l}`), l);
  return s.replace(`- [ ] ${l}`, `- [x] ${l}`);
}, text);
const TASK_1 = ['Task 1', 'Schema rejects', 'Tests pass: `npm test contract'];

function git(dir, ...args) {
  const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8', env });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
}
function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'checklist-gate-'));
  sandboxes.push(dir);
  git(dir, 'init', '-q', '-b', 'main');
  write(dir, 'README.md', 'x\n');
  commit(dir, 'base');
  git(dir, 'checkout', '-qb', 'feature');
  write(dir, '.engineering/plans/f.md', PLAN);
  commit(dir, 'plan');
  return dir;
}
const hash = (dir) => spawnSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: dir, encoding: 'utf8', env }).stdout.trim();
function write(dir, file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}
function commit(dir, message) { git(dir, 'add', '-A'); git(dir, 'commit', '-qm', message); }
const run = (dir, args, input = '') => spawnSync(process.execPath, [gate, ...args], { cwd: dir, encoding: 'utf8', env, input });
const plan = '.engineering/plans/f.md';

test('a task passes only when its own box and every sub-box are ticked', () => {
  const dir = repo();
  let r = run(dir, [plan, '--task', '1']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /0 of 3 boxes/);
  assert.match(r.stderr, /open: Schema rejects/);
  assert.doesNotMatch(r.stderr, /403/);

  write(dir, plan, tick(PLAN, 'Schema rejects', 'Tests pass: `npm test contract'));
  assert.equal(run(dir, [plan, '--task', '1']).status, 1, 'the task box itself is still open');

  write(dir, plan, tick(PLAN, ...TASK_1));
  r = run(dir, [plan, '--task', '1']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(run(dir, [plan]).status, 1, 'the whole plan is not done');
});

test('a ticked task with an open sub-box fails in every mode', () => {
  const dir = repo();
  write(dir, plan, tick(PLAN, 'Task 1'));
  for (const args of [['--progress'], ['--task', '2'], []]) {
    const r = run(dir, [plan, ...args]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /f\.md:4 {2}ticked, but a box under it is open: Task 1/);
  }
  write(dir, 'nested.md', '- [x] Task: do it\n  - Acceptance:\n    - [ ] works\n- [ ] Task: next\n');
  assert.equal(run(dir, ['nested.md', '--progress']).status, 1, 'nesting counts, through a plain bullet too');
});

test('--progress on a whole plan accepts open boxes', () => {
  const dir = repo();
  write(dir, plan, tick(PLAN, ...TASK_1));
  assert.equal(run(dir, [plan, '--progress']).status, 0);
});

test('a checkpoint is checked by its heading', () => {
  const dir = repo();
  write(dir, plan, tick(PLAN, 'All tests pass'));
  const r = run(dir, [plan, '--section', 'after tasks 1-2']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /1 of 2/);
  assert.match(r.stderr, /Review with human/);
});

test('deleting or rewording a box does not get past the gate; an open note does not trip it', () => {
  const dir = repo();
  const ticked = tick(PLAN, ...TASK_1);
  write(dir, plan, ticked.replace('- [x] Schema rejects an empty title (AC-1)\n', ''));
  assert.match(run(dir, [plan, '--task', '1']).stderr, /removed or reworded.*Schema rejects/);
  write(dir, plan, ticked.replace('- [x] Tests pass: `npm test contract`', '- [x] Tests look fine'));
  assert.equal(run(dir, [plan, '--task', '1']).status, 1);
  write(dir, plan, PLAN.replace('403 for another user', '403 for another user (open: no second test account)'));
  assert.equal(run(dir, [plan, '--progress']).status, 0);

  // The same text appears more than once in real plans, so copies are counted.
  write(dir, 'dup.md', '- [ ] Tests pass\n- [ ] Tests pass\n');
  commit(dir, 'dup');
  write(dir, 'dup.md', '- [x] Tests pass\n');
  assert.equal(run(dir, ['dup.md']).status, 1);
});

test('nothing to check is an error, never a pass', () => {
  const dir = repo();
  assert.equal(run(dir, [plan, '--task', '9']).status, 2);
  assert.equal(run(dir, ['README.md']).status, 2);
  // 3, not 2: "it could not run" must never read as "this file has no boxes".
  for (const args of [['missing.md'], [], [plan, '--tsk', '1'], [plan, '--task', '1', '--section', 'After'], [plan, '--base', 'origin/nope'], ['--changed', 'main', plan]]) {
    assert.equal(run(dir, args).status, 3, args.join(' '));
  }
});

test('several files, and a tracker item on stdin', () => {
  const dir = repo();
  write(dir, 'a.md', '- [x] one\n');
  write(dir, 'b.md', '1. [X] AC-1: two\r\n2. [ ] AC-2: three\r\n');
  const r = run(dir, ['a.md', 'b.md']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /b\.md:2 {2}open: AC-2: three/);
  assert.equal(run(dir, ['-'], '- [x] done\n').status, 0);
  assert.equal(run(dir, ['-'], '- [ ] not done\n').status, 1);
});

test('only a real fence hides boxes', () => {
  const dir = repo();
  const open = (text) => run(dir, ['-'], text).stderr.match(/open: .*/g) ?? [];
  assert.deepEqual(open('- [x] a\n~~~\n- [ ] example\n~~~\n- [ ] b\n'), ['open: b']);
  assert.deepEqual(open('- [x] a\n````md\n```\n- [ ] example\n```\n````\n- [ ] b\n'), ['open: b']);
  assert.deepEqual(open('- [x] a\n- ```sh\n  npm test\n  ```\n- [ ] b\n'), ['open: b'], 'a fence opened inside a list item');
  assert.deepEqual(open('- [x] a\n```npm test``` must pass\n- [ ] b\n'), ['open: b'], 'inline code is not a fence');
});

test('task ids, bold labels and tabs', () => {
  const dir = repo();
  write(dir, 'p.md', '- [x] **Task 2A: x**\n\t- [ ] sub\n- [x] other\n');
  let r = run(dir, ['p.md', '--task', '2a']);
  assert.match(r.stdout, /1 of 2/);
  assert.match(r.stderr, /a box under it is open: \*\*Task 2A/);
  assert.match(run(dir, ['p.md', '--task', '2A']).stdout, /1 of 2/);
  // Two spaces against a tab: the tab is deeper.
  write(dir, 'p.md', '- a\n  - [x] parent\n\t- [ ] child\n');
  assert.match(run(dir, ['p.md', '--progress']).stderr, /a box under it is open: parent/);
  // Making a label bold is not rewording it.
  write(dir, 'p.md', '- [ ] Works\n');
  commit(dir, 'p');
  write(dir, 'p.md', '- [x] **Works**\n');
  assert.equal(run(dir, ['p.md']).status, 0);
  // A checkpoint line that names tasks belongs to the checkpoint.
  write(dir, 'q.md', '- [x] Task 1: a\n## Checkpoint: End\n- [ ] Task 1 and Task 2 work together\n');
  assert.equal(run(dir, ['q.md', '--task', '1']).status, 0);
  assert.equal(run(dir, ['q.md', '--section', 'Checkpoint: End']).status, 1);
});

test('the "(plan approval)" note the planning skill asks for is accepted', () => {
  const dir = repo();
  write(dir, plan, tick(PLAN, 'All tests pass', 'Review with human').replace('before proceeding', 'before proceeding (plan approval)'));
  const r = run(dir, [plan, '--section', 'After Tasks 1-2']);
  assert.equal(r.status, 0, r.stderr);
  write(dir, plan, tick(PLAN, 'All tests pass', 'Review with human').replace('before proceeding', 'before proceeding (skipped)'));
  assert.equal(run(dir, [plan, '--section', 'After Tasks 1-2']).status, 1, 'any other added text is rewording');
});

test('--task with --progress needs a reason for each box left open', () => {
  const dir = repo();
  const args = [plan, '--task', '1', '--progress'];
  let r = run(dir, args);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /open without a reason.*Schema rejects/);
  const half = tick(PLAN, 'Schema rejects');
  assert.equal(run(dir, (write(dir, plan, half), args)).status, 1);
  write(dir, plan, half.replace('npm test contract`', 'npm test contract` (open: no database here)'));
  r = run(dir, args);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(run(dir, [plan, '--task', '1']).status, 1, 'without --progress an open box still fails');
  write(dir, plan, half.replace('npm test contract`', 'npm test contract` (open: )'));
  assert.equal(run(dir, args).status, 1, 'an empty reason is no reason');
  write(dir, plan, half.replace('npm test contract`', 'npm test contract`\n  (open: the database\n  is down)'));
  assert.equal(run(dir, args).status, 0, 'a reason on the next line');
  write(dir, plan, half.replace('npm test contract`', 'npm test contract` (open: waits) (plan approval)'));
  assert.equal(run(dir, args).status, 0, 'two notes');
  write(dir, plan, tick(PLAN, 'Schema rejects', 'Tests pass: `npm test contract'));
  assert.match(run(dir, args).stderr, /open without a reason.*Task 1/, 'nothing holds the task box open');
  assert.equal(run(dir, [plan, '--section', 'After Tasks 1-2', '--progress']).status, 1);
});

test('a task ticked the old way is noted, and does not block the next task', () => {
  const dir = repo();
  const old = tick(PLAN, 'Task 1');
  write(dir, plan, old);
  commit(dir, 'task 1, before the rule');
  const next = tick(old, 'Task 2', 'Returns 403', 'Tests pass: `npm test endpoint');
  write(dir, plan, next);
  const r = run(dir, [plan, '--task', '2']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /note: .*Task 1.*already so/);
  assert.equal(run(dir, [plan, '--task', '1']).status, 1, 'the task being checked is never excused');
  write(dir, plan, next.replace('- [ ] Schema rejects an empty title (AC-1)', '- [ ] Schema rejects an empty title (AC-1) (open: later)').replace('- [ ] Tests pass: `npm test contract`', '- [x] Tests pass: `npm test contract`'));
  assert.match(run(dir, [plan, '--task', '1', '--progress']).stderr, /a box under it is open: Task 1/);
  write(dir, plan, next);
  assert.equal(run(dir, [plan, '--task', '2', '--base', 'main']).status, 1, 'new since the branch left main');
});

test('a spec without boxes does not hide the problems of the plan', () => {
  const dir = repo();
  write(dir, 'spec.md', '# Spec\n- works\n');
  let r = run(dir, ['spec.md', plan]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no checkboxes found in spec\.md/);
  assert.match(r.stderr, /open: Schema rejects/);
  write(dir, plan, PLAN.replaceAll('- [ ]', '- [x]'));
  assert.equal(run(dir, [plan, 'spec.md']).status, 2);
});

test('--base finds a box dropped in an earlier commit', () => {
  const dir = repo();
  const args = [plan, '--progress', '--base', 'main'];
  const without = PLAN.replace('- [ ] Returns 403 for another user\n', '');
  write(dir, plan, without);
  write(dir, 'src/a.js', '1\n');
  commit(dir, 'code, and a box gone');
  const bad = hash(dir);
  assert.equal(run(dir, [plan, '--progress']).status, 0, 'the last commit alone does not show it');
  let r = run(dir, args);
  assert.equal(r.status, 1);
  assert.match(r.stderr, new RegExp(`by ${bad}, together with other changes: Returns 403`));

  write(dir, plan, PLAN);
  commit(dir, 'restore');
  assert.equal(run(dir, args).status, 0);
  write(dir, plan, without);
  commit(dir, 'agreed: drop the 403 criterion');
  r = run(dir, args);
  assert.equal(r.status, 0, 'a commit of its own is a scope change');
  assert.match(r.stdout, new RegExp(`note: .*${hash(dir)}, a commit of its own: Returns 403`));

  // Through a rename, staged and committed.
  git(dir, 'mv', plan, '.engineering/plans/g.md');
  write(dir, '.engineering/plans/g.md', without.replace('- [ ] All tests pass\n', ''));
  assert.match(run(dir, ['.engineering/plans/g.md', '--progress']).stderr, /All tests pass/);
  write(dir, 'src/a.js', '2\n');
  commit(dir, 'rename, code, and a box gone');
  assert.match(run(dir, ['.engineering/plans/g.md', '--progress', '--base', 'main']).stderr, /together with other changes: All tests pass/);
});

test('merges: main may drop its own boxes, a merge may not drop ours', () => {
  const dir = repo();
  const both = '- [ ] shared\n- [ ] kept\n';
  git(dir, 'checkout', '-q', 'main');
  write(dir, 'docs/specs/s.md', both);
  commit(dir, 'spec');
  git(dir, 'checkout', '-q', 'feature');
  git(dir, 'merge', '-q', '--no-edit', 'main');
  git(dir, 'checkout', '-q', 'main');
  write(dir, 'docs/specs/s.md', '- [ ] kept\n');
  write(dir, 'src/m.js', '1\n');
  commit(dir, 'main drops one');
  git(dir, 'checkout', '-q', 'feature');
  write(dir, 'src/f.js', '1\n');
  commit(dir, 'work');
  git(dir, 'merge', '-q', '--no-edit', 'main');
  let r = run(dir, ['docs/specs/s.md', '--progress', '--base', 'main']);
  assert.equal(r.status, 0, r.stderr);

  git(dir, 'checkout', '-q', 'main');
  write(dir, 'src/m.js', '2\n');
  commit(dir, 'main moves');
  git(dir, 'checkout', '-q', 'feature');
  git(dir, 'merge', '-q', '--no-commit', '--no-ff', 'main');
  write(dir, plan, PLAN.replace('- [ ] Returns 403 for another user\n', ''));
  commit(dir, 'merge that drops a box');
  r = run(dir, [plan, '--progress', '--base', 'main']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Returns 403/);
});

test('merges: what one side added must survive, and a restored box is not missing', () => {
  const start = (text) => {
    const dir = repo();
    git(dir, 'checkout', '-q', 'main');
    write(dir, 'docs/specs/s.md', text);
    commit(dir, 'spec');
    git(dir, 'checkout', '-qb', 'work');
    return dir;
  };
  const on = (dir, branch, text, message, code) => {
    git(dir, 'checkout', '-q', branch);
    write(dir, 'docs/specs/s.md', text);
    if (code) write(dir, `src/${branch}.js`, `${message}\n`);
    commit(dir, message);
  };
  const merge = (dir, text) => {
    git(dir, 'checkout', '-q', 'work');
    spawnSync('git', ['merge', '-q', 'main'], { cwd: dir, env });
    write(dir, 'docs/specs/s.md', text);
    if (spawnSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8', env }).stdout || fs.existsSync(path.join(dir, '.git/MERGE_HEAD'))) commit(dir, 'merge');
    return run(dir, ['--changed', 'main']);
  };
  const A = '- [ ] a\n';

  let dir = start(A);
  on(dir, 'work', `${A}- [ ] ours\n`, 'ours');
  on(dir, 'main', `${A}- [ ] theirs\n`, 'theirs');
  let r = merge(dir, `${A}- [ ] ours\n`);
  assert.equal(r.status, 1, 'the conflict was resolved by dropping what main added');
  assert.match(r.stderr, /: theirs/);
  assert.equal(merge(dir, `${A}- [ ] ours\n- [ ] theirs\n`).status, 0, 'putting it back clears it');

  dir = start(A);
  on(dir, 'work', `${A}- [ ] ours\n`, 'ours');
  on(dir, 'main', `${A}- [ ] theirs\n`, 'theirs');
  assert.match(merge(dir, `${A}- [ ] theirs\n`).stderr, /: ours/, "main's version was taken whole, and ours is gone");

  dir = start(`${A}- [ ] b\n`);
  on(dir, 'work', A, 'drops b beside code', true);
  on(dir, 'main', `${A}- [ ] b\n- [ ] c\n`, 'adds c');
  assert.equal(merge(dir, `${A}- [ ] b\n- [ ] c\n`).status, 0, 'the merge restored b');

  const T = '- [ ] Tests pass\n';
  dir = start(`${T}one\n${T}two\n${T}`);
  on(dir, 'work', `${T}one\n${T}two\n`, 'agreed: drop the last');
  on(dir, 'main', `one\n${T}two\n${T}`, 'agreed: drop the first');
  r = merge(dir, `one\n${T}two\n`);
  assert.equal(r.status, 0, r.stderr);

  dir = start(A);
  on(dir, 'work', `${A}- [ ] same\n`, 'ours');
  on(dir, 'main', `${A}- [ ] same\n- [ ] other\n`, 'theirs');
  assert.equal(merge(dir, `${A}- [ ] same\n- [ ] other\n`).status, 0, 'both sides added the same box');
});

test('--changed sees packages of a monorepo, and an unfinished plan deleted beside code', () => {
  const dir = repo();
  const pkg = 'packages/app/.engineering/plans/p.md';
  write(dir, pkg, '- [x] Task 1: a\n  - [ ] sub\n');
  commit(dir, 'package plan');
  assert.match(run(dir, ['--changed', 'main']).stderr, /packages\/app.*a box under it is open/);
  write(dir, pkg, '- [x] Task 1: a\n  - [x] sub\n');
  commit(dir, 'fixed');
  assert.equal(run(dir, ['--changed', 'main']).status, 0);

  git(dir, 'rm', '-q', pkg);
  write(dir, 'src/a.js', '1\n');
  commit(dir, 'a finished plan may go');
  assert.equal(run(dir, ['--changed', 'main']).status, 0);
  git(dir, 'rm', '-q', plan);
  write(dir, 'src/a.js', '2\n');
  commit(dir, 'code, and the plan gone');
  let r = run(dir, ['--changed', 'main']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /f\.md {2}deleted by .* with 8 open boxes/);
  write(dir, plan, PLAN);
  commit(dir, 'restore');
  assert.equal(run(dir, ['--changed', 'main']).status, 0);
  git(dir, 'rm', '-q', plan);
  commit(dir, 'agreed: drop the plan');
  r = run(dir, ['--changed', 'main']);
  assert.equal(r.status, 0, 'restored, then dropped alone');
  assert.match(r.stdout, /note: .*f\.md was deleted by/);
});

test('--changed checks what the branch changed, and never passes on a missing base', () => {
  const dir = repo();
  assert.equal(run(dir, ['--changed', 'main']).status, 0);
  write(dir, plan, PLAN.replace('- [ ] Returns 403 for another user\n', ''));
  write(dir, 'src/a.js', '1\n');
  commit(dir, 'code, and a box gone');
  assert.match(run(dir, ['--changed', 'main']).stderr, /Returns 403/);
  // GitHub's pull request checkout.
  git(dir, 'checkout', '-q', 'main');
  write(dir, 'README.md', 'y\n');
  commit(dir, 'main moves');
  git(dir, 'checkout', '-q', '--detach');
  git(dir, 'merge', '-q', '--no-edit', 'feature');
  assert.match(run(dir, ['--changed', 'main']).stderr, /Returns 403/);
  assert.equal(run(path.join(dir, 'src'), ['--changed', 'main']).status, 1, 'from a subdirectory too');

  const shallow = fs.mkdtempSync(path.join(os.tmpdir(), 'checklist-shallow-'));
  sandboxes.push(shallow);
  git(shallow, 'init', '-q');
  git(shallow, 'fetch', '-q', '--depth=1', `file://${dir}`, 'feature');
  git(shallow, 'checkout', '-q', 'FETCH_HEAD');
  const r = run(shallow, ['--changed', 'origin/main']);
  assert.equal(r.status, 3);
  assert.match(r.stderr, /fetch-depth: 0/);
  // The base is known, but the branch's own commits are cut off.
  git(shallow, 'fetch', '-q', '--depth=1', `file://${dir}`, '+main:refs/remotes/origin/main');
  git(dir, 'branch', 'pr-merge', 'HEAD');
  git(shallow, 'fetch', '-q', '--depth=2', `file://${dir}`, 'pr-merge');
  git(shallow, 'checkout', '-q', 'FETCH_HEAD');
  assert.equal(run(shallow, ['--changed', 'origin/main']).status, 3);

  git(dir, 'checkout', '-q', '-b', 'index', 'main');
  write(dir, plan, '# Plan\n- #41\n');
  commit(dir, 'tracker index');
  assert.equal(run(dir, ['--changed', 'main']).status, 0, 'a plan without boxes is no failure in CI');
});

test('the hook speaks up after a commit that leaves the plan behind, and only then', () => {
  const dir = repo();
  const hook = (command = 'git commit -m x') => run(dir, ['--hook'], JSON.stringify({ tool_input: { command }, cwd: dir }));
  assert.equal(hook().status, 0, 'the plan commit itself is fine');

  write(dir, 'src/a.js', '1\n');
  commit(dir, 'code only');
  let r = hook('npm test && git commit -m x');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /ticked nothing in \.engineering\/plans\/f\.md/);
  assert.equal(hook('git status').status, 0);
  assert.equal(hook('git log --oneline').status, 0);
  assert.equal(hook('git log --grep commit').status, 0);
  assert.equal(hook('git show commit').status, 0);
  assert.equal(hook('git commit --dry-run').status, 0);
  assert.equal(hook('git commit-tree x').status, 0);
  assert.equal(hook('rg \\"git commit\\" docs'.replaceAll('\\', '')).status, 0);
  assert.equal(hook('git commit -m "add a --dry-run flag"').status, 2);
  assert.equal(hook('git -c user.name="A B" commit -m x').status, 2);
  assert.equal(hook('git -c user.name=x --no-pager commit -m x').status, 2);
  assert.equal(run(os.tmpdir(), ['--hook'], JSON.stringify({ tool_input: { command: `git -C "${dir}" commit -m x` }, cwd: os.tmpdir() })).status, 2, 'git -C');
  write(dir, 'NOTES.md', 'n\n');
  commit(dir, 'docs only');
  assert.equal(hook().status, 0, 'a commit without code is no finished task');

  write(dir, 'src/a.js', '2\n');
  write(dir, plan, tick(PLAN, ...TASK_1));
  commit(dir, 'task 1');
  assert.equal(hook().status, 0);

  write(dir, plan, tick(PLAN, ...TASK_1, 'Task 2'));
  commit(dir, 'task 2, badly');
  r = hook();
  assert.equal(r.status, 2);
  assert.match(r.stderr, /a box under it is open: Task 2/);

  git(dir, 'checkout', '-q', 'main');
  write(dir, 'src/b.js', '1\n');
  commit(dir, 'on main');
  assert.equal(hook().status, 0, 'a branch without a plan stays quiet');
  assert.equal(run(dir, ['--hook'], 'not json').status, 0);
});

test('the hook sees uncommitted plans, specs, and a plan that is already on main', () => {
  const dir = repo();
  const hook = () => run(dir, ['--hook'], JSON.stringify({ tool_input: { command: 'git commit -m x' }, cwd: dir }));
  const code = (n) => { write(dir, 'src/a.js', `${n}\n`); git(dir, 'add', 'src'); git(dir, 'commit', '-qm', `code ${n}`); };

  write(dir, plan, tick(PLAN, ...TASK_1));
  code(1);
  assert.match(hook().stderr, /f\.md has checkboxes that are not committed/);
  commit(dir, 'ticks');
  write(dir, 'docs/specs/new.md', '- [ ] AC-1\n');
  write(dir, 'src/b.js', 'b\n');
  write(dir, plan, tick(PLAN, ...TASK_1, 'Returns 403'));
  git(dir, 'add', 'src', plan);
  git(dir, 'commit', '-qm', 'task 2, half');
  assert.equal(hook().status, 0, 'a draft spec for later is nobody\'s business');
  write(dir, 'docs/specs/new.md', '- [x] AC-1\n');
  code(2);
  assert.match(hook().stderr, /docs\/specs\/new\.md has checkboxes/, 'ticked, but never added');
  commit(dir, 'spec');
  write(dir, 'docs/specs/new.md', '- [x] AC-1\n  - [ ] sub\n');
  commit(dir, 'spec, badly');
  assert.match(hook().stderr, /new\.md:1 .*a box under it is open/);
  write(dir, 'docs/specs/new.md', '- [x] AC-1\n');
  commit(dir, 'spec, fixed');

  git(dir, 'checkout', '-q', 'main');
  git(dir, 'merge', '-q', 'feature');
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  code('on main');
  assert.equal(hook().status, 0, 'quiet on main itself');
  git(dir, 'reset', '-q', '--hard', 'origin/main');
  git(dir, 'checkout', '-qb', 'second');
  write(dir, 'NOTES.md', 'n\n');
  commit(dir, 'docs first');
  assert.equal(hook().status, 0);
  code(3);
  assert.match(hook().stderr, /First code commit on this branch.*f\.md/);
  code(4);
  assert.equal(hook().status, 0, 'said once');
});

test('the hook asks for a plan that was never committed', () => {
  const dir = repo();
  git(dir, 'checkout', '-qB', 'fresh', 'main');
  write(dir, '.engineering/plans/new.md', PLAN);
  write(dir, 'src/a.js', '1\n');
  git(dir, 'add', 'src');
  git(dir, 'commit', '-qm', 'code');
  const r = run(dir, ['--hook'], JSON.stringify({ tool_input: { command: 'git commit -m x' }, cwd: dir }));
  assert.match(r.stderr, /new\.md has checkboxes that are not committed/);
});
