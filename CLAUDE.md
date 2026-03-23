# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A task management REST API built with [Hono](https://hono.dev/) and [Bun](https://bun.sh/). In-memory storage, Bearer token authentication, TypeScript throughout.

## Essential Commands

```bash
bun install                          # Install dependencies
API_TOKEN=my-secret bun run start    # Run server (port 3000, override with PORT=)
bun test                             # Run tests
bun run type-check                   # TypeScript strict type checking
```

**Always run before committing:**

```bash
bun test && bun run type-check
```

Both must pass. No exceptions.

## Architecture

### Directory Structure

```
src/
├── index.ts                 (entry point, Hono app, route mounting)
├── auth.ts                  (Bearer token auth middleware)
├── api/                     (route handlers — one file per domain)
│   ├── users.ts
│   ├── tasks.ts
│   ├── projects.ts
│   ├── comments.ts
│   └── notifications.ts
├── services/                (business logic + in-memory storage)
│   ├── user-service.ts
│   ├── task-service.ts
│   ├── project-service.ts
│   └── notification-service.ts
├── models/                  (TypeScript interfaces and types)
│   ├── user.ts
│   ├── task.ts
│   └── project.ts
└── utils/
    ├── logger.ts            (structured JSON logger)
    └── validation.ts        (input validation functions)

tests/                       (mirrors src/ structure)
├── auth.test.ts
├── api/
│   ├── users.test.ts
│   └── tasks.test.ts
└── services/
    └── task-service.test.ts
```

### Request Flow

```
Client → authMiddleware → Route Handler → validation.ts → Service → In-Memory Map → Response
```

All `/api/*` routes go through `authMiddleware` (Bearer token check). The `/health` endpoint is public.

## Core Principles

**KISS — Keep It Simple, Stupid**
- Prefer straightforward control flow over clever meta-programming
- Keep error paths obvious and localized
- No hidden dynamic behavior

**YAGNI — You Aren't Gonna Need It**
- Do not add config keys, interface methods, or feature flags without a concrete use case
- Do not introduce speculative abstractions without at least one current caller

**DRY + Rule of Three**
- Duplicate small, local logic when it preserves clarity
- Extract shared utilities only after the same pattern appears at least three times and has stabilized
- When extracting, preserve module boundaries and avoid hidden coupling

**Type Safety (CRITICAL)**
- Strict TypeScript enforced via `tsconfig.json`
- All functions, parameters, and return types MUST have explicit type annotations
- No implicit `any`. No `as` type assertions to bypass validation
- Validate at runtime first, then narrow the type — never cast without checking
- Use proper type guards instead of `String()` casts

**Fail Fast + Explicit Errors**
- Never silently swallow errors or return success when an operation failed
- Prefer throwing early with a clear error for unsupported or unsafe states
- Log the error with context, return an appropriate error response to the client

**SRP — Single Responsibility**
- Keep each module focused on one concern
- Route handlers handle HTTP concerns (parsing, validation, response codes)
- Services handle business logic and storage
- Models define types only — no logic

## Structured Logging (CRITICAL)

Use the structured logger from `src/utils/logger.ts` — **never use `console.log`, `console.warn`, or `console.error`**.

The logger outputs structured JSON with timestamps, log levels, and context fields. `console.log` produces unstructured text that can't be parsed by log aggregators.

### Log Event Naming

Follow the **`{domain}.{action}`** pattern. The domain MUST match the module the code lives in:

| Domain | Module | Example events |
|--------|--------|----------------|
| `server` | `index.ts` | `server.started`, `server.route_mounted` |
| `auth` | `auth.ts` | `auth.token_validated`, `auth.token_rejected` |
| `users` | `api/users.ts`, `user-service.ts` | `users.created`, `users.deleted`, `users.not_found` |
| `tasks` | `api/tasks.ts`, `task-service.ts` | `tasks.created`, `tasks.updated`, `tasks.status_changed` |
| `projects` | `api/projects.ts`, `project-service.ts` | `projects.created`, `projects.member_added` |
| `comments` | `api/comments.ts` | `comments.created`, `comments.deleted` |
| `notifications` | notification files | `notifications.created`, `notifications.marked_read` |
| `validation` | `validation.ts` | `validation.passed`, `validation.failed` |

