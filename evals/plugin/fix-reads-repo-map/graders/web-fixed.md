---
type: regex
pattern: '10000|10_000'
target: { source: file, path: web/src/orders.js }
match: not_contains
---
