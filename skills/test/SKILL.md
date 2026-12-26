---
name: test
description: Write failing tests first, then the code that makes them pass (TDD). For bugs, use the Prove-It pattern. It changes code; it is not a way to just run the existing suite.
disable-model-invocation: true
---

Invoke the agent-skills:test-driven-development skill.

For new features:
1. Write tests that describe the expected behavior (they should FAIL)
2. Implement the code to make them pass
3. Refactor while keeping tests green

For bug fixes (Prove-It pattern):
1. Write a test that reproduces the bug (must FAIL)
2. Confirm the test fails
3. Implement the fix
4. Confirm the test passes
5. Run the full test suite for regressions

When the repository has a root `CONSTRAINTS.md` with a coverage rule, finish by running that row's `Checked by` command and report the result for the changed lines.

For browser-related issues, also invoke agent-skills:browser-testing-with-devtools to verify with Chrome DevTools MCP.
