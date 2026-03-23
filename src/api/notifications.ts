import { Hono } from 'hono'
import { notificationService } from '../services/notification-service.js'

export const notificationsRouter = new Hono()

notificationsRouter.get('/', (c) => {
  const userId = c.req.query('userId')
  console.log('[api/notifications] listing notifications', { userId })
  if (!userId) {
    return c.json({ error: 'userId query parameter is required' }, 400)
  }
  const notifications = notificationService.listForUser(userId)
  return c.json(notifications)
})

notificationsRouter.patch('/:id/read', (c) => {
  const id = c.req.param('id')
  console.log('[api/notifications] marking notification as read', { id })
  const notification = notificationService.markAsRead(id)
  if (!notification) {
    return c.json({ error: 'Notification not found' }, 404)
  }
  return c.json(notification)
})

notificationsRouter.delete('/clear', (c) => {
  const userId = c.req.query('userId')
  console.log('[api/notifications] clearing notifications', { userId })
  if (!userId) {
    return c.json({ error: 'userId query parameter is required' }, 400)
  }
  notificationService.clearForUser(userId)
  return c.json({ success: true })
})
