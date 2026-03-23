import { Hono } from 'hono'
import { authMiddleware } from './auth.js'
import { usersRouter } from './api/users.js'
import { tasksRouter } from './api/tasks.js'
import { projectsRouter } from './api/projects.js'
import { commentsRouter } from './api/comments.js'
import { notificationsRouter } from './api/notifications.js'

const app = new Hono()

const PORT = Number(process.env['PORT'] ?? 3000)

// Health check (no auth required)
app.get('/health', (c) => c.json({ status: 'ok', uptime: process.uptime() }))

// Apply auth middleware to all /api routes
app.use('/api/*', authMiddleware)

// Mount routers
app.route('/api/users', usersRouter)
app.route('/api/tasks', tasksRouter)
app.route('/api/projects', projectsRouter)
app.route('/api/comments', commentsRouter)
app.route('/api/notifications', notificationsRouter)

console.log(`Task Board API running on port ${PORT}`)
console.log(`Health check: http://localhost:${PORT}/health`)
console.log(`API base: http://localhost:${PORT}/api`)

export default {
  port: PORT,
  fetch: app.fetch,
}
