# Using agent-skills with Antigravity CLI (agy)

The `agent-skills` package can be installed as a native plugin in the Antigravity CLI (`agy`), giving the agent access to structured workflows and personas.

## Setup

### Option 1: Native Plugin Installation (Recommended)

Antigravity CLI has a first-class [plugin system](https://www.agy.dev/docs/plugins/) that registers both workflow skills and user-invoked slash-command skills directly from `skills/`, plus specialist personas from `agents/`. No post-install script is needed.

**Install from the remote repository:**

```bash
agy plugin install https://github.com/DaRkS0/my-agent-skills.git
```

**Install from a local clone:**

1. Clone the repository:
   ```bash
   git clone https://github.com/DaRkS0/my-agent-skills.git
   ```
2. Install the plugin using `agy`:
   ```bash
   agy plugin install /path/to/my-agent-skills
   ```

This will validate the plugin and install it into your global Antigravity configuration directory (`~/.gemini/config/plugins/agent-skills/`).

> **Note:** on current agy releases the plugin lands under `~/.gemini/config/plugins/`, not the legacy `~/.gemini/antigravity-cli/plugins/` path used by older versions. If you don't see the plugin at the legacy path, check `~/.gemini/config/plugins/agent-skills/` first.

### Option 2: Import from Gemini CLI

If you have already installed `agent-skills` under your legacy Gemini CLI installation, you can import it directly:
```bash
agy plugin import gemini
```

Once installed, verify the active plugin:
```bash
agy plugin list
```

---

## Lifecycle Slash Commands

All 18 lifecycle commands ship directly inside `skills/` as user-invoked skills (`disable-model-invocation: true`), so `agy plugin install` registers them natively alongside the workflow skills — no separate installer script and no TOML conversion issues:

| Command skill | Antigravity invocation | Purpose |
|---|---|---|
| `spec` | `/agent-skills:spec` | Write a structured spec at `docs/specs/<feature>.md` (or a delta spec) before coding |
| `planner` | `/agent-skills:planner` | Break a spec into `.engineering/plans/<feature>.md` (plan plus task checklist, with the skills each task needs) (named `planner` to avoid agy's built-in `/plan` and `/planning` collision) |
| `build` | `/agent-skills:build` | Implement tasks incrementally, loading the skills each task names (add `auto` to run the whole plan in one approved pass) |
| `test` | `/agent-skills:test` | Run the TDD red-green-refactor or Prove-It workflow |
| `review` | `/agent-skills:review` | Conduct a five-axis code review, plus the `CONSTRAINTS.md` checks when the file exists |
| `code-simplify` | `/agent-skills:code-simplify` | Simplify code without changing behavior |
| `ship-check` | `/agent-skills:ship-check` | The project's checks and a secret scan first, and NO-GO without reviewers when one fails → picks a review level (`None` / `Standard` / `Full` + signals; `all` forces all three, `quick` drops one level) and fans out in parallel + quality bar → go/no-go + evidence-backed PR body; deploys nothing |
| `constraints` | `/agent-skills:constraints` | Define and enforce `CONSTRAINTS.md` (`check`, `guard`, `ratchet`) |
| `a11y` | `/agent-skills:a11y` | Accessibility audit via `accessibility-auditor` |
| `webperf` | `/agent-skills:webperf` | Web performance audit via `web-performance-auditor` |
| `mutate` | `/agent-skills:mutate` | Mutation testing on the changed lines (add `files`, `full` or `setup`) |
| `model-check` | `/agent-skills:model-check` | Check a rule concurrent requests could break (add `setup` or `off` for the review rule) |
| `pr` | `/agent-skills:pr` | Open or update the branch's pull request: short body for a small change, the evidence package when it needs it (add `short` to skip it) |
| `issue` | `/agent-skills:issue` | Write an issue that shows the problem: short for a small one, full decision briefs when someone has to choose (add `short` to skip them) |
| `onboard` | `/agent-skills:onboard` | Read-only first session in an unfamiliar repo: stack and command baseline, repo map, auth map, proposed foundations |
| `fix` | `/agent-skills:fix` | Fix a bug end to end: reproduce, root cause, regression test, minimal fix, evidence-backed PR body (start with `short` for a brief one) |
| `feature` | `/agent-skills:feature` | Build a feature end to end: spec → plan → build → `/ship-check` → evidence-backed PR body |
| `retro` | `/agent-skills:retro` | Read-only look back at shipped work that proposes a rule, check or eval for each repeated mistake |

Because each command skill sets `disable-model-invocation: true`, only you can invoke it explicitly; automatic intent routing continues to target the 31 workflow skills underneath.

---

## Skills & Discovery

Antigravity automatically discovers skills inside the plugin's `skills/` directory. 
* Antigravity matches user tasks and intents to relevant skills on-demand.
* If a task matches a skill, the agent will load the skill and prompt you for permission before executing.

---

## Verification & Validation

To validate that your local plugin is correctly structured and contains all skills, run:
```bash
agy plugin validate /path/to/agent-skills
```

Then start a fresh session and type `/agent-skills:` (or `/build`, `/ship-check`, `/planner`) to inspect and invoke the plugin's skills and command skills directly.

---

## How It Works

### 1. On-Demand Skill Activation
Antigravity CLI automatically discovers the `SKILL.md` files located in the `skills/` directory of the installed plugin. Using the trigger descriptions in each skill's frontmatter, the agent will dynamically activate the appropriate workflow when it detects matching developer intent.

For example, when you ask the agent to:
- **Design a new system** &rarr; It will suggest/activate `spec-driven-development`.
- **Implement a feature** &rarr; It will activate `incremental-implementation` and `test-driven-development`.
- **Fix a bug** &rarr; It will activate `debugging-and-error-recovery`.

### 2. Specialized Agent Personas
The plugin registers reusable subagent definitions from the `agents/` directory:
- `code-reviewer.md`
- `security-auditor.md`
- `test-engineer.md`
- `web-performance-auditor.md`
- `accessibility-auditor.md`

You can invoke these personas directly within your session or when delegating tasks using subagents.

---

## Configuration & Customization

### Project-Specific Enforcements (`AGENTS.md`)
To enforce strict skill compliance (e.g. requiring a spec or plan before writing code), create a project-specific `AGENTS.md` in the root of your workspace. Describe your project's conventions, test commands, and required skill workflows there.

This repository's root `AGENTS.md` and `CLAUDE.md` configure agents contributing to Agent Skills itself. Do not copy or link them into your project or global agent configuration; the reusable assets are the skills in `skills/`. See [Repo-scoped files](../CONTRIBUTING.md#repo-scoped-files).

### Sandbox Mode
If you want to run skills or scripts with limited terminal permissions (for safety when running third-party validation tests), launch the CLI with:

```bash
agy --sandbox
```

---

## Usage Tips

1. **Keep plugins up-to-date:** You can update the CLI or check for newer plugin versions using:
   ```bash
   agy update
   ```
2. **Review before execution:** When agents execute complex refactoring tasks using these skills, use `Ctrl+r` to enter the **Artifact Review** screen to review, edit, or approve code before it is committed.
3. **Control permissions:** You can use the `--dangerously-skip-permissions` flag only in trusted local projects where you want to bypass manual tool approval prompts.
