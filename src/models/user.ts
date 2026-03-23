export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'member' | 'viewer'
  createdAt: string
  updatedAt: string
}

export interface CreateUserInput {
  name: string
  email: string
  role?: User['role']
}

export interface UpdateUserInput {
  name?: string
  email?: string
  role?: User['role']
}
