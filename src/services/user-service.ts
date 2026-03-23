import type { User, CreateUserInput, UpdateUserInput } from '../models/user.js'

const users = new Map<string, User>()

function generateId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function now(): string {
  return new Date().toISOString()
}

function listUsers(): User[] {
  console.log('[user-service] listing users', { count: users.size })
  return Array.from(users.values())
}

function getUserById(id: string): User | null {
  const user = users.get(id) ?? null
  console.log('[user-service] get user by id', { id, found: user !== null })
  return user
}

function getUserByEmail(email: string): User | null {
  return Array.from(users.values()).find((u) => u.email === email) ?? null
}

function createUser(input: CreateUserInput): User {
  const id = generateId()
  const ts = now()
  const user: User = {
    id,
    name: input.name,
    email: input.email,
    role: input.role ?? 'member',
    createdAt: ts,
    updatedAt: ts,
  }
  users.set(id, user)
  console.log('[user-service] created user', { id, email: user.email, role: user.role })
  return user
}

function updateUser(id: string, input: UpdateUserInput): User | null {
  const existing = users.get(id)
  if (!existing) {
    console.log('[user-service] update failed: user not found', { id })
    return null
  }
  const updated: User = {
    ...existing,
    ...(input.name !== undefined && { name: input.name }),
    ...(input.email !== undefined && { email: input.email }),
    ...(input.role !== undefined && { role: input.role }),
    updatedAt: now(),
  }
  users.set(id, updated)
  return updated
}

function deleteUser(id: string): boolean {
  const existed = users.has(id)
  users.delete(id)
  console.log('[user-service] delete user', { id, existed })
  return existed
}

export const userService = {
  listUsers,
  getUserById,
  getUserByEmail,
  createUser,
  updateUser,
  deleteUser,
}
