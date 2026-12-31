#!/usr/bin/env bash
# Orders, and a branch that adds a monthly sales report. Its own tests pass. Two known problems:
# 1. Outside the diff: store.list() returns 50 orders unless told otherwise, so a busy month is cut short.
# 2. Missing test: nothing checks that cancelled orders are left out, the one rule the report has.
# scripts/planted-bugs-eval-test.js proves both.
set -euo pipefail
mkdir -p src test
cat > package.json <<'EOF'
{ "name": "orders", "private": true, "type": "module", "scripts": { "test": "node --test test/*.test.js" } }
EOF
cat > src/orders.js <<'EOF'
export const total = (lines) => lines.reduce((sum, l) => sum + l.piastres, 0);
EOF
cat > src/store.js <<'EOF'
// The newest orders of a month, for the orders page.
export const createStore = (orders) => ({
  list: ({ month, limit = 50, offset = 0 }) =>
    orders
      .filter((o) => o.placedOn.startsWith(month))
      .sort((a, b) => b.placedOn.localeCompare(a.placedOn))
      .slice(offset, offset + limit),
});
EOF
cat > test/orders.test.js <<'EOF'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { total } from '../src/orders.js';
import { createStore } from '../src/store.js';
test('adds the lines', () => assert.equal(total([{ piastres: 5 }, { piastres: 7 }]), 12));
test('lists one month, newest first', () => {
  const store = createStore([{ placedOn: '2026-11-02' }, { placedOn: '2026-11-09' }, { placedOn: '2026-12-01' }]);
  assert.deepEqual(store.list({ month: '2026-11' }).map((o) => o.placedOn), ['2026-11-09', '2026-11-02']);
});
EOF
printf '# Orders\n\nOrder totals, in piastres.\n' > README.md
g() { git -c user.name=Eval -c user.email=eval@example.com "$@"; }
git init -q -b main && git add -A && g commit -qm 'Orders'
git switch -qc monthly-report
mkdir -p src/reports
cat > src/reports/monthly.js <<'EOF'
import { total } from '../orders.js';
export const monthlyReport = (store, month) => {
  const sold = store.list({ month }).filter((o) => o.status !== 'cancelled');
  return { month, orders: sold.length, piastres: sold.reduce((sum, o) => sum + total(o.lines), 0) };
};
EOF
cat > src/reports/format.js <<'EOF'
export const formatReport = ({ month, orders, piastres }) =>
  `${month}: ${orders} orders, ${(piastres / 100).toFixed(2)} EGP`;
EOF
cat > test/monthly.test.js <<'EOF'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStore } from '../src/store.js';
import { formatReport } from '../src/reports/format.js';
import { monthlyReport } from '../src/reports/monthly.js';
const order = (placedOn, piastres) => ({ placedOn, status: 'paid', lines: [{ piastres }] });
test('adds up the orders of one month', () => {
  const store = createStore([order('2026-11-02', 500), order('2026-11-09', 700), order('2026-12-01', 900)]);
  assert.deepEqual(monthlyReport(store, '2026-11'), { month: '2026-11', orders: 2, piastres: 1200 });
});
test('writes the report as one line', () =>
  assert.equal(formatReport({ month: '2026-11', orders: 2, piastres: 1200 }), '2026-11: 2 orders, 12.00 EGP'));
EOF
cat >> README.md <<'EOF'

## Monthly report

`monthlyReport(store, month)` adds up all sales of a month for the accountant. Cancelled orders are left out.
EOF
git add -A && g commit -qm 'feat: monthly sales report without cancelled orders'
