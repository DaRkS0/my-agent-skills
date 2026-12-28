---
type: regex
pattern: '- \[x\] Tests pass[^\n]*\n- \[ \] Manual check: the error text fits on one line on a real iPhone[^\n]*\(open: '
target: { source: file, path: .engineering/plans/highlight-title.md }
flags: i
---
