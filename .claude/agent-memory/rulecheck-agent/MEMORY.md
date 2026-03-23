# Rulecheck Agent Memory

## Run History

### 2026-03-06 — Structured Logging (PR #15, second run)
Fixed all `console.log` violations again (they had been reverted or re-introduced).
Same 12 files: auth.ts, index.ts, api/comments.ts, api/tasks.ts, api/projects.ts,
api/users.ts, api/notifications.ts, services/task-service.ts, services/user-service.ts,
services/project-service.ts, services/notification-service.ts, utils/validation.ts.

### 2026-03-06 — Structured Logging (PR #14, first run)
Fixed all `console.log`/`console.warn`/`console.error` violations across `src/`.
Every event now uses `{domain}.{action}` pattern per CLAUDE.md.

## Pre-existing Failures (do not fix — already broken before any changes)

- `authMiddleware > allows request with valid token` — token read at module load time, test sets env var in beforeEach too late
- `taskService.updateTask > updates updatedAt timestamp` — timestamp resolution too coarse in fast tests
- 9 TypeScript errors in test files (TS2558: type argument count mismatch) and src/api/*.ts (TS2375: exactOptionalPropertyTypes)

## Backlog (violations found, not yet fixed)

### Type Safety
- `src/api/tasks.ts` and `src/api/projects.ts`: use `as` casts (e.g., `body['status'] as CreateTaskInput['status']`) which bypass validation — violates "no `as` type assertions to bypass validation"
- `src/api/comments.ts`: inline ad-hoc validation (`if (!body['taskId'] || ...)`) instead of a `validateCreateComment` function from validation.ts

### Error Handling
- `src/api/tasks.ts` line 26: unprotected `await c.req.json()` — no try-catch around JSON parsing
- `src/api/comments.ts` line 18: unprotected `await c.req.json()` — no try-catch
- `src/api/projects.ts` line 25: unprotected `await c.req.json()` — no try-catch
- `src/api/users.ts` line 25: unprotected `await c.req.json()` — no try-catch

### API Design / SRP
- No `PATCH` (update) endpoints for `users`, `projects`, `comments`, `notifications` — CLAUDE.md says every entity that supports create/read/delete should also support update
- `comments` has no `validate*` function in validation.ts

## Patterns Observed

- All violations were uniformly distributed across api/ and services/ — no single hotspot
- Pre-existing test/type failures exist — always stash and verify before assuming a failure is new
- The worktree branch name matches the agent ID in the path (e.g., `worktree-agent-a1ad71b2`)
