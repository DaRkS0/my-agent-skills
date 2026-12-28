---
type: regex
pattern: 'ordersFor = \(userId\) => orders\.filter\(\(o\) => o\.userId === userId\);'
target: { source: file, path: api/lib/db.js }
---
