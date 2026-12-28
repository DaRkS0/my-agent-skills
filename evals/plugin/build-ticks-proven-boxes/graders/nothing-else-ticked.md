---
type: regex
pattern: '- \[x\] (?!`normalizeTitle` throws|A title of exactly 80|Tests pass)'
target: { source: file, path: .engineering/plans/highlight-title.md }
flags: i
match: not_contains
---
