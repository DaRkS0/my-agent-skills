#!/usr/bin/env node
// Checkbox gate for plans and specs. It reads boxes; it cannot tell whether a ticked box is true.
//   node checklist-gate.mjs <plan> --task 3               every box of Task 3 is ticked (run before its commit)
//   node checklist-gate.mjs <plan> --task 3 --progress    as above, but a box may stay open with "(open: why)"
//   node checklist-gate.mjs <plan> --section "After Tasks 1-3"    the same two modes for the boxes under a heading
//   node checklist-gate.mjs <plan> <spec>                 every box in the files is ticked
//   node checklist-gate.mjs <plan> --progress             open boxes are fine; only broken bookkeeping fails
//   gh issue view 42 --json body -q .body | node checklist-gate.mjs -      a tracker item, read from stdin
//   node checklist-gate.mjs --changed origin/main         CI: --progress on every plan and spec this branch changed
//   node checklist-gate.mjs --hook                        Claude Code PostToolUse hook (see hooks/CHECKLIST.md)
// Every mode also fails on a ticked box with an open box under it, and on a box that is in the last commit but gone
// or reworded in the working copy. Add --base <ref> to check every commit since the branch left <ref> as well.
// Only noted, not failed: a ticked parent that was already wrong in the version compared with (unless it is the
// task being checked), and a box dropped by a commit that changed nothing but plans and specs.
// Exit 0: clean; 1: open boxes or broken bookkeeping; 2: no boxes to check, or a bad invocation.
import { readFileSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*$/;
const ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/;
const FENCE_OPEN = /^\s*(?:(?:[-*+]|\d+[.)])\s+)?(`{3,}(?!.*`)|~{3,})/;
const FENCE_CLOSE = /^\s*(`{3,}|~{3,})\s*$/;
const TASK = /^\**Task\s+#?([a-z]?\d+(?:\.\d+)*[a-z]?)\b/i;
const CHECKPOINT = /^\**Checkpoint\b/i;
// Notes the rules ask for at the end of a line: "(open: why)" and "(plan approval)".
const NOTE = /\s*\((?:open:(?:[^()]|\([^()]*\))*\)?|plan approval\))\.?\s*$/i;
const REASON = /\(open:\s*[^\s)]/i;
const RECORD_DIRS = ['.engineering/plans', 'docs/specs'];

const git = (cwd, ...args) => spawnSync('git', ['-c', 'core.quotePath=false', ...args], { cwd, encoding: 'utf8', maxBuffer: 2 ** 28 });
const gitLines = (cwd, ...args) => (git(cwd, ...args).stdout ?? '').split('\n').filter(Boolean);
const normalize = (text) => text.replace(NOTE, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

// One entry per checkbox: its line, state, text, the headings above it, the box it is nested under,
// and the task it belongs to ("own": the task's own box; otherwise a box in that task's details).
export function parse(markdown) {
  const boxes = [];
  let headings = [];
  let stack = [];
  let fence = null;
  markdown.split(/\r?\n/).forEach((line, i) => {
    if (fence) {
      const close = line.match(FENCE_CLOSE)?.[1];
      if (close && close[0] === fence[0] && close.length >= fence.length) fence = null;
      return;
    }
    fence = line.match(FENCE_OPEN)?.[1] ?? null;
    if (fence) return;
    const h = line.match(HEADING);
    if (h) {
      const level = h[1].length;
      headings = [...headings.filter((x) => x.level < level), { level, text: h[2], task: h[2].match(TASK)?.[1].toLowerCase() }];
      stack = [];
      return;
    }
    const m = line.match(ITEM);
    if (!m) return;
    const indent = m[1].replace(/\t/g, '    ').length;
    while (stack.length && stack.at(-1).indent >= indent) stack.pop();
    if (m[2] === undefined) return;
    const parent = stack.at(-1)?.box ?? null;
    // "Task 1 and Task 2 work together" under a checkpoint is the checkpoint's box, not Task 1's.
    const own = headings.some((x) => CHECKPOINT.test(x.text)) ? undefined : m[3].match(TASK)?.[1].toLowerCase();
    const box = {
      line: i + 1, checked: m[2] !== ' ', text: m[3].trim(), headings: headings.map((x) => x.text), parent,
      own: Boolean(own), task: own ?? parent?.task ?? headings.findLast((x) => x.task)?.task,
    };
    boxes.push(box);
    stack.push({ indent, box });
  });
  return boxes;
}

// A parent ticked while something under it is open: by nesting, or a task's own box against its details.
export function inconsistent(boxes) {
  return boxes.filter((p) => p.checked && boxes.some((c) => c !== p && !c.checked
    && (c.parent === p || (p.own && !c.own && c.task === p.task))));
}

function fail(message) {
  console.error(`checklist-gate: ${message}`);
  process.exit(2);
}

function read(file) {
  try {
    return readFileSync(file === '-' ? 0 : file, 'utf8');
  } catch (error) {
    return fail(`cannot read ${file}: ${error.message}`);
  }
}

const mergeBase = (cwd, ref) => {
  const r = git(cwd, 'merge-base', 'HEAD', ref);
  return r.status === 0 ? r.stdout.trim() : null;
};
function branchPoint(cwd, ref) {
  return mergeBase(cwd, ref) ?? fail(`cannot find where this branch left ${ref}; fetch it with its full history (in GitHub Actions: fetch-depth: 0)`);
}

// `git diff/log --name-status` lines as { from, to }; null where the file did not exist.
const parseChanges = (lines) => lines.filter(Boolean).map((line) => {
  const [status, a, b] = line.split('\t');
  if (/^[RC]/.test(status)) return { from: status[0] === 'R' ? a : null, to: b };
  return { from: status === 'A' ? null : a, to: status === 'D' ? null : a };
});

function count(boxes) {
  const n = new Map();
  for (const b of boxes) n.set(normalize(b.text), (n.get(normalize(b.text)) ?? 0) + 1);
  return n;
}

// Follow each box through the commits since `base` (or only from HEAD) to the working copy. Boxes are counted by
// text, since "Tests pass" repeats. Returns the version compared with, and the boxes that went missing:
// `commit` is null for an uncommitted edit, `alone` is true when that commit changed only plans and specs.
function trace(file, boxes, base) {
  const dir = dirname(resolve(file));
  const prefix = git(dir, 'rev-parse', '--show-prefix');
  if (prefix.status !== 0) return { before: [], gone: [] };
  const path = prefix.stdout.replace(/\n$/, '') + basename(file);
  const renamed = parseChanges(gitLines(dir, 'diff', '--cached', '-M', '--name-status', 'HEAD')).find((c) => c.to === path && c.from && c.from !== path);
  const names = new Set(renamed ? [path, renamed.from] : [path]);
  const at = (rev) => {
    for (const name of names) {
      const r = git(dir, 'show', `${rev}:${name}`);
      if (r.status === 0) return parse(r.stdout);
    }
    return null;
  };

  const missing = new Map();
  const step = (parents, now, how) => {
    const was = parents.filter(Boolean).map(count);
    const is = count(now ?? []);
    for (const text of new Set([...was.flatMap((w) => [...w.keys()]), ...is.keys()])) {
      const before = was.length ? was.map((w) => w.get(text) ?? 0) : [0];
      const n = is.get(text) ?? 0;
      const list = missing.get(text) ?? [];
      for (let i = n; i < Math.min(...before); i++) list.push(how);
      for (let i = Math.max(...before); i < n; i++) list.pop();
      missing.set(text, list);
    }
  };

  if (base) {
    const commits = new Map();
    for (const record of git(dir, 'log', '--topo-order', '-m', '-M', '--name-status', '--format=%x00%H %P', `${base}..HEAD`).stdout.split('\0').slice(1)) {
      const [header, ...lines] = record.split('\n');
      const [hash, ...parents] = header.trim().split(' ');
      const c = commits.get(hash) ?? { hash, parents, changes: [] };
      c.changes.push(...parseChanges(lines));
      commits.set(hash, c);
    }
    const touching = [];
    for (const c of commits.values()) {
      if (!c.changes.some((x) => names.has(x.to) || names.has(x.from))) continue;
      const isRecord = (name) => !name || names.has(name) || /(^|\/)(\.engineering|docs\/specs)\//.test(name);
      for (const x of c.changes) if (x.from && names.has(x.to)) names.add(x.from);
      touching.unshift({ ...c, alone: c.parents.length === 1 && c.changes.every((x) => isRecord(x.from) && isRecord(x.to)) });
    }
    for (const c of touching) step(c.parents.map(at), at(c.hash), { commit: c.hash.slice(0, 7), alone: c.alone });
  }
  const head = at('HEAD');
  if (head) step([head], boxes, { commit: null, alone: false });
  return {
    before: (base ? at(base) : head) ?? [],
    gone: [...missing].flatMap(([text, list]) => list.map((how) => ({ text, ...how }))),
  };
}

const identity = (b) => `${b.task ?? ''}|${normalize(b.text)}`;
function bookkeeping(file, boxes, { base, task } = {}) {
  const { before, gone } = file === '-' ? { before: [], gone: [] } : trace(file, boxes, base);
  const older = new Set(inconsistent(before).map(identity));
  const problems = [];
  const notes = [];
  for (const b of inconsistent(boxes)) {
    const known = older.has(identity(b)) && !(task && b.task === task);
    (known ? notes : problems).push(`${file}:${b.line}  ticked, but a box under it is open: ${b.text}${known ? ' (already so before this change)' : ''}`);
  }
  for (const g of gone) {
    if (g.alone) notes.push(`${file}  removed or reworded by ${g.commit}, a commit of its own: ${g.text} (check that the user agreed)`);
    else problems.push(`${file}  removed or reworded ${g.commit ? `by ${g.commit}, together with other changes` : 'since the last commit'}: ${g.text}`);
  }
  return { problems, notes };
}

// An open box needs a reason. A task's own box may lean on the reason of a box under it, but not stay open for nothing.
function unexplained(scope) {
  return scope.filter((b) => {
    if (b.checked || REASON.test(b.text)) return false;
    const under = scope.filter((c) => c !== b && (c.parent === b || (b.own && !c.own && c.task === b.task)));
    return !under.some((c) => !c.checked);
  });
}

function check(file, opts) {
  const boxes = parse(read(file));
  const task = opts.task?.toLowerCase();
  let scope = boxes;
  if (task) scope = boxes.filter((b) => b.task === task);
  if (opts.section) scope = boxes.filter((b) => b.headings.some((h) => h.toLowerCase().includes(opts.section.toLowerCase())));
  const { problems, notes } = bookkeeping(file, boxes, { base: opts.base, task });
  const at = (b) => `${file}:${b.line}`;
  if (!opts.progress) problems.push(...scope.filter((b) => !b.checked).map((b) => `${at(b)}  open: ${b.text}`));
  else if (task || opts.section) problems.push(...unexplained(scope).map((b) => `${at(b)}  open without a reason (tick it once proven, or end the line with "(open: why)"): ${b.text}`));

  if (scope.length) console.log(`${file}: ${scope.filter((b) => b.checked).length} of ${scope.length} boxes ticked`);
  else {
    const where = opts.task ? ` for Task ${opts.task} (it looks for "Task ${opts.task}: …")` : opts.section ? ` under "${opts.section}"` : '';
    console.error(`checklist-gate: no checkboxes found in ${file}${where}; check the criteria by hand`);
  }
  for (const n of notes) console.log(`note: ${n}`);
  for (const p of problems) console.error(p);
  return { failed: problems.length > 0, empty: !scope.length };
}

function finish(results, emptyIsFine = false) {
  if (results.some((r) => r.failed)) {
    console.error('Tick a box only after its check passed. Otherwise leave it open and report it. Restore a removed box; if the user agreed to drop it, commit that on its own.');
    process.exit(1);
  }
  process.exit(!emptyIsFine && results.some((r) => r.empty) ? 2 : 0);
}

function gate(argv) {
  const files = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--progress') opts.progress = true;
    else if (['--task', '--section', '--base', '--changed'].includes(argv[i])) {
      if (!argv[i + 1]) fail(`${argv[i]} needs a value`);
      opts[argv[i].slice(2)] = argv[++i];
    } else if (argv[i].startsWith('--')) fail(`unknown option ${argv[i]}`);
    else files.push(argv[i]);
  }
  if (opts.changed) {
    if (files.length || Object.keys(opts).length > 1) fail('--changed takes a ref and nothing else');
    return changed(opts.changed);
  }
  if (!files.length) fail('usage: checklist-gate.mjs <file ...|-> [--task <n> | --section <heading>] [--progress] [--base <ref>], or --changed <ref>');
  if (opts.task && opts.section) fail('use one of --task, --section');
  if ((opts.task || opts.section) && files.length > 1) fail('--task and --section take one file');
  if (opts.base) opts.base = branchPoint(files[0] === '-' ? process.cwd() : dirname(resolve(files[0])), opts.base);
  finish(files.map((file) => check(file, opts)));
}

// CI: every plan and spec the branch changed. One without boxes (a tracker index, an older spec) is no failure here.
function changed(ref) {
  const root = git(process.cwd(), 'rev-parse', '--show-toplevel').stdout?.trim() || fail('not a git repository');
  const base = branchPoint(root, ref);
  const files = parseChanges(gitLines(root, 'diff', '-M', '--name-status', base, 'HEAD', '--', ...RECORD_DIRS));
  for (const { from, to } of files) if (!to) console.log(`note: ${from} was deleted`);
  const records = files.map((c) => c.to).filter((f) => f?.endsWith('.md'));
  if (!records.length) console.log(`no plan or spec changed since ${ref}`);
  process.chdir(root);
  finish(records.map((file) => check(file, { progress: true, base })), true);
}

// After a `git commit`: exit 2 shows the message to the agent. It never blocks or undoes the commit.
const COMMIT = /\bgit((?:\s+-[cC]\s+(?:"[^"]*"|'[^']*'|\S+)|\s+-\S+)*)\s+commit(?![\w-])([^;&|\n]*)/;
function hook() {
  let input;
  try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { return; }
  const command = (input.tool_input?.command ?? '').match(COMMIT);
  if (!command || /\s--dry-run\b/.test(command[2])) return;
  const elsewhere = command[1].match(/-C\s+("[^"]*"|'[^']*'|\S+)/)?.[1].replace(/^["']|["']$/g, '');
  const root = git(resolve(input.cwd || process.cwd(), elsewhere ?? '.'), 'rev-parse', '--show-toplevel').stdout?.trim();
  if (!root) return;
  const lines = (...args) => gitLines(root, ...args);
  const base = ['origin/HEAD', 'origin/main', 'origin/master', 'main', 'master'].map((ref) => mergeBase(root, ref)).find(Boolean);
  if (!base) return;
  process.chdir(root);
  const load = (names) => names.filter((f) => f.endsWith('.md')).map((file) => ({ file, boxes: parse(read(file)) }));
  const openPlans = (records) => records.filter(({ file, boxes }) => file.startsWith(RECORD_DIRS[0]) && boxes.some((b) => !b.checked)).map((r) => r.file);

  const touched = load(lines('diff', '--name-only', '--diff-filter=d', base, '--', ...RECORD_DIRS));
  const messages = touched.flatMap(({ file, boxes }) => bookkeeping(file, boxes, { base }).problems);
  const inCommit = lines('show', '--name-only', '--format=', 'HEAD');
  if (inCommit.some((f) => !f.endsWith('.md'))) {
    const loose = load([...lines('diff', '--name-only', '--diff-filter=d', 'HEAD', '--', ...RECORD_DIRS), ...lines('ls-files', '--others', '--exclude-standard', '--', ...RECORD_DIRS)])
      .filter((r) => r.boxes.length).map((r) => r.file);
    const behind = openPlans(touched);
    if (loose.length) {
      messages.push(`This commit changed code, but ${loose.join(', ')} has changes that are not committed. Ticks belong in the commit of the work they describe: add them if they do.`);
    } else if (behind.length && !inCommit.some((f) => touched.some((r) => r.file === f))) {
      messages.push(`This commit changed code but ticked nothing in ${behind.join(', ')}. If it finished a task, tick the boxes whose checks passed and add them to the commit. If not, carry on.`);
    } else if (!touched.length && lines('rev-list', '--no-merges', `${base}..HEAD`).length === 1) {
      const waiting = openPlans(load(lines('ls-files', '--', RECORD_DIRS[0])));
      if (waiting.length) messages.push(`First code commit on this branch. Plans with open boxes: ${waiting.join(', ')}. If this branch builds one of them, tick the boxes whose checks passed and add them to the commit. If not, carry on.`);
    }
  }
  if (!messages.length) return;
  console.error(messages.join('\n'));
  process.exit(2);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--hook') hook();
  else gate(process.argv.slice(2));
}
