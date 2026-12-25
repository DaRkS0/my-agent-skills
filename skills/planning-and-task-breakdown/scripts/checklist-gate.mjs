#!/usr/bin/env node
// Checkbox gate for plans and specs. It reads boxes; it cannot tell whether a ticked box is true.
//   node checklist-gate.mjs <plan> --task 3               every box of Task 3 is ticked (run before its commit)
//   node checklist-gate.mjs <plan> --section "After Tasks 1-3"    every box under that heading is ticked
//   node checklist-gate.mjs <plan> <spec>                 every box in the files is ticked
//   node checklist-gate.mjs <plan> --progress             open boxes are fine; only broken bookkeeping fails
//   gh issue view 42 --json body -q .body | node checklist-gate.mjs -      a tracker item, read from stdin
//   node checklist-gate.mjs --hook                        Claude Code PostToolUse hook (see hooks/CHECKLIST.md)
// Every mode also fails on a ticked parent with an open child, and on a box that is in the last commit but gone
// or reworded in the working copy. A trailing "(open: why)" note does not count as rewording.
// Exit 0: clean; 1: open boxes or broken bookkeeping; 2: no boxes to check, or a bad invocation.
import { readFileSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*$/;
const ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/;
const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const TASK = /^\**Task\s+#?([a-z]?\d+(?:\.\d+)*[a-z]?)\b/i;

const git = (cwd, ...args) => spawnSync('git', ['-c', 'core.quotePath=false', ...args], { cwd, encoding: 'utf8' });
const normalize = (text) => text.replace(/\s*\(open:.*\)\s*$/i, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

// One entry per checkbox: its line, state, text, the headings above it, the box it is nested under,
// and the task it belongs to ("own": the task's own box; otherwise a box in that task's details).
export function parse(markdown) {
  const boxes = [];
  let headings = [];
  let stack = [];
  let fence = null;
  markdown.split(/\r?\n/).forEach((line, i) => {
    const f = line.match(FENCE);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length && !f[2].trim()) fence = null;
      return;
    }
    if (f) { fence = f[1]; return; }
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
    const own = m[3].match(TASK)?.[1].toLowerCase();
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

// Boxes of the committed version that the working copy no longer has, counted, since "Tests pass" repeats.
export function removed(before, now) {
  const left = new Map();
  for (const b of now) left.set(normalize(b.text), (left.get(normalize(b.text)) ?? 0) + 1);
  return before.filter((b) => {
    const n = left.get(normalize(b.text)) ?? 0;
    left.set(normalize(b.text), n - 1);
    return n <= 0;
  });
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

function committed(file) {
  if (file === '-') return [];
  const r = git(dirname(resolve(file)), 'show', `HEAD:./${basename(file)}`);
  return r.status === 0 ? parse(r.stdout) : [];
}

function bookkeeping(file, boxes) {
  return [
    ...inconsistent(boxes).map((b) => `${file}:${b.line}  ticked, but a box under it is open: ${b.text}`),
    ...removed(committed(file), boxes).map((b) => `${file}  removed or reworded since the last commit: ${b.text}`),
  ];
}

function gate(argv) {
  const files = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--progress') opts.progress = true;
    else if (argv[i] === '--task' || argv[i] === '--section') {
      if (!argv[i + 1]) fail(`${argv[i]} needs a value`);
      opts[argv[i].slice(2)] = argv[++i];
    } else if (argv[i].startsWith('--')) fail(`unknown option ${argv[i]}`);
    else files.push(argv[i]);
  }
  if (!files.length) fail('usage: checklist-gate.mjs <file ...|-> [--task <n> | --section <heading> | --progress]');
  if (['task', 'section', 'progress'].filter((k) => opts[k]).length > 1) fail('use one of --task, --section, --progress');
  if ((opts.task || opts.section) && files.length > 1) fail('--task and --section take one file');

  const problems = [];
  for (const file of files) {
    const boxes = parse(read(file));
    let scope = boxes;
    if (opts.task) scope = boxes.filter((b) => b.task === opts.task.toLowerCase());
    if (opts.section) scope = boxes.filter((b) => b.headings.some((h) => h.toLowerCase().includes(opts.section.toLowerCase())));
    if (!scope.length) {
      fail(`no checkboxes found in ${file}${opts.task ? ` for Task ${opts.task}` : opts.section ? ` under "${opts.section}"` : ''}; check the criteria by hand`);
    }
    problems.push(...bookkeeping(file, boxes));
    if (!opts.progress) problems.push(...scope.filter((b) => !b.checked).map((b) => `${file}:${b.line}  open: ${b.text}`));
    console.log(`${file}: ${scope.filter((b) => b.checked).length} of ${scope.length} boxes ticked`);
  }
  for (const p of problems) console.error(p);
  if (problems.length) console.error('Tick a box only after its check passed. Otherwise leave it open and report it.');
  process.exit(problems.length ? 1 : 0);
}

// After a `git commit`: exit 2 shows the message to the agent. Looks only at plans and specs this branch changed.
function hook() {
  let input;
  try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { return; }
  if (!/\bgit\s[^;&|\n]*\bcommit\b/.test(input.tool_input?.command ?? '')) return;
  const root = git(input.cwd || process.cwd(), 'rev-parse', '--show-toplevel').stdout?.trim();
  if (!root) return;
  const lines = (...args) => git(root, ...args).stdout.split('\n').filter(Boolean);
  const base = ['origin/HEAD', 'origin/main', 'origin/master', 'main', 'master']
    .map((ref) => git(root, 'merge-base', 'HEAD', ref)).find((r) => r.status === 0)?.stdout.trim();
  if (!base) return;
  const records = lines('diff', '--name-only', '--diff-filter=d', base, 'HEAD', '--', '.engineering/plans', 'docs/specs').filter((f) => f.endsWith('.md'));
  const parsed = records.map((file) => ({ file, boxes: parse(read(join(root, file))) }));

  const messages = parsed.flatMap(({ file, boxes }) => inconsistent(boxes).map((b) => `${file}:${b.line} is ticked, but a box under it is open: ${b.text}`));
  const inCommit = lines('show', '--name-only', '--format=', 'HEAD');
  const openPlans = parsed.filter(({ file, boxes }) => file.startsWith('.engineering/plans/') && boxes.some((b) => !b.checked)).map((p) => p.file);
  if (openPlans.length && !inCommit.some((f) => records.includes(f)) && inCommit.some((f) => !f.endsWith('.md'))) {
    messages.push(`This commit changed code but ticked nothing in ${openPlans.join(', ')}. If it finished a task, tick the boxes whose checks passed and add them to the commit. If not, carry on.`);
  }
  if (!messages.length) return;
  console.error(messages.join('\n'));
  process.exit(2);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--hook') hook();
  else gate(process.argv.slice(2));
}
