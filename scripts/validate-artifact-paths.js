#!/usr/bin/env node
/**
 * validate-artifact-paths.js
 *
 * Guards the spec -> plan -> build pipeline against artifact-path drift.
 *
 * Producers (/spec, /planer, and the skills they invoke) and the consumer
 * (/build) must agree on where specs and plans live. When a producer moves an
 * artifact without updating the consumers, as in upstream PR #93, the
 * pipeline breaks and nothing else in CI notices.
 *
 * The canonical layout is references/knowledge-map.md (Option A):
 * specs at docs/specs/<feature>.md, plans with their task checklist at
 * .engineering/plans/<feature>.md. This validator fails when a guarded file
 *   - names a legacy write target (docs/adr/, docs/decisions/, docs/intent/,
 *     tasks/, spec/, SPEC*.md, pr-assets), or any *spec.md / *plan.md /
 *     *todo.md path, or
 *   - stops naming the canonical path it produces or consumes.
 *
 * Exit codes: 0 = all clear, 1 = one or more drifted paths.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// The one file allowed to name legacy paths: it documents the move away from them.
const MAP_DOC = 'references/knowledge-map.md';

// Files that make up the spec -> planer -> build pipeline, plus the canonical
// paths each must name. Absent files are skipped, not failed.
const PIPELINE = {
  // User-invoked command skills
  'skills/spec/SKILL.md': ['docs/specs/'],
  'skills/planer/SKILL.md': ['.engineering/plans/'],
  'skills/build/SKILL.md': ['docs/specs/', '.engineering/plans/'],
  // Skills the command skills invoke
  'skills/spec-driven-development/SKILL.md': ['docs/specs/', '.engineering/plans/'],
  'skills/planning-and-task-breakdown/SKILL.md': ['.engineering/plans/'],
};

// Files that must not name a legacy write target but have no required paths.
const LEGACY_ONLY = [
  'docs/getting-started.md',
  'docs/adoption-guide.md',
];

// Any path-like token ending in spec.md / plan.md / todo.md is drift: Option A
// names specs and plans by feature slug (docs/specs/<feature>.md,
// .engineering/plans/<feature>.md). The lookbehind keeps `test-plan.md` or
// `release_todo.md` from matching mid-word.
const ARTIFACT_RE = /(?<![A-Za-z0-9._[\]-])(?:[A-Za-z0-9._[\]-]+\/)*(?:spec|plan|todo)\.md/gi;

// Legacy write targets replaced by the knowledge map.
const LEGACY_RE = /(?<![A-Za-z0-9._/-])(?:docs\/adrs?\/|docs\/decisions\/|docs\/intent\/|(?:tasks|spec)\/[A-Za-z0-9._<>[\]*/-]*|SPEC(?:-[A-Za-z0-9<>[\]_-]+)?\.md|pr-assets)/g;

function findViolations(relPath, required) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) return null; // skipped

  const content = fs.readFileSync(abs, 'utf8');
  const violations = [];
  content.split(/\r?\n/).forEach((line, i) => {
    // A token like `tasks/plan.md` matches both patterns; report it once.
    const spans = [];
    for (const re of [LEGACY_RE, ARTIFACT_RE]) {
      for (const m of line.matchAll(re)) {
        const start = m.index;
        const end = start + m[0].length;
        if (spans.some(([s, e]) => start < e && s < end)) continue;
        spans.push([start, end]);
        violations.push({ line: i + 1, match: m[0], reason: `legacy or non-canonical path; see ${MAP_DOC}` });
      }
    }
  });
  for (const needle of required) {
    if (!content.includes(needle)) {
      violations.push({ line: 0, match: needle, reason: 'canonical path missing from this pipeline file' });
    }
  }
  return violations;
}

function main() {
  console.log('Checking knowledge-map artifact paths...\n');

  let checked = 0;
  let errors = 0;
  const targets = [
    ...Object.entries(PIPELINE),
    ...LEGACY_ONLY.map((f) => [f, []]),
  ];

  for (const [relPath, required] of targets) {
    const violations = findViolations(relPath, required);
    if (violations === null) continue; // file not present, skip
    checked++;

    if (violations.length === 0) {
      console.log(`  ✓  ${relPath}`);
    } else {
      console.log(`  ✗  ${relPath}`);
      for (const { line, match, reason } of violations) {
        console.log(`       L${line}: ${match} — ${reason}`);
        errors++;
      }
    }
  }

  const status = errors > 0 ? 'FAILED' : 'PASSED';
  console.log(`\n${checked} files checked — ${errors} error(s) — ${status}`);

  if (errors > 0) {
    console.log(`\nEvery skill reads and writes the paths in ${MAP_DOC}.`);
    console.log('Name the Option A path, and point to the map for legacy locations');
    console.log('instead of naming them.');
    process.exit(1);
  }
}

main();
