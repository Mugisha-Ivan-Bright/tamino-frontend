import { create } from 'zustand'
import api from '../lib/api'
import { nanoid } from 'nanoid'
import type { Message } from '../types'

interface ThreadState {
  threads: Record<string, { parent: Message; replies: Message[] }>
  loading: boolean
  error: string | null

  fetchThread: (messageId: string) => Promise<void>
  addReply: (parentId: string, body: string, channelId: string) => Promise<void>
  setReplies: (parentId: string, replies: Message[]) => void
  appendReply: (parentId: string, reply: Message) => void
}

export const useThreadStore = create<ThreadState>((set) => ({
  threads: {},
  loading: false,
  error: null,

  fetchThread: async (messageId) => {
    set({ loading: true, error: null })
    try {
      const [parentRes, repliesRes] = await Promise.all([
        api.get<Message>(`/messages/${messageId}`),
        api.get<Message[]>(`/messages/${messageId}/thread`),
      ])
      set((s) => ({
        threads: {
          ...s.threads,
          [messageId]: { parent: parentRes.data, replies: repliesRes.data },
        },
        loading: false,
      }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load thread'
      set({ error: message, loading: false })
    }
  },

  addReply: async (parentId, body, channelId) => {
    const tempId = `trep_${nanoid(12)}`
    const now = new Date().toISOString()
    const optimistic: Message = {
      id: tempId,
      channelId,
      userId: '',
      username: '',
      userRole: 'member',
      body,
      timestamp: now,
      reactions: [],
      system: false,
    }

    set((s) => {
      const thread = s.threads[parentId]
      if (!thread) return s
      return {
        threads: {
          ...s.threads,
          [parentId]: { ...thread, replies: [...thread.replies, optimistic] },
        },
      }
    })

    try {
      const res = await api.post<Message>(`/messages/${parentId}/thread`, { body })
      set((s) => {
        const thread = s.threads[parentId]
        if (!thread) return s
        return {
          threads: {
            ...s.threads,
            [parentId]: {
              ...thread,
              replies: thread.replies.map((r) => r.id === tempId ? res.data : r),
            },
          },
        }
      })
    } catch {
      set((s) => {
        const thread = s.threads[parentId]
        if (!thread) return s
        return {
          threads: {
            ...s.threads,
            [parentId]: {
              ...thread,
              replies: thread.replies.filter((r) => r.id !== tempId),
            },
          },
        }
      })
    }
  },

  setReplies: (parentId, replies) =>
    set((s) => {
      const existing = s.threads[parentId]
      if (!existing) return s
      return {
        threads: {
          ...s.threads,
          [parentId]: { ...existing, replies },
        },
      }
    }),

  appendReply: (parentId, reply) =>
    set((s) => {
      const existing = s.threads[parentId]
      if (!existing) return s
      return {
        threads: {
          ...s.threads,
          [parentId]: { ...existing, replies: [...existing.replies, reply] },
        },
      }
    }),
}))
