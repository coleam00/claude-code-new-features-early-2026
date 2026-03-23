import type { Notification } from '../models/project.js'

const notifications = new Map<string, Notification>()

function generateId(): string {
  return `notif_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function now(): string {
  return new Date().toISOString()
}

function listForUser(userId: string): Notification[] {
  const result = Array.from(notifications.values()).filter((n) => n.userId === userId)
  console.log('[notification-service] listing notifications for user', { userId, count: result.length })
  return result
}

function createNotification(
  userId: string,
  message: string,
  type: Notification['type'],
): Notification {
  const id = generateId()
  const notification: Notification = {
    id,
    userId,
    message,
    type,
    read: false,
    createdAt: now(),
  }
  notifications.set(id, notification)
  console.log('[notification-service] created notification', { id, userId, type })
  return notification
}

function markAsRead(id: string): Notification | null {
  const existing = notifications.get(id)
  if (!existing) {
    return null
  }
  const updated: Notification = { ...existing, read: true }
  notifications.set(id, updated)
  console.log('[notification-service] marked notification as read', { id })
  return updated
}

function clearForUser(userId: string): void {
  for (const [id, notif] of notifications.entries()) {
    if (notif.userId === userId) {
      notifications.delete(id)
    }
  }
}

export const notificationService = {
  listForUser,
  createNotification,
  markAsRead,
  clearForUser,
}
