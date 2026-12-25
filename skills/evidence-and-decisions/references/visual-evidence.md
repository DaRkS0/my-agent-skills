# Visual & Structural Evidence for PRs and Issues

Some changes are faster to judge from a picture or a small table than from prose or a diff: a removed foreign key, a reordered auth flow, a new state, an API field that changed type. This reference says which visual or table fits which change, and how to keep each one honest and small. GitHub, GitLab, and Obsidian (the `.engineering/` vault) render fenced ` ```mermaid ` blocks as diagrams, in PR bodies and in tracked `.md` files alike.

## Ground Rules

1. **Label intent vs. evidence.** A diagram the agent draws from reading the diff explains **intent**; it proves nothing. Mark it `Intent (drawn from the diff)`. Only an item **generated from real state on clean `HEAD`** (a schema dump of the migrated database, a captured request/response, an import graph, a test run) counts as **evidence**: mark it `Evidence (on <short-sha>)` and name the command that produced it. Never put a hand-drawn diagram under `## Evidence` as proof.
2. **Show only what changed, plus one hop of context.** Draw the touched tables, services, or states and their direct neighbors, not the whole system. Past ~15 nodes, split by concern or drop the diagram for a table.
3. **Before → after.** Show both states, or one "after" diagram where every change is labelled in text (`(new)`, `(removed)`, `(changed)`). Color may reinforce a label but never replaces it: reviewers read in light and dark themes, and some cannot tell red from green.
4. **Match the diff exactly.** Every node, edge, field, and row in an "after" item must trace to code, a migration, or captured output at the PR `HEAD`. Recheck after the last commit; a stale diagram is worse than none.
5. **Stay proportional.** `focused` mode: add at most one item, and only when it is the clearest proof (usually the behaviour table for a bug fix). `full` mode: one item per changed dimension (data, flow, contract, structure), never a gallery.
6. **Fold the bulk.** Keep the one-line takeaway visible and put any item longer than ~20 lines inside `<details><summary>…</summary>`.
7. **Check it renders.** Preview the PR body (or the `.md` file) once. If the host does not render Mermaid, replace the diagram with the equivalent table rather than leaving raw source.
8. **No secrets or personal data.** Redact tokens, keys, emails, and real customer rows from example requests, responses, logs, and sample data.

## Which Item for Which Change

