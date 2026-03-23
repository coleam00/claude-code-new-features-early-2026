import { describe, it, expect } from 'bun:test'
import { Hono } from 'hono'
import { tasksRouter } from '../../src/api/tasks.js'

function makeApp(): Hono {
  const app = new Hono()
  app.route('/api/tasks', tasksRouter)
  return app
}

const validTask = {
  title: 'Implement login',
  description: 'Add JWT-based login',
  projectId: 'project_123',
  priority: 'high',
}

describe('POST /api/tasks', () => {
  it('creates a task with valid input', async () => {
    const app = makeApp()
    const res = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validTask),
    })
    expect(res.status).toBe(201)
    const task = await res.json<{ id: string; title: string; status: string; priority: string }>()
    expect(task.title).toBe('Implement login')
    expect(task.status).toBe('todo')
    expect(task.priority).toBe('high')
    expect(task.id).toMatch(/^task_/)
  })

  it('returns 400 when title is missing', async () => {
    const app = makeApp()
    const res = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'project_123' }),
    })
    expect(res.status).toBe(400)
  })

  it('returns 400 when projectId is missing', async () => {
    const app = makeApp()
    const res = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Task without project' }),
    })
    expect(res.status).toBe(400)
  })

  it('returns 400 for invalid status', async () => {
    const app = makeApp()
    const res = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validTask, status: 'pending' }),
    })
    expect(res.status).toBe(400)
  })
})

describe('PATCH /api/tasks/:id', () => {
  it('updates task status', async () => {
    const app = makeApp()
    const createRes = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validTask),
    })
    const created = await createRes.json<{ id: string }>()

    const updateRes = await app.request(`/api/tasks/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'in-progress' }),
    })
    expect(updateRes.status).toBe(200)
    const updated = await updateRes.json<{ status: string }>()
    expect(updated.status).toBe('in-progress')
  })

  it('returns 404 for unknown task', async () => {
    const app = makeApp()
    const res = await app.request('/api/tasks/nonexistent', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'done' }),
    })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/tasks/:id', () => {
  it('deletes an existing task', async () => {
    const app = makeApp()
    const createRes = await app.request('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validTask),
    })
    const created = await createRes.json<{ id: string }>()

    const deleteRes = await app.request(`/api/tasks/${created.id}`, { method: 'DELETE' })
    expect(deleteRes.status).toBe(200)

    const getRes = await app.request(`/api/tasks/${created.id}`)
    expect(getRes.status).toBe(404)
  })
})
