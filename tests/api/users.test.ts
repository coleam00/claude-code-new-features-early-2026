import { describe, it, expect, beforeAll } from 'bun:test'
import { Hono } from 'hono'
import { usersRouter } from '../../src/api/users.js'

function makeApp(): Hono {
  const app = new Hono()
  app.route('/api/users', usersRouter)
  return app
}

describe('GET /api/users', () => {
  it('returns empty array initially', async () => {
    const app = makeApp()
    const res = await app.request('/api/users')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body)).toBe(true)
  })
})

describe('POST /api/users', () => {
  it('creates a user with valid input', async () => {
    const app = makeApp()
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alice', email: 'alice@example.com', role: 'admin' }),
    })
    expect(res.status).toBe(201)
    const user = await res.json<{ id: string; name: string; email: string; role: string }>()
    expect(user.name).toBe('Alice')
    expect(user.email).toBe('alice@example.com')
    expect(user.role).toBe('admin')
    expect(user.id).toMatch(/^user_/)
  })

  it('returns 400 for missing name', async () => {
    const app = makeApp()
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@example.com' }),
    })
    expect(res.status).toBe(400)
  })

  it('returns 400 for invalid email', async () => {
    const app = makeApp()
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bob', email: 'not-an-email' }),
    })
    expect(res.status).toBe(400)
  })

  it('returns 400 for invalid role', async () => {
    const app = makeApp()
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bob', email: 'bob@example.com', role: 'superuser' }),
    })
    expect(res.status).toBe(400)
  })
})

describe('GET /api/users/:id', () => {
  let userId: string

  beforeAll(async () => {
    const app = makeApp()
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Carol', email: 'carol@example.com' }),
    })
    const user = await res.json<{ id: string }>()
    userId = user.id
  })

  it('returns 404 for unknown id', async () => {
    const app = makeApp()
    const res = await app.request('/api/users/nonexistent')
    expect(res.status).toBe(404)
  })

  it('returns user for known id', async () => {
    const app = makeApp()
    const res = await app.request(`/api/users/${userId}`)
    expect(res.status).toBe(200)
    const user = await res.json<{ id: string; name: string }>()
    expect(user.id).toBe(userId)
    expect(user.name).toBe('Carol')
  })
})
