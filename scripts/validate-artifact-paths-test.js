#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { afterEach, test } = require('node:test');

const VALIDATOR = path.join(__dirname, 'validate-artifact-paths.js');
const sandboxes = [];

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-validate-artifact-paths-test-'));
  const scriptsDir = path.join(root, 'scripts');
  fs.mkdirSync(scriptsDir, { recursive: true });
  fs.copyFileSync(VALIDATOR, path.join(scriptsDir, 'validate-artifact-paths.js'));
  sandboxes.push(root);
  return root;
}

function writeFile(root, relativePath, content) {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function run(root) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'validate-artifact-paths.js')], {
    cwd: root,
    encoding: 'utf8',
  });
}

function writeCanonicalPipeline(root) {
  writeFile(root, 'skills/spec/SKILL.md', 'Save the spec as `docs/specs/<feature>.md`.\n');
  writeFile(root, 'skills/planer/SKILL.md', 'Save the plan and checklist to `.engineering/plans/<feature>.md`.\n');
  writeFile(root, 'skills/build/SKILL.md', 'Require a spec under `docs/specs/` and a plan at `.engineering/plans/<feature>.md`.\n');
  writeFile(root, 'skills/spec-driven-development/SKILL.md', 'Specs live in `docs/specs/`; plans in `.engineering/plans/`.\n');
  writeFile(root, 'skills/planning-and-task-breakdown/SKILL.md', 'Save to `.engineering/plans/<feature>.md`.\n');
}

afterEach(() => {
  for (const root of sandboxes.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('passes when producers and consumers use the knowledge-map paths', () => {
  const root = makeSandbox();
  writeCanonicalPipeline(root);

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /5 files checked — 0 error\(s\) — PASSED/);
});

test('fails when a producer drifts to an unapproved artifact path (the #93 regression)', () => {
  const root = makeSandbox();
  writeCanonicalPipeline(root);
  writeFile(root, 'skills/spec/SKILL.md', 'Save the spec to `docs/features/[feature-name]/spec.md`.\n');
  writeFile(root, 'skills/planer/SKILL.md', 'Save the plan to `docs/features/[feature-name]/plan.md`.\n');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /docs\/features\/\[feature-name\]\/spec\.md/);
  assert.match(result.stdout, /docs\/features\/\[feature-name\]\/plan\.md/);
  assert.match(result.stdout, /canonical path missing/);
  assert.match(result.stdout, /error\(s\) — FAILED/);
});

for (const legacy of ['SPEC.md', 'SPEC-ocr.md', 'docs/SPEC.md', 'spec/capability-map.md', 'tasks/plan.md', 'tasks/todo.md', 'docs/adr/', 'docs/decisions/', 'docs/intent/', 'docs/ideas/', 'PERF.md', 'pr-assets']) {
  test(`rejects the legacy write target ${legacy}`, () => {
    const root = makeSandbox();
    writeCanonicalPipeline(root);
    writeFile(root, 'skills/build/SKILL.md', `Require \`docs/specs/\` and \`.engineering/plans/\`. Also check \`${legacy}\`.\n`);

    const result = run(root);

    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.ok(result.stdout.includes(legacy), result.stdout);
    assert.match(result.stdout, /1 error\(s\) — FAILED/);
  });
}

test('reports the offending file and line number', () => {
  const root = makeSandbox();
  writeFile(root, 'skills/planer/SKILL.md', 'Intro line.\nSave the plan to `plan.md` in `.engineering/plans/`.\n');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /skills\/planer\/SKILL\.md/);
  assert.match(result.stdout, /L2:/);
});

test('ignores non-artifact markdown references (no false positives)', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'skills/planning-and-task-breakdown/SKILL.md',
    'See `SKILL.md`, `references/testing-patterns.md`, `docs/specs/`, `test-plan.md`, and `release_todo.md`. Save to `.engineering/plans/<feature>.md`.\n',
  );

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 files checked — 0 error\(s\) — PASSED/);
});

test('skips guarded files that do not exist', () => {
  const root = makeSandbox();
  writeFile(root, 'skills/spec/SKILL.md', 'Save the spec as `docs/specs/<feature>.md`.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 files checked — 0 error\(s\) — PASSED/);
});

test('fails when skills/build/SKILL.md stops reading the plan path', () => {
  const root = makeSandbox();
  writeCanonicalPipeline(root);
  writeFile(root, 'skills/build/SKILL.md', 'Require a spec under `docs/specs/`; read the plan from `planning/notes.md`.\n');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /skills\/build\/SKILL\.md/);
  assert.match(result.stdout, /\.engineering\/plans\/ — canonical path missing/);
});

for (const rel of ['agents/code-reviewer.md', 'hooks/session-start.sh', 'references/testing-patterns.md', 'docs/repo-map.md', 'skills/idea-refine/scripts/idea-refine.sh']) {
  test(`scans ${rel} repo-wide for legacy write targets`, () => {
    const root = makeSandbox();
    writeCanonicalPipeline(root);
    writeFile(root, rel, 'Save decisions to docs/adr/ and screenshots to pr-assets.\n');

    const result = run(root);

    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.ok(result.stdout.includes(rel), result.stdout);
    assert.match(result.stdout, /2 error\(s\) — FAILED/);
  });
}

for (const rel of ['references/knowledge-map.md', 'skills/spec/references/shared/knowledge-map.md', 'docs/learning/playbook/index.md', 'docs/specs/migration.md']) {
  test(`exempts ${rel}, which may name legacy paths`, () => {
    const root = makeSandbox();
    writeCanonicalPipeline(root);
    writeFile(root, rel, '| `docs/adr/*.md` | `.engineering/decisions/` |\n| `tasks/plan.md` | `.engineering/plans/<feature>.md` |\n');

    const result = run(root);

    assert.equal(result.status, 0, result.stdout + result.stderr);
  });
}

test('does not flag prose like spec/task or spec/planer/build', () => {
  const root = makeSandbox();
  writeCanonicalPipeline(root);
  writeFile(root, 'agents/code-reviewer.md', 'Does the code do what the spec/task says? Touching the spec/planer/build pipeline? A spec/PRD first.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /6 files checked — 0 error\(s\) — PASSED/);
});

test('flags a bare legacy directory such as tasks/ or spec/', () => {
  const root = makeSandbox();
  writeCanonicalPipeline(root);
  writeFile(root, 'docs/getting-started.md', 'Create `tasks/` and keep module specs in spec/.\n');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /2 error\(s\) — FAILED/);
});

test('spec-driven-development saves the capability map and module specs under docs/specs/<initiative>/', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'spec-driven-development', 'SKILL.md'), 'utf8');

  assert.match(skill, /docs\/specs\/<initiative>\/capability-map\.md/);
  assert.match(skill, /docs\/specs\/<initiative>\/identity\.md/);
});