### Logging Rules

```typescript
import { logger } from '../utils/logger'

// ✅ CORRECT — structured with context
logger.info('users.created', { userId: user.id, email: user.email })
logger.error('tasks.creation_failed', { error: err.message, projectId })

// ❌ WRONG — console.log
console.log('[users] created user:', user.id)

// ❌ WRONG — generic event name
logger.info('processing', { id: user.id })

// ❌ WRONG — no context
logger.error('something failed')
```

- Always include relevant IDs and context in log metadata
- Always include `error` field on error-level logs
- Never use generic events like "processing", "handling", "done"
- Never log bare error strings without the error type

## Naming Conventions

### Files

- **Route handlers:** `src/api/{domain}.ts` — e.g., `users.ts`, `tasks.ts`
- **Services:** `src/services/{domain}-service.ts` — e.g., `user-service.ts`
- **Models:** `src/models/{domain}.ts` — e.g., `user.ts`, `task.ts`
- **Tests:** `tests/{path}/{file}.test.ts` mirroring `src/` — e.g., `tests/api/users.test.ts`

Every file is uniquely grep-able. Searching for `user-service` returns exactly one file.

### Types and Interfaces

- Entity types: `User`, `Task`, `Project`, `Comment`, `Notification`
- Input types: `Create{Entity}Input`, `Update{Entity}Input`
- Status/enum types: `TaskStatus`, `TaskPriority`, `ProjectStatus`
- Validation result: `ValidationResult`

### Exports and Imports

- **No barrel exports** — never create `index.ts` files that re-export from other files. Import directly from the source module.
- **Named exports only** — every function, type, and interface is explicitly named. No default exports.
- **Absolute imports** from project root where possible.

```typescript
// ✅ CORRECT — import from source
import { User, CreateUserInput } from '../models/user'
import { createUser } from '../services/user-service'

// ❌ WRONG — barrel export
import { User, createUser } from '../models'

// ❌ WRONG — default export
export default function createUser() { ... }
```

## Input Validation

All API endpoints MUST validate input using functions from `src/utils/validation.ts`.

```typescript
// ✅ CORRECT — validation function
const validation = validateCreateUser(body)
if (!validation.valid) {
  return c.json({ error: validation.errors.join(', ') }, 400)
}

// ❌ WRONG — inline ad-hoc checks
if (!body['name'] || !body['email']) {
  return c.json({ error: 'missing fields' }, 400)
}
```

- Every create/update endpoint MUST have a corresponding `validate{Action}` function
- Validate that referenced entities exist (e.g., verify `projectId` exists before creating a task)
- Validate uniqueness constraints (e.g., email uniqueness for users)
- Validation functions MUST use the structured logger, not `console.log`

## Error Handling

Wrap async operations in try-catch. Never let malformed request bodies crash the server.

```typescript
// ✅ CORRECT — protected JSON parsing
try {
  const body = await c.req.json<Record<string, unknown>>()
  // ... process
} catch {
  logger.error('users.invalid_request_body', { path: c.req.path })
  return c.json({ error: 'Invalid request body' }, 400)
}

// ❌ WRONG — unprotected, crashes on malformed JSON
const body = await c.req.json<Record<string, unknown>>()
```

- Return consistent error shape: `{ error: string }`
- Use correct HTTP status codes: 201 (created), 200 (ok), 400 (bad input), 401 (unauthorized), 404 (not found)
- DELETE endpoints MUST return 404 when the resource doesn't exist, not 200
- Never expose internal error details or stack traces to clients

## API Design

- GET (read), POST (create), PATCH (update), DELETE (remove)
- Every entity that supports create/read/delete should also support update (PATCH)
- Filter params go in query strings: `GET /api/tasks?projectId=...`
- All `/api/*` routes require Bearer token authentication

## Testing

- Tests live in `tests/` mirroring `src/` structure
- Use `bun test` (Bun's built-in test runner)
- Every service file and API route file MUST have corresponding tests
- Test both happy paths and error cases (invalid input, not found, unauthorized)
- Clear in-memory state between tests to prevent pollution — don't rely on test execution order

## Git Safety

- Never force push to `main`
- Never commit secrets (`.env`, API keys, tokens)
- Keep commits focused — one concern per commit
