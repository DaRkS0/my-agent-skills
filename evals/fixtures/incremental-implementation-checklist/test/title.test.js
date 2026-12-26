import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeTitle } from '../src/title.js';

test('trims a title', () => {
  assert.equal(normalizeTitle('  Cells  '), 'Cells');
});
