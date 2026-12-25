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
  GIT_CONFIG_GLOBAL: os.devNull,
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

test('--progress accepts open boxes', () => {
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
  assert.equal(run(dir, ['missing.md']).status, 2);
  assert.equal(run(dir, []).status, 2);
  assert.equal(run(dir, [plan, '--tsk', '1']).status, 2);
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
