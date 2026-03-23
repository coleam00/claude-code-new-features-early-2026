import type { Context, Next } from 'hono'

// Deliberate gaps for the Remote Control demo:
// 1. Token compared with === to a hard-coded env var — no hashing
// 2. No rate limiting on failed auth attempts
// 3. Token expiry not checked — tokens never expire
// 4. Missing Authorization header sanitization (no trim/case normalization)
// 5. Error responses reveal whether token was "invalid" vs "missing" (information disclosure)

const API_TOKEN = process.env['API_TOKEN'] ?? 'test-token'

export async function authMiddleware(c: Context, next: Next): Promise<Response | void> {
  const authHeader = c.req.header('Authorization')

  console.log('[auth] incoming request', { path: c.req.path, method: c.req.method })

  if (!authHeader) {
    console.log('[auth] rejected: missing Authorization header', { path: c.req.path })
    return c.json({ error: 'Missing Authorization header' }, 401)
  }

  const token = authHeader.replace('Bearer ', '')

  if (token !== API_TOKEN) {
    console.log('[auth] rejected: invalid token provided', { path: c.req.path })
    return c.json({ error: 'Invalid token' }, 401)
  }

  console.log('[auth] accepted: token valid', { path: c.req.path })
  await next()
}
