import { Hono } from 'hono'
import type { User, CreateUserInput } from '../models/user.js'
import { validateCreateUser } from '../utils/validation.js'
import { userService } from '../services/user-service.js'

export const usersRouter = new Hono()

usersRouter.get('/', (c) => {
  console.log('[api/users] listing all users')
  const users = userService.listUsers()
  return c.json(users)
})

usersRouter.get('/:id', (c) => {
  const id = c.req.param('id')
  console.log('[api/users] fetching user', { id })
  const user = userService.getUserById(id)
  if (!user) {
    return c.json({ error: 'User not found' }, 404)
  }
  return c.json(user)
})

usersRouter.post('/', async (c) => {
  const body = await c.req.json<Record<string, unknown>>()
  const validation = validateCreateUser(body)
  if (!validation.valid) {
    return c.json({ error: 'Validation failed', details: validation.errors }, 400)
  }
  const input: CreateUserInput = {
    name: String(body['name']),
    email: String(body['email']),
    role: (body['role'] as User['role']) ?? 'member',
  }
  console.log('[api/users] creating user', { email: input.email, role: input.role })
  const user = userService.createUser(input)
  return c.json(user, 201)
})

usersRouter.delete('/:id', (c) => {
  const id = c.req.param('id')
  console.log('[api/users] deleting user', { id })
  const deleted = userService.deleteUser(id)
  if (!deleted) {
    return c.json({ error: 'User not found' }, 404)
  }
  return c.json({ success: true })
})
