import type { Task, CreateTaskInput, UpdateTaskInput, Comment, CreateCommentInput } from '../models/task.js'

const tasks = new Map<string, Task>()
const comments = new Map<string, Comment>()

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function now(): string {
  return new Date().toISOString()
}

function listAllTasks(): Task[] {
  console.log('[task-service] listing all tasks', { count: tasks.size })
  return Array.from(tasks.values())
}

function listTasksByProject(projectId: string): Task[] {
  const result = Array.from(tasks.values()).filter((t) => t.projectId === projectId)
  console.log('[task-service] listing tasks by project', { projectId, count: result.length })
  return result
}

function getTaskById(id: string): Task | null {
  const task = tasks.get(id) ?? null
  console.log('[task-service] get task by id', { id, found: task !== null })
  return task
}

function createTask(input: CreateTaskInput): Task {
  const id = generateId('task')
  const ts = now()
  const task: Task = {
    id,
    title: input.title,
    description: input.description ?? '',
    status: input.status ?? 'todo',
    priority: input.priority ?? 'medium',
    projectId: input.projectId,
    assigneeId: input.assigneeId ?? null,
    dueDate: input.dueDate ?? null,
    createdAt: ts,
    updatedAt: ts,
  }
  tasks.set(id, task)
  console.log('[task-service] created task', { id, title: task.title, projectId: task.projectId })
  return task
}

function updateTask(id: string, input: UpdateTaskInput): Task | null {
  const existing = tasks.get(id)
  if (!existing) {
    console.log('[task-service] update failed: task not found', { id })
    return null
  }
  const updated: Task = {
    ...existing,
    ...(input.title !== undefined && { title: input.title }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.priority !== undefined && { priority: input.priority }),
    ...(input.assigneeId !== undefined && { assigneeId: input.assigneeId }),
    ...(input.dueDate !== undefined && { dueDate: input.dueDate }),
    updatedAt: now(),
  }
  tasks.set(id, updated)
  console.log('[task-service] updated task', { id, status: updated.status })
  return updated
}

function deleteTask(id: string): boolean {
  const existed = tasks.has(id)
  tasks.delete(id)
  console.log('[task-service] delete task', { id, existed })
  return existed
}

function listCommentsByTask(taskId: string): Comment[] {
  return Array.from(comments.values()).filter((c) => c.taskId === taskId)
}

function createComment(input: CreateCommentInput): Comment {
  const id = generateId('comment')
  const comment: Comment = {
    id,
    taskId: input.taskId,
    authorId: input.authorId,
    content: input.content,
    createdAt: now(),
  }
  comments.set(id, comment)
  return comment
}

function deleteComment(id: string): boolean {
  const existed = comments.has(id)
  comments.delete(id)
  return existed
}

export const taskService = {
  listAllTasks,
  listTasksByProject,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  listCommentsByTask,
  createComment,
  deleteComment,
}