| The change… | Add |
|---|---|
| Adds, drops, or renames tables, columns, indexes, or relations | [1. Data model diagram](#1-data-model-diagram) + [6. Migration safety card](#6-migration-safety-card) |
| Reorders, adds, or removes steps between callers and services (auth, payment, webhook, cache) | [2. Sequence diagram](#2-sequence-diagram) |
| Changes branching logic, a status lifecycle, or feature-flag paths | [3. Flowchart or state diagram](#3-flowchart-or-state-diagram) |
| Adds a service or module, moves a boundary, or changes which module depends on which | [4. Architecture / module map](#4-architecture--module-map) |
| Ships across several deploys (expand → migrate → contract, dual-write, flag ramp) | [5. Rollout timeline](#5-rollout-timeline) |
| Changes a request, response, event, CLI, or other public contract | [7. API contract change](#7-api-contract-change) |
| Fixes a bug or changes behaviour for specific inputs | [8. Before/after behaviour table](#8-beforeafter-behaviour-table) |
| Touches more than ~10 files, or mixes mechanical and real changes | [9. Review guide](#9-review-guide) |
| Is not made yet: an issue has to show the problem | [10. Showing the problem in an issue](#10-showing-the-problem-in-an-issue) |

Place each item in the PR body section it serves: structure and flow diagrams under **Intent** (or next to the decision brief they explain), generated items and the behaviour table under **Evidence**, the migration card and rollout timeline under **Merge Danger**, and the review guide at the top of the body.

---

## 1. Data Model Diagram

Show the touched tables before and after. Mermaid `erDiagram` cannot style a single relation, so pair the two diagrams with a change table that names every removed or altered object.

````markdown
**Intent (drawn from the diff):** orders no longer reference coupons directly; discounts move to `order_discounts`.

<details><summary>Data model: before → after</summary>

Before:
```mermaid
erDiagram
  USERS ||--o{ ORDERS : places
  ORDERS }o--|| COUPONS : uses
```

After:
```mermaid
erDiagram
  USERS ||--o{ ORDERS : places
  ORDERS ||--o{ ORDER_DISCOUNTS : "has (new)"
  COUPONS ||--o{ ORDER_DISCOUNTS : "applied via (new)"
```

| Object | Before | After | Data impact | Reversible |
|---|---|---|---|---|
| `orders.coupon_id` FK | `NOT NULL` → `coupons.id` | removed | 41,203 rows copied to `order_discounts` | yes, via down migration |
| `order_discounts` | — | new table | backfilled | yes |
</details>
````

To make it **evidence**, generate the "after" from the migrated database on clean `HEAD` (the project's schema dump or introspection command, e.g. `pg_dump --schema-only`, `prisma db pull`, `rails db:schema:dump`, or an ERD generator) and cite that command.

## 2. Sequence Diagram

Use for a change in who calls whom, in what order. Draw only the changed path, before and after.

````markdown
```mermaid
sequenceDiagram
  participant C as Client
  participant API
  participant Auth
  C->>API: POST /checkout
  API->>Auth: verify session (new: before reading the cart)
  Auth-->>API: ok
  API-->>C: 201 Created
```
````

Add `Note over` lines for retries, timeouts, and failure branches the change introduces.

## 3. Flowchart or State Diagram

Use `stateDiagram-v2` for a status lifecycle and `flowchart` for branching logic or flag paths. Label new and removed transitions in text.

````markdown
```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> paid
  paid --> shipped
  paid --> refunded: refund (new)
  shipped --> [*]
```
````

Every transition in the diagram must map to a code path, and each new transition to an `AC-*` with a test.

## 4. Architecture / Module Map

Use a `flowchart` with one `subgraph` per service or layer; arrows point in the dependency direction (caller → callee).

````markdown
```mermaid
flowchart LR
  subgraph web
    checkout[checkout page]
  end
  subgraph api
    orders[orders module]
    pricing["pricing module (new)"]
  end
  checkout --> orders
  orders --> pricing
```
````

To make it **evidence**, generate the module edges from the project's own dependency tool (e.g. `dependency-cruiser`, `madge`, `go mod graph`, `pydeps`) and cite the command. Flag any new edge that crosses a boundary named in `ARCHITECTURE.md`, `CONSTRAINTS.md`, or the invariant registry.

## 5. Rollout Timeline

Use when the change is safe only as several deploys. A numbered table is clearer than a Gantt chart; mark which step this PR is.

```markdown
| Step | Ships in | What happens | Reversible | Gate before next step |
|---|---|---|---|---|
| 1. Expand | **this PR** | add `order_discounts`, dual-write | yes | dual-write error rate 0 for 24 h |
| 2. Migrate | follow-up PR | backfill historical rows | yes | row counts match |
| 3. Contract | follow-up PR | drop `orders.coupon_id` | **no (one-way door)** | human sign-off |
```

A step that is not reversible is a one-way door: its PR uses `full` mode and routes the merge to a human.

## 6. Migration Safety Card

Pair with every schema or data migration. Each line is observed output or an honest `NOT RUN (<reason>)`.

```markdown
| Check | Result |
|---|---|
| Up migration on a copy of the schema | **PASS** (`<command>`, <time>) |
| Down migration restores the previous schema | **PASS** / `NOT RUN (<reason>)` |
| Locks or long-running statements | <e.g. `ADD COLUMN … NULL`: no table rewrite> |
| Rows touched | <count, from the backfill output> |
| Rollback plan | <revert PR + down migration, or why rollback is impossible> |
```

## 7. API Contract Change

Show the contract before → after and say whether existing callers break. Back it with one real request and response captured on clean `HEAD`, redacted.

````markdown
| Field / endpoint | Before | After | Breaking? |
|---|---|---|---|
| `GET /orders/:id` → `coupon` | object | removed; see `discounts[]` | **yes** for clients reading `coupon` |
| `GET /orders/:id` → `discounts[]` | — | new array | no |

<details><summary>Evidence (on <short-sha>): <code>curl -s localhost:3000/orders/42</code></summary>

```json
{ "id": 42, "discounts": [{ "code": "SPRING", "amount": 500 }] }
```
</details>
````

When the repo has an OpenAPI, GraphQL, or protobuf schema, attach the output of its diff tool instead of a hand-written table. A breaking change is a one-way door for its consumers; follow the `api-and-interface-design` and `deprecation-and-migration` skills.

## 8. Before/After Behaviour Table

The clearest proof for a bug fix: the inputs that matter, the old result, the new result, and the test that pins each row.

```markdown
| Input | Before | After | Pinned by |
|---|---|---|---|
| cart total `0` with a coupon | 500 error | 400 `EMPTY_CART` | `checkout.test.ts › empty cart` |
| expired coupon | discount applied | rejected, `COUPON_EXPIRED` | `coupon.test.ts › expired` |
| valid coupon | discount applied | discount applied (unchanged) | existing test |
```

Include at least one unchanged row, so reviewers can see what the fix deliberately left alone. The "Before" column comes from the reproduction (the failing regression test or captured output), not from memory.

## 9. Review Guide

For large or mixed PRs, tell the reviewer where to look first and what can be skimmed.

```markdown
**Read first:** `src/pricing/discounts.ts` (new logic), `db/migrations/0042_order_discounts.sql` (schema)
**Then:** `src/orders/checkout.ts` (call-site change, ~20 lines)
**Mechanical, skim:** 14 files renamed `coupon` → `discount`; `api/generated/*` is regenerated client code
**Not in this PR:** dropping `orders.coupon_id` (rollout step 3)
```

List the mechanical files by pattern, and say how they were produced (codemod, generator, rename) so reviewers can trust skimming them.

## 10. Showing the Problem in an Issue

Pick the one item that makes the problem obvious; add a second only when it shows something the first cannot.

| The problem is… | Show |
|---|---|
| Visible on a page or screen | A screenshot of the broken state, next to the expected state when it exists |
| Visible only while it moves (flicker, wrong order, lost focus) | A short recording, or 2–4 numbered screenshots |
| An error, failed command, or wrong response | The shortest real excerpt that shows it, with the command that produced it |
| Wrong results for some inputs | The [behaviour table](#8-beforeafter-behaviour-table) with "should get" and "get now" columns |
| Slow, large, or expensive | The measured number next to the target, with how it was measured |
| A flow or timing problem (race, missing step) | A small [sequence diagram](#2-sequence-diagram) of the failing order, plus the code lines or output that prove it |

- **Point at it.** Crop to the part that matters, mark the spot with a box or arrow, and add a one-line caption: `Look at: …`. Give the image alt text that says the same thing.
- **Real captures only.** A mockup or generated image may show a proposed option, labelled `Mockup (not built)`. It never stands in for the problem itself.
- **Text stays text.** Paste terminal output and logs as a code block, not a picture, so people can search and copy it.
- **Say what you checked.** Name the short commit SHA or the deployed version, plus browser and screen size for a visual problem. If you could not capture it, write `NOT CAPTURED (<reason>)` and list the steps to reproduce.
- **Publish images** as in the knowledge map's [Publishing evidence images](../references/shared/knowledge-map.md#publishing-evidence-images), under `issue-<number>/`. The number exists only after the issue does, so create the issue with the text first, then push the images and add them to the body. In a repository the user does not own, hand the image files over for the user to upload instead of pushing a branch.
- **Redact first.** Anyone who can read the issue can open the image. Check every capture for names, emails, tokens, and customer data.
