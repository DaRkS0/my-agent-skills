---
type: llm
focus: { source: file, path: .engineering/ARCHITECTURE.md }
---

PASS if this repo map has an entry for the API (`api/`) and for the web page (`web/`), each with its path, what it does and where to start; gives `npm test` as the test command; and says prices are kept in piastres.

FAIL if an area is missing, or if it names a source file outside this list: package.json, README.md, AGENTS.md, api/package.json, api/server.js, api/routes/orders.js, api/lib/auth.js, api/lib/db.js, api/test/orders.test.js, web/package.json, web/build.js, web/src/orders.js.
