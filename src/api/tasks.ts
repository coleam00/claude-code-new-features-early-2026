import { Hono } from 'hono'
import type { CreateTaskInput, UpdateTaskInput } from '../models/task.js'
import { validateCreateTask } from '../utils/validation.js'
import { taskService } from '../services/task-service.js'

export const tasksRouter = new Hono()

tasksRouter.get('/', (c) => {
  const projectId = c.req.query('projectId')
  console.log('[api/tasks] listing tasks', { projectId })
  const tasks = projectId ? taskService.listTasksByProject(projectId) : taskService.listAllTasks()
  return c.json(tasks)
})

tasksRouter.get('/:id', (c) => {
  const id = c.req.param('id')
  console.log('[api/tasks] fetching task', { id })
  const task = taskService.getTaskById(id)
  if (!task) {
    return c.json({ error: 'Task not found' }, 404)
  }
  return c.json(task)
})

tasksRouter.post('/', async (c) => {
  const body = await c.req.json<Record<string, unknown>>()
  const validation = validateCreateTask(body)
  if (!validation.valid) {
    return c.json({ error: 'Validation failed', details: validation.errors }, 400)
  }
  const input: CreateTaskInput = {
    title: String(body['title']),
    description: body['description'] !== undefined ? String(body['description']) : undefined,
    projectId: String(body['projectId']),
    status: (body['status'] as CreateTaskInput['status']) ?? 'todo',
    priority: (body['priority'] as CreateTaskInput['priority']) ?? 'medium',
    assigneeId: body['assigneeId'] !== undefined ? String(body['assigneeId']) : undefined,
    dueDate: body['dueDate'] !== undefined ? String(body['dueDate']) : undefined,
  }
  console.log('[api/tasks] creating task', { title: input.title, projectId: input.projectId })
  const task = taskService.createTask(input)
  return c.json(task, 201)
})

tasksRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json<UpdateTaskInput>()
  console.log('[api/tasks] updating task', { id })
  const task = taskService.updateTask(id, body)
  if (!task) {
    return c.json({ error: 'Task not found' }, 404)
  }
  return c.json(task)
})

tasksRouter.delete('/:id', (c) => {
  const id = c.req.param('id')
  console.log('[api/tasks] deleting task', { id })
  const deleted = taskService.deleteTask(id)
  if (!deleted) {
    return c.json({ error: 'Task not found' }, 404)
  }
  return c.json({ success: true })
})
