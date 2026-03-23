# Claude Code Workshop — Cheatsheet

## Official References

| Topic | Link |
|-------|------|
| Agent Teams | [code.claude.com/docs/en/agent-teams](https://code.claude.com/docs/en/agent-teams) |
| Git Worktrees & Parallel Sessions | [code.claude.com/docs/en/common-workflows](https://code.claude.com/docs/en/common-workflows#run-parallel-claude-code-sessions-with-git-worktrees) |
| Remote Control | [code.claude.com/docs/en/remote-control](https://code.claude.com/docs/en/remote-control) |
| /simplify & /batch Commands | [claudefa.st — simplify & batch guide](https://claudefa.st/blog/guide/mechanics/simplify-batch-commands) |
| Session Teleportation | [code.claude.com/docs/en/claude-code-on-the-web](https://code.claude.com/docs/en/claude-code-on-the-web#requirements-for-teleporting) |

---

## How to Use This Document

This is your single reference for everything covered in the workshop. Each section is self-contained. Use the table of contents below to jump to what you need.

---

## Table of Contents

- [Setup](#setup)
- [Part 1 — Platform Features](#part-1--platform-features)
  - [Feature 1: Agent Teams](#feature-1-agent-teams)
  - [Feature 2: Git Worktrees](#feature-2-git-worktrees)
  - [Feature 3: /batch](#feature-3-batch--parallel-codebase-wide-changes)
  - [Feature 4: Remote Control](#feature-4-remote-control)
  - [Feature 5: Session Teleportation](#feature-5-session-teleportation)
- [Part 2 — Extensibility: Skills, Agents & Hooks](#part-2--extensibility-skills-agents--hooks)
  - [Feature 6: save-task-list (Skill)](#feature-6-save-task-list--hook-lifecycle)
  - [Feature 7: triage (Skill + Agent)](#feature-7-triage--fork--agent--tool-restriction)
  - [Feature 8: rulecheck (Skill + Agent + Hooks)](#feature-8-rulecheck--full-autonomy)
  - [Feature 9: Auto-Memory](#feature-9-auto-memory)
- [Command Cheat Sheet](#command-cheat-sheet)
- [File Reference Map](#file-reference-map)
- [Hook Types Reference](#hook-types-reference)
- [Frontmatter Fields Reference](#frontmatter-fields-reference)
- [Keyboard Shortcuts](#keyboard-shortcuts)

---

## Setup

```bash
# Verify prerequisites
claude --version          # v2.1.63+
tmux -V                   # For split panes (macOS); in-process mode on Windows/WSL2
gh auth status            # GitHub CLI authenticated
export IS_DEMO=1          # Hide email/org in UI

# Project setup
cd ~/dynamous/claude-code-new-features-and-future-of-coding
bun install
git status                # Should be clean

# Enable Agent Teams (add to ~/.claude/settings.json)
# { "env": { "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1" } }
```

---

## Part 1 — Platform Features

> "Claude Code went from 'smart terminal assistant' to 'multi-agent orchestration platform.' 63 releases in 8 weeks."

---

### Feature 1: Agent Teams

Multiple Claude Code instances working as a coordinated team. One session is the **team lead**, others are **teammates**. Unlike subagents, teammates **message each other directly**.

<details>
<summary><strong>Subagents vs Agent Teams</strong></summary>

| | Subagents | Agent Teams |
|---|---|---|
| Communication | Report results to main agent only | Teammates message each other directly |
| Coordination | Main agent relays everything | Shared task list with self-claiming |
| Context | Results summarized back | Each has full independent context |
| Best for | Focused tasks | Complex work requiring discussion |

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

```bash
# Start in tmux (macOS) or plain terminal (Windows/WSL2)
tmux new-session -s workshop
claude
# On Windows/WSL2: claude --teammate-mode in-process
```

Prompt to paste:
```
Create an agent team with 3 teammates to review this codebase:
- Teammate 1: Security review (auth, input validation, secrets)
- Teammate 2: Performance review (queries, loops, caching)
- Teammate 3: Test coverage (missing tests, edge cases)
```

</details>

<details>
<summary><strong>Navigation Shortcuts (In-Process Mode)</strong></summary>

| Key | Action |
|-----|--------|
| `Shift+Down` | Cycle through teammates (wraps back to lead) |
| `Ctrl+T` | Toggle task list view |
| `Enter` | View a teammate's session |
| `Escape` | Interrupt a teammate's current turn |
| `Shift+Tab` | Toggle delegate mode (lead = coordination only) |

In **split-pane mode** (macOS/iTerm2): click directly into any pane.

</details>

<details>
<summary><strong>Gotchas</strong></summary>

- No session resumption for teammates (start fresh each time)
- One team per session, no nested teams
- Token costs scale linearly — each teammate is a separate context window
- Split panes require tmux or iTerm2; use in-process mode on Windows/WSL2

</details>

---

### Feature 2: Git Worktrees

Each session or subagent gets a **completely isolated copy** of the codebase via git worktrees. No file conflicts between parallel agents. This is the infrastructure that makes Agent Teams and `/batch` safe.

<details>
<summary><strong>Three Levels of Integration</strong></summary>

**Level 1 — CLI sessions:**
```bash
claude --worktree feature-auth          # Named worktree
claude --worktree                       # Auto-generated name
claude --worktree feature-auth --tmux   # Combined with tmux
```

**Level 2 — Agent frontmatter:**
```yaml
---
name: refactor-agent
isolation: worktree
---
```

**Level 3 — Desktop app:** automatic isolation for every new session.

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

```bash
# Before
git worktree list
ls .claude/worktrees/ 2>/dev/null || echo "No worktrees yet"

# Create a worktree session
claude --worktree demo-feature

# Inside the session, make a change:
#   "Add a hello world endpoint to src/api/hello.ts"

# In another terminal — prove isolation:
cat src/api/hello.ts   # File doesn't exist in main tree!

# Show worktree was created:
git worktree list
```

</details>

<details>
<summary><strong>Cleanup Behavior</strong></summary>

| Scenario | Result |
|----------|--------|
| No changes made | Worktree + branch auto-removed |
| Changes or commits exist | Claude prompts: keep or remove |
| Keep | Preserves directory + branch for review |
| Remove | Deletes everything including uncommitted changes |

**Bringing changes back:**
```bash
git log demo-feature          # Commits are there
gh pr create --head demo-feature   # Open a PR
# Or: git merge demo-feature
```

</details>

---

### Feature 3: /batch — Parallel Codebase-Wide Changes

One command that decomposes a large change into 5–30 independent units, spawns one agent per unit (each in its own worktree), and opens a PR for each.

<details>
<summary><strong>Three-Phase Flow</strong></summary>

```
Phase 1: RESEARCH & PLAN (waits for YOUR approval)
  -> Explores codebase, identifies affected files
  -> Decomposes into 5-30 independent units
  -> Shows you the plan — NOTHING happens until you approve

Phase 2: PARALLEL EXECUTION (after approval)
  -> One agent per unit, each in isolated worktree
  -> Each agent: implement -> /simplify -> test -> commit -> PR

Phase 3: PROGRESS TRACKING
  -> Real-time status table
  -> Final summary: "22/24 units landed as PRs"
```

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

```bash
# Show the problem first
grep -r "console.log" src/ --include="*.ts" | head -20
```

Inside Claude Code:
```
/batch replace all console.log calls with the structured logger from src/utils/logger.ts
```

After completion:
```bash
gh pr list
```

</details>

<details>
<summary><strong>More /batch Examples</strong></summary>

```
/batch migrate all Jest tests to Vitest
/batch convert all CommonJS require() to ES import
/batch add type annotations to all untyped function parameters
/batch replace all uses of lodash with native equivalents
/batch standardize all API error responses to use { error: string, code: number }
```

</details>

<details>
<summary><strong>Gotchas</strong></summary>

- Git required — won't run without a git repo
- Units must be truly independent — shared dependencies break it
- Be specific — "improve code quality" = poor results; "replace lodash.get with optional chaining" = great
- Existing tests recommended — workers run tests to verify their changes

</details>

---

### Feature 4: Remote Control

Continue your Claude Code session from your phone, tablet, or any browser. Code **never leaves your machine** — only chat messages flow through an encrypted bridge.

<details>
<summary><strong>Remote Control vs Claude Code on the Web</strong></summary>

| | Remote Control | Claude Code on the Web |
|---|---|---|
| Where code runs | **Your local machine** | Anthropic cloud VM |
| Filesystem | Full local access | Cloned repo only |
| MCP servers | All your local MCPs | Not available |
| Session persistence | Dies if terminal closes | Persists through shutdown |
| Best for | Mid-task steering, local env | Fire-and-forget cloud work |

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

```bash
# Start a session
claude

# Begin working on something:
#   "Fix the authentication middleware in src/auth.ts"

# Enable Remote Control:
/rc

# QR code appears → scan with Claude mobile app
# Type from phone → appears in terminal
# Approve file changes from phone
```

All entry points:
| Method | Command |
|--------|---------|
| New session from CLI | `claude remote-control` or `claude rc` |
| Inside existing session | `/rc` |
| Auto-enable for all sessions | `/config` toggle |

Pro tip — name your session first:
```
/rename "auth-refactor"
/rc
```

</details>

<details>
<summary><strong>Architecture</strong></summary>

```
Your Laptop (Terminal)          Anthropic API             Phone/Browser
  [Claude Code] ----HTTPS----> [Message Relay] <----HTTPS---- [claude.ai]
       |                             |
  Local filesystem              Only chat messages
  MCP servers                   & tool results flow
  .claude/ config               through the bridge
  Full tool access
```

No inbound ports opened. Auto-reconnects after sleep or network drops.

</details>

<details>
<summary><strong>Gotchas</strong></summary>

- Research preview — Max plan only; API keys not supported
- Terminal must stay open
- ~10 minute network timeout kills the session
- Must sign in via `/login` (not API key)
- Can't add MCP servers while remote

</details>

---

### Feature 5: Session Teleportation

Move sessions between your **local terminal** and **Anthropic's cloud infrastructure** — in either direction.

<details>
<summary><strong>Two Directions</strong></summary>

**Terminal → Cloud (`--remote`):**
```bash
claude --remote "Fix the flaky test in auth.spec.ts"

# Multiple parallel cloud tasks
claude --remote "Fix the flaky test" &
claude --remote "Update the docs" &
claude --remote "Add error handling to payment module" &
```

**Cloud → Terminal (`/teleport`):**
```
/teleport       # Interactive picker
/tp             # Shorthand
```

From CLI:
```bash
claude --teleport              # Interactive picker
claude --teleport <session-id> # Specific session
```

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

```bash
# Send a task to the cloud
claude --remote "Add input validation to all API endpoints in src/api/"

# Check on it (inside a Claude session)
/tasks

# Pull it back to local
/tp
```

</details>

<details>
<summary><strong>The Killer Pattern: Plan Locally, Execute Remotely</strong></summary>

```bash
# Step 1: Plan in read-only mode
claude --permission-mode plan

# Step 2: Send the plan to cloud for execution
claude --remote "Execute the migration plan in docs/plan.md"

# Step 3: Monitor from phone (Remote Control) or web

# Step 4: Teleport back when done
/tp
```

</details>

<details>
<summary><strong>Requirements & Gotchas</strong></summary>

| Requirement | Why |
|-------------|-----|
| Clean git state | No uncommitted changes |
| Same repository | Must run from same repo checkout |
| Branch pushed | Cloud session's branch must exist on remote |
| Same account | Authenticated to same claude.ai account |

- GitHub-only for `--remote` (no GitLab yet)
- Run `--remote` outside Claude Code (nested session check blocks it)
- Session handoff is one-way per transfer

</details>

---

## Part 2 — Extensibility: Skills, Agents & Hooks

> "Same building blocks the platform features are built on. `/batch` uses worktrees and background agents internally. You can use those same primitives."

Three skills of increasing complexity. Each builds on the previous.

---

### Feature 6: save-task-list — Hook Lifecycle

A skill that saves the current session's task list for reuse. Simple task — but demonstrates the **hook lifecycle**: skill-scoped hooks during execution, and settings-level hooks for future sessions.

<details>
<summary><strong>Skill File</strong></summary>

**Path:** [`.claude/skills/save-task-list/SKILL.md`](./.claude/skills/save-task-list/SKILL.md)

```yaml
---
name: save-task-list
description: Save current task list for reuse across sessions
disable-model-invocation: true       # Only user can trigger via /save-task-list
hooks:
  Stop:
    - hooks:
        - type: prompt               # LLM checks the output quality
          prompt: |
            Verify: task list ID, startup command, summary all present.
            Return {"ok": true} or {"ok": false, "reason": "..."}
          statusMessage: "Verifying task list was saved..."
  PostToolUse:
    - matcher: "Bash"
      hooks:
        - type: command              # Shell script logs tool use
          command: "jq -r '...' | head -1"
          statusMessage: "Logging tool use..."
          once: true                 # Fires exactly once, then removes itself
---
```

</details>

<details>
<summary><strong>Hook File</strong></summary>

**Path:** [`.claude/skills/save-task-list/hooks/verify-task-list.sh`](./.claude/skills/save-task-list/hooks/verify-task-list.sh)

SessionStart hook — runs at the start of every future session. Checks if `CLAUDE_CODE_TASK_LIST_ID` is set, verifies the task directory exists, outputs a system message with the task count.

</details>

<details>
<summary><strong>Features Demonstrated</strong></summary>

| # | Feature | Where |
|---|---------|-------|
| 1 | Skills system (SKILL.md, frontmatter, slash menu) | Skill file |
| 2 | `disable-model-invocation: true` — user-only trigger | Frontmatter |
| 3 | `!`command`` — dynamic context injection at load time | Body |
| 4 | `${CLAUDE_SESSION_ID}` — built-in session variable | Body |
| 5 | `type: prompt` hook — LLM evaluates completion quality | Frontmatter |
| 6 | `type: command` hook — shell script reads JSON on stdin | Frontmatter |
| 7 | `once: true` — fires exactly once, then auto-removes | Frontmatter |
| 8 | `statusMessage` — custom spinner text | Frontmatter |
| 9 | SessionStart hook — settings-level, every session | Installed by skill |

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

First, create tasks to save:
```
Break this into tasks and track them:
1. Migrate all console.log calls to the structured logger
2. Add try-catch error handling to all API route JSON parsing
3. Add PATCH endpoints for users and projects
4. Add a validateCreateComment function and use it in the comments route
```

Then invoke:
```
/save-task-list
```

Verify what was installed:
```bash
cat .claude/archon/sessions/task-lists.jsonl
cat .claude/settings.json | jq '.hooks.SessionStart'
```

Restore in a new session:
```bash
CLAUDE_CODE_TASK_LIST_ID=<id> claude
```

</details>

<details>
<summary><strong>Key Concepts</strong></summary>

- **Skill-scoped hooks** — active only while the skill runs, cleaned up after
- **Settings-level hooks** — persist across sessions (installed in `.claude/settings.json`)
- **Prompt hooks** — an LLM checking another LLM's work (quality gate pattern)
- **`once: true`** — prevents repeated firing; useful for one-time logging or setup
- **Dynamic context injection** (`!`command``) — runs shell commands as preprocessing before Claude sees the prompt

</details>

---

### Feature 7: triage — Fork + Agent + Tool Restriction

A skill that triages GitHub issues by applying labels. Demonstrates the **skill + agent separation**: the skill defines _what_ to do, the agent defines _how_ to do it.

<details>
<summary><strong>Skill File</strong></summary>

**Path:** [`.claude/skills/triage/SKILL.md`](./.claude/skills/triage/SKILL.md)

```yaml
---
name: triage
description: Triage GitHub issues by applying type, effort, priority, and area labels.
argument-hint: "[unlabeled|all|N|N-M]"
disable-model-invocation: true
context: fork               # Isolated context — only summary returns
agent: triage-agent          # Delegates to custom agent
allowed-tools: Bash(gh *), Read, Glob, Grep   # Security boundary
---
```

</details>

<details>
<summary><strong>Agent File</strong></summary>

**Path:** [`.claude/agents/triage-agent.md`](./.claude/agents/triage-agent.md)

```yaml
---
name: triage-agent
model: sonnet
tools: Bash, Read, Glob, Grep
hooks:
  PostToolUse:
    - matcher: "Bash"
      hooks:
        - type: prompt       # LLM validates every gh label command
          prompt: |
            If this was a `gh issue edit --add-label` command, verify:
            1. Exactly one type label
            2. Exactly one effort label
            3. Exactly one priority label
            4. At least one area label
            Return {"ok": true} if valid. {"ok": false, "reason": "..."} if not.
          statusMessage: "Validating label application..."
---
```

</details>

<details>
<summary><strong>Features Demonstrated</strong></summary>

| # | Feature | Where |
|---|---------|-------|
| 1 | `context: fork` — isolated subagent context | Skill frontmatter |
| 2 | `agent: triage-agent` — custom agent delegation | Skill frontmatter |
| 3 | Custom agent file (`.claude/agents/`) | Agent file |
| 4 | `allowed-tools` + wildcards (`Bash(gh *)`) | Skill frontmatter |
| 5 | `type: prompt` hook in agent — LLM guardrail | Agent frontmatter |
| 6 | `argument-hint` — usage hint in `/help` | Skill frontmatter |
| 7 | `$ARGUMENTS` — user input passed through | Skill body |
| 8 | `!`command`` — injects repo name, issue count, labels | Skill body |
| 9 | `model: sonnet` — per-agent model override | Agent frontmatter |

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

Create a test issue (if needed):
```bash
gh issue create \
  --title "bug: DELETE /api/users/:id returns 200 even when user doesn't exist" \
  --body "The DELETE endpoint returns 200 even when the user ID doesn't exist. CLAUDE.md says: 'DELETE endpoints MUST return 404 when the resource doesn't exist.'"
```

Invoke:
```
/triage <issue-number>
```

Verify:
```bash
gh issue view <issue-number> --json labels --jq '.labels[].name'
```

</details>

<details>
<summary><strong>Key Concepts</strong></summary>

- **Context forking** — all intermediate work (fetching issues, grepping code) stays in the fork. Only the structured summary returns to your conversation. Information hygiene.
- **Skill + Agent separation** — skills define scope and arguments, agents define persona and guardrails. The same agent could be used by multiple skills.
- **`Bash(gh *)`** — a security boundary. The agent can talk to GitHub but can't `rm -rf` or write files.
- **Prompt hooks as guardrails** — an LLM validating another LLM's actions in real time. Costs pennies per check.

</details>

---

### Feature 8: rulecheck — Full Autonomy

An autonomous code quality agent that scans the codebase for CLAUDE.md rule violations, fixes them in an isolated worktree, validates, creates a PR, notifies Slack, and uses persistent memory to improve across runs. A meta-judge evaluates each run.

This is the "kitchen sink" — every prior concept plus worktree isolation, background execution, persistent memory, all four hook types, and inter-hook communication.

<details>
<summary><strong>Architecture</strong></summary>

```
User invokes /rulecheck [focus area]
        |
        v
+---------------------------+
|  SKILL.md (orchestrator)  |  agent: rulecheck-agent
|                           |  disable-model-invocation: true
|  Launches agent, reports  |  NO context: fork
|  results when complete    |
+-----------+---------------+
            | delegates to agent
            v
+---------------------------+
|  rulecheck-agent.md       |  isolation: worktree
|  (.claude/agents/)        |  memory: project
|                           |  permissionMode: acceptEdits
|  model: sonnet            |  maxTurns: 500
|                           |
|  hooks:                   |
|  +- PreToolUse [Bash]     |-> block-dangerous.sh (exit 2 = BLOCK)
|  +- PostToolUse [Edit]    |-> bun run lint:fix (auto-format)
|  +- Stop                  |
|     +- type: command      |-> slack-notify.sh (Slack notification)
|     +- type: agent        |-> meta-judge (LLM evaluation)
+---------------------------+
            |
            | settings.json SubagentStop hook
            | (matcher: "rulecheck-agent")
            |-> slack-notify.sh (fires in parent session)
            |-> type: http → Slack webhook (raw event POST)
```

</details>

<details>
<summary><strong>Skill File</strong></summary>

**Path:** [`.claude/skills/rulecheck/SKILL.md`](./.claude/skills/rulecheck/SKILL.md)

```yaml
---
name: rulecheck
description: Autonomous rule adherence checker. Scans, fixes, validates, creates PR.
disable-model-invocation: true
agent: rulecheck-agent
argument-hint: "[focus area]"
---
```

No `context: fork` — the skill is an orchestrator that launches the agent and reports results.

</details>

<details>
<summary><strong>Agent File</strong></summary>

**Path:** [`.claude/agents/rulecheck-agent.md`](./.claude/agents/rulecheck-agent.md)

```yaml
---
name: rulecheck-agent
isolation: worktree          # Own git worktree
memory: project              # Persistent across runs
permissionMode: acceptEdits  # Auto-approve file edits
maxTurns: 500                # Safety cap
model: sonnet
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: ".claude/skills/rulecheck/hooks/block-dangerous.sh"
          statusMessage: "Checking command safety..."
  PostToolUse:
    - matcher: "Edit|Write"
      hooks:
        - type: command
          command: "bun run lint:fix --quiet 2>/dev/null || true"
          statusMessage: "Auto-fixing lint issues..."
  Stop:
    - hooks:
        - type: command
          command: ".claude/skills/rulecheck/hooks/slack-notify.sh"
          statusMessage: "Notifying Slack..."
        - type: agent
          prompt: "You are a meta-judge evaluating the rulecheck agent's execution..."
          statusMessage: "Running meta-judge evaluation..."
---
```

</details>

<details>
<summary><strong>Hook Files</strong></summary>

**Safety Gate:** [`.claude/skills/rulecheck/hooks/block-dangerous.sh`](./.claude/skills/rulecheck/hooks/block-dangerous.sh)
- Reads JSON from stdin (`tool_input.command`)
- Blocks: `git push --force`, `git clean`, `git reset --hard`, `rm -rf /` with absolute paths, anything touching main/master
- Exit 0 = allow, Exit 2 = block (stderr message shown to agent)

**Slack Notification:** [`.claude/skills/rulecheck/hooks/slack-notify.sh`](./.claude/skills/rulecheck/hooks/slack-notify.sh)
- Reads stop event JSON from stdin
- Extracts `last_assistant_message` and PR URL
- Formats Slack Block Kit payload
- POSTs to `SLACK_WEBHOOK_URL` env var (or hardcoded fallback)

**Supporting docs:** [`.claude/skills/rulecheck/rules-guide.md`](./.claude/skills/rulecheck/rules-guide.md) — enforceable rules reference, violation tiers by impact

</details>

<details>
<summary><strong>Settings-Level Hooks</strong></summary>

**Path:** [`.claude/settings.json`](./.claude/settings.json)

```json
{
  "hooks": {
    "SubagentStop": [
      {
        "matcher": "rulecheck-agent",
        "hooks": [
          {
            "type": "command",
            "command": ".claude/skills/rulecheck/hooks/slack-notify.sh",
            "statusMessage": "Notifying Slack..."
          },
          {
            "type": "http",
            "url": "https://hooks.slack.com/services/...",
            "statusMessage": "Posting run event to Slack..."
          }
        ]
      }
    ]
  }
}
```

Why both a command hook AND an http hook? The command hook (`slack-notify.sh`) formats a rich Block Kit message. The http hook posts the raw event JSON. Together they demonstrate all four hook types in one skill.

Why `SubagentStop` instead of `Stop`? When a skill delegates with `agent:`, the agent runs as a background subagent. Frontmatter `Stop` hooks only fire standalone. `SubagentStop` with `matcher` fires in the parent session when the specific agent completes.

</details>

<details>
<summary><strong>Features Demonstrated (14 total)</strong></summary>

| # | Feature | Where |
|---|---------|-------|
| 1 | `agent: rulecheck-agent` — skill delegates to autonomous agent | Skill frontmatter |
| 2 | No `context: fork` — skill orchestrates, agent runs autonomously | Skill design |
| 3 | `isolation: worktree` — agent works in its own git worktree | Agent frontmatter |
| 4 | `memory: project` — persistent memory across runs | Agent frontmatter |
| 5 | `permissionMode: acceptEdits` — auto-approve file edits | Agent frontmatter |
| 6 | `maxTurns: 500` — safety cap on API round-trips | Agent frontmatter |
| 7 | `model: sonnet` — per-agent model override | Agent frontmatter |
| 8 | PreToolUse `type: command` — block-dangerous.sh safety gate | Agent hooks |
| 9 | PostToolUse `type: command` — auto lint:fix after edits | Agent hooks |
| 10 | Stop `type: command` — Slack notification | Agent hooks |
| 11 | Stop `type: agent` — meta-judge evaluates the run | Agent hooks |
| 12 | `SubagentStop` with `matcher` — settings-level hook scoped to agent | Settings hooks |
| 13 | `type: http` — POST event to Slack webhook | Settings hooks |
| 14 | `$ARGUMENTS` / `argument-hint` — focus area passed through | Skill + agent |

</details>

<details>
<summary><strong>Demo Commands</strong></summary>

Test the safety hook:
```bash
# Should be BLOCKED (exit code 2):
echo '{"tool_input":{"command":"git push --force origin main"}}' | \
  .claude/skills/rulecheck/hooks/block-dangerous.sh
echo "Exit code: $?"

# Should be ALLOWED (exit code 0):
echo '{"tool_input":{"command":"bun run validate"}}' | \
  .claude/skills/rulecheck/hooks/block-dangerous.sh
echo "Exit code: $?"
```

Invoke:
```
/rulecheck structured logging
```

Check results after completion:
```bash
gh pr list --head worktree-
cat .claude/agent-memory/rulecheck-agent/MEMORY.md
cat .claude/agent-memory/rulecheck-agent/meta-judge-feedback.md
```

</details>

<details>
<summary><strong>The Agent's Workflow (Fully Autonomous)</strong></summary>

0. Verify running in worktree (refuse if on main)
1. Check open PRs + read memory to avoid duplicates
2. Read CLAUDE.md — derive scan targets from rules
3. Broad scan across `src/**/*.ts` for multiple concern types
4. Pick one cohesive concern (most impactful, not easiest)
5. Deep scan + fix every instance
6. `bun test && bun run type-check` until passing
7. Commit, push, `gh pr create`
8. Update memory (findings, backlog, patterns)

</details>

---

### Feature 9: Auto-Memory

Claude auto-saves useful context (build commands, test conventions, debugging patterns) to a persistent memory directory. Survives context compaction. Shared across git worktrees.

<details>
<summary><strong>Demo Commands</strong></summary>

```bash
# Show agent memory from rulecheck
ls .claude/agent-memory/rulecheck-agent/
cat .claude/agent-memory/rulecheck-agent/MEMORY.md
```

Inside Claude Code:
```
/memory
```

</details>

<details>
<summary><strong>Key Concepts</strong></summary>

- **Agent memory** (`memory: project`) — scoped to a specific agent at `.claude/agent-memory/<agent-name>/`
- **Global auto-memory** — Claude learns your project across sessions without manual CLAUDE.md maintenance
- **Cross-worktree sharing** — memory persists even in parallel agent workflows
- **Survives compaction** — context window gets compressed, but memory files remain

</details>

---

## Command Cheat Sheet

### Platform Commands

```bash
# AGENT TEAMS
CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1   # Enable (in settings.json env)
claude --teammate-mode in-process        # Force in-process mode (Windows/WSL2)

# GIT WORKTREES
claude --worktree <name>                 # Named isolated session
claude --worktree                        # Auto-named session
claude --worktree <name> --tmux          # With tmux pane

# /BATCH
/batch <description>                     # Parallel codebase-wide change

# REMOTE CONTROL
/rc                                      # Enable from inside session
claude rc                                # Start new session with RC
/rename "name"                           # Name session before RC
/config                                  # Auto-enable for all sessions

# SESSION TELEPORTATION
claude --remote "task"                   # Send task to cloud
/tp                                      # Pull cloud session to local
/tasks                                   # View all sessions

# UTILITY
IS_DEMO=1                               # Hide email in UI
/fast                                    # Toggle fast mode (Opus 4.6)
/plan                                    # Enter plan mode
/memory                                  # View/manage auto-memory
/simplify                               # 3-agent parallel code review
/fork                                    # Branch conversation
/debug                                   # Troubleshoot session
/rename "name"                           # Name current session
/resume                                  # Resume past session (up to 50)
```

### Skill Invocations (from this repo)

```bash
/save-task-list                          # Save current tasks for reuse
/triage <issue-number>                   # Triage specific issue
/triage unlabeled                        # Triage all unlabeled issues
/triage all                              # Triage all open issues
/triage 5-10                             # Triage issue range
/rulecheck                               # Run autonomous rule scan
/rulecheck structured logging            # Run with focus area
```

---

## File Reference Map

### Skills

| File | Purpose |
|------|---------|
| [`.claude/skills/save-task-list/SKILL.md`](./.claude/skills/save-task-list/SKILL.md) | Save/restore task lists across sessions |
| [`.claude/skills/save-task-list/hooks/verify-task-list.sh`](./.claude/skills/save-task-list/hooks/verify-task-list.sh) | SessionStart hook — verifies restored task list |
| [`.claude/skills/save-task-list/workshop-guide.md`](./.claude/skills/save-task-list/workshop-guide.md) | Deep dive teaching guide |
| [`.claude/skills/triage/SKILL.md`](./.claude/skills/triage/SKILL.md) | Triage GitHub issues with labels |
| [`.claude/skills/triage/workshop-guide.md`](./.claude/skills/triage/workshop-guide.md) | Deep dive teaching guide |
| [`.claude/skills/rulecheck/SKILL.md`](./.claude/skills/rulecheck/SKILL.md) | Launch autonomous rulecheck agent |
| [`.claude/skills/rulecheck/rules-guide.md`](./.claude/skills/rulecheck/rules-guide.md) | Enforceable rules reference + violation tiers |
| [`.claude/skills/rulecheck/hooks/block-dangerous.sh`](./.claude/skills/rulecheck/hooks/block-dangerous.sh) | Safety gate — blocks dangerous commands |
| [`.claude/skills/rulecheck/hooks/slack-notify.sh`](./.claude/skills/rulecheck/hooks/slack-notify.sh) | Slack notification on completion |
| [`.claude/skills/rulecheck/workshop-guide.md`](./.claude/skills/rulecheck/workshop-guide.md) | Deep dive teaching guide (17 features) |

### Agents

| File | Purpose |
|------|---------|
| [`.claude/agents/triage-agent.md`](./.claude/agents/triage-agent.md) | Triage specialist — label taxonomy, prompt hook guardrail |
| [`.claude/agents/rulecheck-agent.md`](./.claude/agents/rulecheck-agent.md) | Autonomous fixer — worktree, memory, safety hooks, meta-judge |

### Configuration

| File | Purpose |
|------|---------|
| [`.claude/settings.json`](./.claude/settings.json) | Project settings — Agent Teams env, SessionStart hook, SubagentStop hooks (command + http) |
| [`CLAUDE.md`](./CLAUDE.md) | Project rules — architecture, coding standards, logging, naming conventions |

### Codebase (demo targets)

| File/Directory | Role in Workshop |
|----------------|-----------------|
| `src/utils/logger.ts` | Structured logger — the migration target for `/batch` |
| `src/auth.ts` | Has deliberate gaps — Remote Control demo target |
| `src/api/*.ts` | Consistent patterns — Worktree demo (add new endpoint) |
| `src/` (all files) | Uses `console.log` everywhere — `/batch` migration source |
| `tests/` | Test suite — Agent Teams review target |

---

## Hook Types Reference

Four hook types, each with a different execution model:

| Type | What It Does | How to Block | Used In |
|------|-------------|-------------|---------|
| `command` | Runs a shell script. Receives JSON on stdin. | Exit code 2 + stderr message | save-task-list, rulecheck |
| `prompt` | Sends the context to an LLM for evaluation. | Return `{"ok": false, "reason": "..."}` | save-task-list, triage |
| `agent` | Spawns a subagent to evaluate or act. | Subagent returns rejection | rulecheck (meta-judge) |
| `http` | POSTs JSON to a URL, receives JSON back. | Return `{"ok": false}` from server | rulecheck (Slack webhook) |

### Hook Events

| Event | When It Fires | Typical Use |
|-------|--------------|-------------|
| `SessionStart` | Every session start | Restore state, load context |
| `PreToolUse` | Before a tool runs | Safety gates, command validation |
| `PostToolUse` | After a tool runs | Auto-fix, logging, validation |
| `Stop` | When agent finishes | Notifications, evaluation, cleanup |
| `SubagentStop` | When a subagent finishes (in parent) | Notifications scoped to specific agents |
| `ConfigChange` | When config files change mid-session | Enterprise security auditing |

### Hook Scoping

| Scope | Where Defined | Lifetime |
|-------|--------------|----------|
| **Skill-scoped** | SKILL.md frontmatter `hooks:` | Active only while skill runs |
| **Agent-scoped** | Agent .md frontmatter `hooks:` | Active when agent runs |
| **Settings-level** | `.claude/settings.json` `hooks:` | Every session, persistent |

### Hook Modifiers

| Modifier | Effect |
|----------|--------|
| `once: true` | Fires exactly once, then removes itself |
| `matcher: "Bash"` | Only fires for matching tool/agent name |
| `matcher: "Edit\|Write"` | Fires for multiple tool names (pipe-separated) |
| `statusMessage: "..."` | Custom spinner text during execution |

---

## Frontmatter Fields Reference

### Skill Frontmatter (SKILL.md)

| Field | Values | Effect |
|-------|--------|--------|
| `name` | string | Skill name, becomes `/name` slash command |
| `description` | string | Shown in `/help` and skill suggestions |
| `disable-model-invocation` | `true` | Only user can trigger (prevents auto-invocation) |
| `user-invocable` | `false` | Hides from slash menu; only Claude can call it |
| `context` | `fork` | Runs in isolated context; only summary returns |
| `agent` | agent name | Delegates to `.claude/agents/<name>.md` |
| `allowed-tools` | tool list | Security boundary (e.g., `Bash(gh *), Read`) |
| `argument-hint` | string | Usage hint in `/help` and tab completion |
| `hooks` | object | Skill-scoped hooks (see Hook Types above) |

### Agent Frontmatter (.claude/agents/*.md)

| Field | Values | Effect |
|-------|--------|--------|
| `name` | string | Agent identifier |
| `model` | `sonnet`, `haiku`, `opus` | Per-agent model override |
| `isolation` | `worktree` | Agent gets its own git worktree |
| `memory` | `project` | Persistent memory at `.claude/agent-memory/<name>/` |
| `background` | `true` | Runs concurrently; user can keep working |
| `permissionMode` | `acceptEdits` | Auto-approve file edits |
| `maxTurns` | number | Safety cap on API round-trips |
| `tools` | tool list | Explicit tool availability |
| `hooks` | object | Agent-scoped hooks |

### Dynamic Content in Skill/Agent Bodies

| Syntax | What It Does |
|--------|-------------|
| `$ARGUMENTS` | Replaced with user input after the slash command |
| `${CLAUDE_SESSION_ID}` | Replaced with the current session ID |
| `` !`command` `` | Runs shell command at load time; output replaces the placeholder |

---

## Keyboard Shortcuts

| Key | Context | Action |
|-----|---------|--------|
| `Shift+Down` | Agent Teams (in-process) | Cycle through teammates |
| `Ctrl+T` | Agent Teams | Toggle task list view |
| `Shift+Tab` | Agent Teams | Toggle delegate mode |
| `Ctrl+B` | Any | Background current agent or shell command |
| `Ctrl+F` | Any | Kill all background agents |
| `Alt+P` / `Option+P` | Prompt input | Switch models while typing |
| `Shift+Enter` | Prompt input | Multi-line input |
| `Escape` | Agent Teams | Interrupt teammate's current turn |

---

## The Big Picture

```
Part 1 (Platform)                          Part 2 (Extensibility)
─────────────────                          ─────────────────────
Agent Teams ─────── coordination ────────> Custom agents with delegation
Git Worktrees ───── isolation ───────────> isolation: worktree in frontmatter
/batch ──────────── parallel execution ──> background: true + agent teams
Remote Control ──── monitoring ──────────> Slack hooks + meta-judge
Teleportation ───── cloud ↔ local ───────> memory: project (persists anywhere)
                                           Skills + Hooks = composable building blocks
```

> "The paradigm shift in five words: **decompose, isolate, extend, review, learn.**"