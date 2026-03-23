import { Hono } from 'hono'
import type { CreateCommentInput } from '../models/task.js'
import { taskService } from '../services/task-service.js'

export const commentsRouter = new Hono()

commentsRouter.get('/', (c) => {
  const taskId = c.req.query('taskId')
  console.log('[api/comments] listing comments', { taskId })
  if (!taskId) {
    return c.json({ error: 'taskId query parameter is required' }, 400)
  }
  const comments = taskService.listCommentsByTask(taskId)
  return c.json(comments)
})

commentsRouter.post('/', async (c) => {
  const body = await c.req.json<Record<string, unknown>>()
  if (!body['taskId'] || !body['authorId'] || !body['content']) {
    return c.json({ error: 'taskId, authorId, and content are required' }, 400)
  }
  const input: CreateCommentInput = {
    taskId: String(body['taskId']),
    authorId: String(body['authorId']),
    content: String(body['content']),
  }
  console.log('[api/comments] creating comment', { taskId: input.taskId, authorId: input.authorId })
  const comment = taskService.createComment(input)
  return c.json(comment, 201)
})

commentsRouter.delete('/:id', (c) => {
  const id = c.req.param('id')
  console.log('[api/comments] deleting comment', { id })
  const deleted = taskService.deleteComment(id)
  if (!deleted) {
    return c.json({ error: 'Comment not found' }, 404)
  }
  return c.json({ success: true })
})
