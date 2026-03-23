export type ProjectStatus = 'active' | 'archived' | 'completed'

export interface Project {
  id: string
  name: string
  description: string
  status: ProjectStatus
  ownerId: string
  memberIds: string[]
  createdAt: string
  updatedAt: string
}

export interface CreateProjectInput {
  name: string
  description?: string
  ownerId: string
  memberIds?: string[]
}

export interface UpdateProjectInput {
  name?: string
  description?: string
  status?: ProjectStatus
  memberIds?: string[]
}

export interface Notification {
  id: string
  userId: string
  message: string
  type: 'task_assigned' | 'task_updated' | 'comment_added' | 'project_updated'
  read: boolean
  createdAt: string
}
