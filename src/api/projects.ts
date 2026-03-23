import { Hono } from 'hono'
import type { CreateProjectInput } from '../models/project.js'
import { validateCreateProject } from '../utils/validation.js'
import { projectService } from '../services/project-service.js'

export const projectsRouter = new Hono()

projectsRouter.get('/', (c) => {
  console.log('[api/projects] listing all projects')
  const projects = projectService.listProjects()
  return c.json(projects)
})

projectsRouter.get('/:id', (c) => {
  const id = c.req.param('id')
  console.log('[api/projects] fetching project', { id })
  const project = projectService.getProjectById(id)
  if (!project) {
    return c.json({ error: 'Project not found' }, 404)
  }
  return c.json(project)
})

projectsRouter.post('/', async (c) => {
  const body = await c.req.json<Record<string, unknown>>()
  const validation = validateCreateProject(body)
  if (!validation.valid) {
    return c.json({ error: 'Validation failed', details: validation.errors }, 400)
  }
  const input: CreateProjectInput = {
    name: String(body['name']),
    description: body['description'] !== undefined ? String(body['description']) : undefined,
    ownerId: String(body['ownerId']),
    memberIds: Array.isArray(body['memberIds'])
      ? (body['memberIds'] as string[]).map(String)
      : undefined,
  }
  console.log('[api/projects] creating project', { name: input.name, ownerId: input.ownerId })
  const project = projectService.createProject(input)
  return c.json(project, 201)
})

projectsRouter.delete('/:id', (c) => {
  const id = c.req.param('id')
  console.log('[api/projects] deleting project', { id })
  const deleted = projectService.deleteProject(id)
  if (!deleted) {
    return c.json({ error: 'Project not found' }, 404)
  }
  return c.json({ success: true })
})
