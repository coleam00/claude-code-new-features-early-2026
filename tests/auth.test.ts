import { describe, it, expect, beforeEach, afterEach } from 'bun:test'
import { Hono } from 'hono'
import { authMiddleware } from '../src/auth.js'

function makeApp(): Hono {
  const app = new Hono()
  app.use('/*', authMiddleware)
  app.get('/protected', (c) => c.json({ data: 'secret' }))
  return app
}

describe('authMiddleware', () => {
  const originalToken = process.env['API_TOKEN']

  beforeEach(() => {
    process.env['API_TOKEN'] = 'test-token-123'
  })

  afterEach(() => {
    if (originalToken === undefined) {
      delete process.env['API_TOKEN']
    } else {
      process.env['API_TOKEN'] = originalToken
    }
  })

  it('returns 401 when Authorization header is missing', async () => {
    const app = makeApp()
    const res = await app.request('/protected')
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body).toHaveProperty('error')
  })

  it('returns 401 when token is invalid', async () => {
    const app = makeApp()
    const res = await app.request('/protected', {
      headers: { Authorization: 'Bearer wrong-token' },
    })
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body).toHaveProperty('error')
  })

  it('returns 401 when Bearer prefix is missing', async () => {
    const app = makeApp()
    const res = await app.request('/protected', {
      headers: { Authorization: 'test-token-123' },
    })
    expect(res.status).toBe(401)
  })

  it('allows request with valid token', async () => {
    const app = makeApp()
    const res = await app.request('/protected', {
      headers: { Authorization: 'Bearer test-token-123' },
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual({ data: 'secret' })
  })

  it('leaks whether token was missing vs invalid (known gap)', async () => {
    const app = makeApp()

    const missingRes = await app.request('/protected')
    const missingBody = await missingRes.json<{ error: string }>()

    const invalidRes = await app.request('/protected', {
      headers: { Authorization: 'Bearer bad' },
    })
    const invalidBody = await invalidRes.json<{ error: string }>()

    // This test documents the information disclosure gap:
    // different error messages reveal whether header was missing or invalid
    expect(missingBody.error).not.toBe(invalidBody.error)
  })
})
