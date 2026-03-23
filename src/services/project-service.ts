import type { Project, CreateProjectInput, UpdateProjectInput } from '../models/project.js'

const projects = new Map<string, Project>()

function generateId(): string {
  return `project_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function now(): string {
  return new Date().toISOString()
}

function listProjects(): Project[] {
  console.log('[project-service] listing projects', { count: projects.size })
  return Array.from(projects.values())
}

function getProjectById(id: string): Project | null {
  const project = projects.get(id) ?? null
  console.log('[project-service] get project by id', { id, found: project !== null })
  return project
}

function createProject(input: CreateProjectInput): Project {
  const id = generateId()
  const ts = now()
  const project: Project = {
    id,
    name: input.name,
    description: input.description ?? '',
    status: 'active',
    ownerId: input.ownerId,
    memberIds: input.memberIds ?? [input.ownerId],
    createdAt: ts,
    updatedAt: ts,
  }
  projects.set(id, project)
  console.log('[project-service] created project', { id, name: project.name, ownerId: project.ownerId })
  return project
}

function updateProject(id: string, input: UpdateProjectInput): Project | null {
  const existing = projects.get(id)
  if (!existing) {
    console.log('[project-service] update failed: project not found', { id })
    return null
  }
  const updated: Project = {
    ...existing,
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.memberIds !== undefined && { memberIds: input.memberIds }),
    updatedAt: now(),
  }
  projects.set(id, updated)
  return updated
}

function deleteProject(id: string): boolean {
  const existed = projects.has(id)
  projects.delete(id)
  console.log('[project-service] delete project', { id, existed })
  return existed
}

export const projectService = {
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
}
