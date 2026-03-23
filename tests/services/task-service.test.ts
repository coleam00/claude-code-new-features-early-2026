import { describe, it, expect } from 'bun:test'
import { taskService } from '../../src/services/task-service.js'

const baseInput = {
  title: 'Write unit tests',
  description: 'Add coverage for core services',
  projectId: 'project_abc',
  priority: 'medium' as const,
}

describe('taskService.createTask', () => {
  it('creates a task with required fields', () => {
    const task = taskService.createTask(baseInput)
    expect(task.id).toMatch(/^task_/)
    expect(task.title).toBe('Write unit tests')
    expect(task.projectId).toBe('project_abc')
    expect(task.status).toBe('todo')
    expect(task.priority).toBe('medium')
    expect(task.assigneeId).toBeNull()
    expect(task.dueDate).toBeNull()
  })

  it('assigns default status of todo', () => {
    const task = taskService.createTask({ title: 'New task', projectId: 'p1' })
    expect(task.status).toBe('todo')
  })

  it('assigns default priority of medium', () => {
    const task = taskService.createTask({ title: 'Another task', projectId: 'p1' })
    expect(task.priority).toBe('medium')
  })

  it('uses provided status and priority', () => {
    const task = taskService.createTask({
      ...baseInput,
      status: 'in-progress',
      priority: 'urgent',
    })
    expect(task.status).toBe('in-progress')
    expect(task.priority).toBe('urgent')
  })
})

describe('taskService.updateTask', () => {
  it('returns null for unknown id', () => {
    const result = taskService.updateTask('nonexistent', { status: 'done' })
    expect(result).toBeNull()
  })

  it('updates specified fields only', () => {
    const task = taskService.createTask(baseInput)
    const updated = taskService.updateTask(task.id, { status: 'done', priority: 'low' })
    expect(updated).not.toBeNull()
    expect(updated!.status).toBe('done')
    expect(updated!.priority).toBe('low')
    expect(updated!.title).toBe(task.title) // unchanged
  })

  it('updates updatedAt timestamp', () => {
    const task = taskService.createTask(baseInput)
    const before = task.updatedAt
    // Small delay to ensure timestamp differs
    const updated = taskService.updateTask(task.id, { title: 'Updated title' })
    expect(updated!.updatedAt).not.toBe(before)
  })
})

describe('taskService.deleteTask', () => {
  it('returns false for unknown id', () => {
    expect(taskService.deleteTask('nonexistent')).toBe(false)
  })

  it('returns true and removes the task', () => {
    const task = taskService.createTask(baseInput)
    expect(taskService.deleteTask(task.id)).toBe(true)
    expect(taskService.getTaskById(task.id)).toBeNull()
  })
})

describe('taskService.listTasksByProject', () => {
  it('returns only tasks for the given project', () => {
    const p1Task = taskService.createTask({ ...baseInput, projectId: 'project_filter_test_p1' })
    taskService.createTask({ ...baseInput, projectId: 'project_filter_test_p2' })

    const p1Tasks = taskService.listTasksByProject('project_filter_test_p1')
    expect(p1Tasks.some((t) => t.id === p1Task.id)).toBe(true)
    expect(p1Tasks.every((t) => t.projectId === 'project_filter_test_p1')).toBe(true)
  })
})

describe('taskService comments', () => {
  it('creates and lists comments for a task', () => {
    const task = taskService.createTask(baseInput)
    const comment = taskService.createComment({
      taskId: task.id,
      authorId: 'user_1',
      content: 'Looks good!',
    })
    expect(comment.id).toMatch(/^comment_/)
    expect(comment.content).toBe('Looks good!')

    const listed = taskService.listCommentsByTask(task.id)
    expect(listed.some((c) => c.id === comment.id)).toBe(true)
  })

  it('deletes a comment', () => {
    const task = taskService.createTask(baseInput)
    const comment = taskService.createComment({
      taskId: task.id,
      authorId: 'user_1',
      content: 'Will be deleted',
    })
    expect(taskService.deleteComment(comment.id)).toBe(true)
    expect(taskService.deleteComment(comment.id)).toBe(false)
  })
})
