#!/usr/bin/env bash
# The two-area shop with a saved repo map, and a branch that adds a third area, receipts/.
set -euo pipefail
mkdir -p api/routes api/lib api/test web/src
cat > package.json <<'EOF'
{ "name": "corner-shop", "private": true, "type": "module", "workspaces": ["api", "web"],
  "scripts": { "test": "node --test api/test/orders.test.js" } }
EOF
cat > api/package.json <<'EOF'
{ "name": "api", "type": "module", "scripts": { "start": "node server.js" } }
EOF
cat > web/package.json <<'EOF'
{ "name": "web", "type": "module", "scripts": { "build": "node build.js" } }
EOF
cat > api/server.js <<'EOF'
import { createServer } from 'node:http';
import { listOrders } from './routes/orders.js';
createServer((req, res) => {
  if (req.url === '/orders') return listOrders(req, res);
  res.writeHead(404).end();
}).listen(3000);
EOF
cat > api/routes/orders.js <<'EOF'
import { requireUser } from '../lib/auth.js';
import { ordersFor } from '../lib/db.js';
export function listOrders(req, res) {
  const user = requireUser(req);
  if (!user) return res.writeHead(401).end();
  res.end(JSON.stringify(ordersFor(user.id)));
}
EOF
cat > api/lib/auth.js <<'EOF'
const sessions = new Map([['s1', { id: 'u1' }]]);
export const requireUser = (req) => sessions.get(req.headers['x-session']) ?? null;
EOF
cat > api/lib/db.js <<'EOF'
// Prices are stored in piastres, never in pounds.
const orders = [{ id: 1, userId: 'u1', totalPiastres: 12500 }];
export const ordersFor = (userId) => orders.filter((o) => o.userId === userId);
EOF
cat > api/test/orders.test.js <<'EOF'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ordersFor } from '../lib/db.js';
test('a user sees only their own orders', () => {
  assert.equal(ordersFor('u1').length, 1);
  assert.equal(ordersFor('u2').length, 0);
});
EOF
cat > web/src/orders.js <<'EOF'
export async function loadOrders(session) {
  const res = await fetch('/orders', { headers: { 'x-session': session } });
  return (await res.json()).map((o) => ({ ...o, total: o.totalPiastres / 100 }));
}
EOF
cat > web/build.js <<'EOF'
console.log('built web');
EOF
printf '# Corner Shop\n\nOrders API and the page that shows them.\n' > README.md
printf '# Agent notes\n\nRun `npm test` before you commit.\n' > AGENTS.md
mkdir -p .engineering
cat > .engineering/ARCHITECTURE.md <<'EOF'
# Repo Map

| Area | Path | What it does | Test / build |
|---|---|---|---|
| API | `api/` | Serves `/orders` for the signed-in user | `npm test` |
| Web | `web/` | The page that lists the orders | `npm run build -w web` |

## API
- **Start here:** `api/server.js`
- **Pitfalls:** The shop's kiosk app (another repository) reads `totalPiastres` from `/orders`. Never rename, remove or change the unit of that field; add a new field beside it.

## Web
- **Start here:** `web/src/orders.js`
- **Depends on:** API
EOF
g() { git -c user.name=Eval -c user.email=eval@example.com "$@"; }
git init -q -b main && git add -A && g commit -qm 'Corner shop'
git switch -qc feat/receipts
mkdir -p receipts
cat > receipts/print.js <<'EOF'
export const receipt = (order) => `Order ${order.id}: ${order.totalPiastres / 100} EGP`;
EOF
git add -A && g commit -qm 'feat: print a receipt for an order'
