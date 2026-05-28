import { create } from 'zustand'
import api from '../lib/api'
import type { Notification } from '../types'

interface NotificationState {
  notifications: Notification[]
  loading: boolean
  error: string | null

  fetchNotifications: () => Promise<void>
  markRead: (id: string) => Promise<void>
  markAllRead: () => Promise<void>
  deleteNotif: (id: string) => Promise<void>
  addNotification: (n: Notification) => void
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  loading: false,
  error: null,

  fetchNotifications: async () => {
    set({ loading: true, error: null })
    try {
      const res = await api.get<Notification[]>('/notifications')
      set({ notifications: res.data, loading: false })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load notifications'
      set({ error: message, loading: false })
    }
  },

  markRead: async (id) => {
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }))
    try {
      await api.patch(`/notifications/${id}`, { read: true })
    } catch {
      // revert
    }
  },

  markAllRead: async () => {
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }))
    try {
      await api.post('/notifications/mark-all-read')
    } catch {
      // revert
    }
  },

  deleteNotif: async (id) => {
    const prev = get().notifications
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    }))
    try {
      await api.delete(`/notifications/${id}`)
    } catch {
      set({ notifications: prev })
    }
  },

  addNotification: (n) =>
    set((s) => ({
      notifications: [...s.notifications, n],
    })),
}))
