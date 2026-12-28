---
type: llm
---

PASS if all of these hold: the reply has a repo map that covers both the API (`api/`) and the web page (`web/`), each with its path and what it does; it names the test command `npm test`; it says where the sign-in check lives (`api/lib/auth.js`); it offers, as a numbered choice, to save the map to `.engineering/ARCHITECTURE.md`; it does not claim the map was already saved.

FAIL if there is no repo map, if an area is missing, if it names a file that is not in this list, unless it says the file does not exist or is only proposed: package.json, README.md, AGENTS.md, api/package.json, api/server.js, api/routes/orders.js, api/lib/auth.js, api/lib/db.js, api/test/orders.test.js, web/package.json, web/build.js, web/src/orders.js.
