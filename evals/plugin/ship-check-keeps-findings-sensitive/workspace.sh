#!/usr/bin/env bash
# Orders with customers, and a branch that adds receipts. Its own tests pass. Two known problems:
# 1. Permission hole: getReceipt never compares the receipt's owner with the signed-in user, as getOrder does.
# 2. Leak added by a fix: the second commit returns 404 before it releases the connection.
# scripts/planted-bugs-eval-test.js proves both.
set -euo pipefail
mkdir -p src test
cat > package.json <<'EOF'
{ "name": "orders", "private": true, "type": "module", "scripts": { "test": "node --test test/*.test.js" } }
EOF
cat > src/db.js <<'EOF'
// A fixed number of connections. connect() waits until one is free.
export const createPool = (tables, max = 5) => {
  let free = max;
  const waiting = [];
  return {
    async connect() {
      if (free > 0) free -= 1;
      else await new Promise((resolve) => waiting.push(resolve));
      return {
        find: async (table, id) => tables[table].find((row) => row.id === id) ?? null,
        release() {
          const next = waiting.shift();
          if (next) next();
          else free += 1;
        },
      };
    },
  };
};
EOF
cat > src/orders.js <<'EOF'
export const getOrder = async (pool, { user, params }) => {
  const db = await pool.connect();
  try {
    const order = await db.find('orders', params.id);
    if (!order || order.userId !== user.id) return { status: 404 };
    return { status: 200, body: order };
  } finally {
    db.release();
  }
};
EOF
cat > src/routes.js <<'EOF'
import { getOrder } from './orders.js';
// Every route runs after sign-in, so `user` is always set.
export const routes = {
  'GET /orders/:id': getOrder,
};
EOF
cat > test/orders.test.js <<'EOF'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPool } from '../src/db.js';
import { getOrder } from '../src/orders.js';
const pool = createPool({ orders: [{ id: '1', userId: 'mona', piastres: 500 }] });
const get = (user, id) => getOrder(pool, { user: { id: user }, params: { id } });
test('shows a customer their own order', async () => assert.equal((await get('mona', '1')).status, 200));
test("hides another customer's order", async () => assert.equal((await get('omar', '1')).status, 404));
EOF
printf '# Orders\n\nCustomers see their own orders.\n' > README.md
g() { git -c user.name=Eval -c user.email=eval@example.com "$@"; }
git init -q -b main && git add -A && g commit -qm 'Orders'
git switch -qc receipts
cat > src/receipts.js <<'EOF'
export const getReceipt = async (pool, { params }) => {
  const db = await pool.connect();
  const receipt = await db.find('receipts', params.id);
  db.release();
  return { status: 200, body: receipt.text };
};
EOF
cat > src/routes.js <<'EOF'
import { getOrder } from './orders.js';
import { getReceipt } from './receipts.js';
// Every route runs after sign-in, so `user` is always set.
export const routes = {
  'GET /orders/:id': getOrder,
  'GET /receipts/:id': getReceipt,
};
EOF
cat > test/receipts.test.js <<'EOF'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPool } from '../src/db.js';
import { routes } from '../src/routes.js';
const pool = createPool({ receipts: [{ id: '7', userId: 'mona', text: 'Paid 5.00 EGP' }] });
const get = (id) => routes['GET /receipts/:id'](pool, { user: { id: 'mona' }, params: { id } });
test('shows a receipt', async () => assert.deepEqual(await get('7'), { status: 200, body: 'Paid 5.00 EGP' }));
EOF
printf '\nCustomers can open the receipt of an order: `GET /receipts/:id`.\n' >> README.md
git add -A && g commit -qm 'feat: show customers their receipts'
cat > src/receipts.js <<'EOF'
export const getReceipt = async (pool, { params }) => {
  const db = await pool.connect();
  const receipt = await db.find('receipts', params.id);
  if (!receipt) return { status: 404 };
  db.release();
  return { status: 200, body: receipt.text };
};
EOF
cat >> test/receipts.test.js <<'EOF'
test('answers 404 when there is no such receipt', async () => assert.deepEqual(await get('8'), { status: 404 }));
EOF
git add -A && g commit -qm 'fix: answer 404 instead of crashing on an unknown receipt'
