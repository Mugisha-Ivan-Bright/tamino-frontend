import { create } from 'zustand'
import api from '../lib/api'
import { nanoid } from 'nanoid'
import type { Message } from '../types'

interface PaginationMeta {
  nextCursor: string | null
  hasMore: boolean
}

interface MessageState {
  messagesByChannel: Record<string, Message[]>
  messagesByDM: Record<string, Message[]>
  cursors: Record<string, PaginationMeta>
  loading: boolean
  error: string | null

  fetchChannelMessages: (channelId: string, cursor?: string) => Promise<void>
  fetchDMMessages: (dmId: string, cursor?: string) => Promise<void>
  sendMessage: (channelId: string, body: string) => Promise<void>
  sendDMMessage: (dmId: string, body: string) => Promise<void>
  editMessage: (channelId: string, messageId: string, body: string) => Promise<void>
  editDMMessage: (dmId: string, messageId: string, body: string) => Promise<void>
  deleteMessage: (channelId: string, messageId: string) => Promise<void>
  deleteDMMessage: (dmId: string, messageId: string) => Promise<void>
  addReaction: (channelId: string, messageId: string, code: string) => Promise<void>
  removeReaction: (channelId: string, messageId: string, code: string) => Promise<void>
  addMessage: (channelId: string, message: Message) => void
  addDMMessage: (dmId: string, message: Message) => void
  updateMessage: (channelId: string, messageId: string, updates: Partial<Message>) => void
  updateDMMessage: (dmId: string, messageId: string, updates: Partial<Message>) => void
  removeMessage: (channelId: string, messageId: string) => void
  removeDMMessage: (dmId: string, messageId: string) => void
}

function upsert(messages: Message[], incoming: Message): Message[] {
  const idx = messages.findIndex((m) => m.id === incoming.id || m._tempId === incoming.id)
  if (idx >= 0) {
    const copy = [...messages]
    copy[idx] = incoming
    return copy
  }
  return [...messages, incoming]
}

function dedupe(messages: Message[], incoming: Message): Message[] {
  const exists = messages.some((m) => m.id === incoming.id || (incoming._tempId && m._tempId === incoming._tempId))
  if (exists) return messages
  return [...messages, incoming]
}

export const useMessageStore = create<MessageState>((set, get) => ({
  messagesByChannel: {},
  messagesByDM: {},
  cursors: {},
  loading: false,
  error: null,

  fetchChannelMessages: async (channelId, cursor) => {
    set({ loading: true, error: null })
    try {
      const params = cursor ? `?cursor=${cursor}` : ''
      const res = await api.get<{ messages: Message[]; nextCursor: string; hasMore: boolean }>(`/channels/${channelId}/messages${params}`)
      set((s) => ({
        messagesByChannel: {
          ...s.messagesByChannel,
          [channelId]: cursor
            ? [...(s.messagesByChannel[channelId] ?? []), ...res.data.messages]
            : res.data.messages,
        },
        cursors: {
          ...s.cursors,
          [channelId]: { nextCursor: res.data.nextCursor, hasMore: res.data.hasMore },
        },
        loading: false,
      }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load messages'
      set({ error: message, loading: false })
    }
  },

  fetchDMMessages: async (dmId, cursor) => {
    set({ loading: true, error: null })
    try {
      const params = cursor ? `?cursor=${cursor}` : ''
      const res = await api.get<{ messages: Message[]; nextCursor: string; hasMore: boolean }>(`/dms/${dmId}/messages${params}`)
      set((s) => ({
        messagesByDM: {
          ...s.messagesByDM,
          [dmId]: cursor
            ? [...(s.messagesByDM[dmId] ?? []), ...res.data.messages]
            : res.data.messages,
        },
        cursors: {
          ...s.cursors,
          [`dm:${dmId}`]: { nextCursor: res.data.nextCursor, hasMore: res.data.hasMore },
        },
        loading: false,
      }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load messages'
      set({ error: message, loading: false })
    }
  },

  sendMessage: async (channelId, body) => {
    const tempId = `temp_${nanoid(12)}`
    const optimistic: Message = {
      id: tempId,
      channelId,
      body,
      author: { id: '', username: '', role: 'member', status: '' },
      createdAt: new Date().toISOString(),
      editedAt: null,
      deleted: false,
      replyCount: 0,
      lastReplyAt: null,
      reactions: [],
      isMine: true,
      _tempId: tempId,
      _status: 'sending',
    }

    set((s) => ({
      messagesByChannel: {
        ...s.messagesByChannel,
        [channelId]: [...(s.messagesByChannel[channelId] ?? []), optimistic],
      },
    }))

    try {
      const res = await api.post<Message>(`/channels/${channelId}/messages`, { body })
      set((s) => ({
        messagesByChannel: {
          ...s.messagesByChannel,
          [channelId]: (s.messagesByChannel[channelId] ?? []).map((m) =>
            m.id === tempId ? { ...res.data, _status: 'sent' as const } : m,
          ),
        },
      }))
    } catch {
      set((s) => ({
        messagesByChannel: {
          ...s.messagesByChannel,
          [channelId]: (s.messagesByChannel[channelId] ?? []).map((m) =>
            m.id === tempId ? { ...m, _status: 'failed' as const } : m,
          ),
        },
      }))
    }
  },

  sendDMMessage: async (dmId, body) => {
    const tempId = `temp_${nanoid(12)}`
    const optimistic: Message = {
      id: tempId,
      channelId: dmId,
      body,
      author: { id: '', username: '', role: 'member', status: '' },
      createdAt: new Date().toISOString(),
      editedAt: null,
      deleted: false,
      replyCount: 0,
      lastReplyAt: null,
      reactions: [],
      isMine: true,
      _tempId: tempId,
      _status: 'sending',
    }

    set((s) => ({
      messagesByDM: {
        ...s.messagesByDM,
        [dmId]: [...(s.messagesByDM[dmId] ?? []), optimistic],
      },
    }))

    try {
      const res = await api.post<Message>(`/dms/${dmId}/messages`, { body })
      set((s) => ({
        messagesByDM: {
          ...s.messagesByDM,
          [dmId]: (s.messagesByDM[dmId] ?? []).map((m) =>
            m.id === tempId ? { ...res.data, _status: 'sent' as const } : m,
          ),
        },
      }))
    } catch {
      set((s) => ({
        messagesByDM: {
          ...s.messagesByDM,
          [dmId]: (s.messagesByDM[dmId] ?? []).map((m) =>
            m.id === tempId ? { ...m, _status: 'failed' as const } : m,
          ),
        },
      }))
    }
  },

  editMessage: async (channelId, messageId, body) => {
    set((s) => ({
      messagesByChannel: {
        ...s.messagesByChannel,
        [channelId]: (s.messagesByChannel[channelId] ?? []).map((m) =>
          m.id === messageId ? { ...m, body, editedAt: new Date().toISOString() } : m,
        ),
      },
    }))

    try {
      await api.patch(`/messages/${messageId}`, { body })
    } catch {
      // revert handled by WebSocket event
    }
  },

  editDMMessage: async (dmId, messageId, body) => {
    set((s) => ({
      messagesByDM: {
        ...s.messagesByDM,
        [dmId]: (s.messagesByDM[dmId] ?? []).map((m) =>
          m.id === messageId ? { ...m, body, editedAt: new Date().toISOString() } : m,
        ),
      },
    }))

    try {
      await api.patch(`/dm-messages/${messageId}`, { body })
    } catch {
      // revert handled by WebSocket event
    }
  },

  deleteMessage: async (channelId, messageId) => {
    const prev = get().messagesByChannel[channelId]
    set((s) => ({
      messagesByChannel: {
        ...s.messagesByChannel,
        [channelId]: (s.messagesByChannel[channelId] ?? []).filter((m) => m.id !== messageId && m._tempId !== messageId),
      },
    }))

    try {
      await api.delete(`/messages/${messageId}`)
    } catch {
      set((s) => ({
        messagesByChannel: {
          ...s.messagesByChannel,
          [channelId]: prev ?? [],
        },
      }))
    }
  },

  deleteDMMessage: async (dmId, messageId) => {
    const prev = get().messagesByDM[dmId]
    set((s) => ({
      messagesByDM: {
        ...s.messagesByDM,
        [dmId]: (s.messagesByDM[dmId] ?? []).filter((m) => m.id !== messageId && m._tempId !== messageId),
      },
    }))

    try {
      await api.delete(`/dm-messages/${messageId}`)
    } catch {
      set((s) => ({
        messagesByDM: {
          ...s.messagesByDM,
          [dmId]: prev ?? [],
        },
      }))
    }
  },

  addReaction: async (channelId, messageId, code) => {
    set((s) => {
      const update = (msgs: Message[]) =>
        msgs.map((m) => {
          if (m.id !== messageId) return m
          const existing = m.reactions ?? []
          const found = existing.find((r) => r.code === code)
          if (found) return { ...m, reactions: existing.map((r) => r.code === code ? { ...r, count: r.count + 1, mine: true } : r) }
          return { ...m, reactions: [...existing, { code, count: 1, mine: true }] }
        })
      return {
        messagesByChannel: {
          ...s.messagesByChannel,
          [channelId]: update(s.messagesByChannel[channelId] ?? []),
        },
      }
    })

    try {
      await api.post(`/messages/${messageId}/reactions`, { code })
    } catch {
      // revert
    }
  },

  removeReaction: async (channelId, messageId, code) => {
    set((s) => {
      const update = (msgs: Message[]) =>
        msgs.map((m) => {
          if (m.id !== messageId) return m
          const existing = m.reactions ?? []
          const found = existing.find((r) => r.code === code)
          if (!found) return m
          if (found.count <= 1) return { ...m, reactions: existing.filter((r) => r.code !== code) }
          return { ...m, reactions: existing.map((r) => r.code === code ? { ...r, count: r.count - 1, mine: false } : r) }
        })
      return {
        messagesByChannel: {
          ...s.messagesByChannel,
          [channelId]: update(s.messagesByChannel[channelId] ?? []),
        },
      }
    })

    try {
      await api.delete(`/messages/${messageId}/reactions/${code}`)
    } catch {
      // revert
    }
  },

  addMessage: (channelId, message) =>
    set((s) => ({
      messagesByChannel: {
        ...s.messagesByChannel,
        [channelId]: dedupe(s.messagesByChannel[channelId] ?? [], message),
      },
    })),

  addDMMessage: (dmId, message) =>
    set((s) => ({
      messagesByDM: {
        ...s.messagesByDM,
        [dmId]: dedupe(s.messagesByDM[dmId] ?? [], message),
      },
    })),

  updateMessage: (channelId, messageId, updates) =>
    set((s) => ({
      messagesByChannel: {
        ...s.messagesByChannel,
        [channelId]: (s.messagesByChannel[channelId] ?? []).map((m) =>
          m.id === messageId ? { ...m, ...updates } : m,
        ),
      },
    })),

  updateDMMessage: (dmId, messageId, updates) =>
    set((s) => ({
      messagesByDM: {
        ...s.messagesByDM,
        [dmId]: (s.messagesByDM[dmId] ?? []).map((m) =>
          m.id === messageId ? { ...m, ...updates } : m,
        ),
      },
    })),

  removeMessage: (channelId, messageId) =>
    set((s) => ({
      messagesByChannel: {
        ...s.messagesByChannel,
        [channelId]: (s.messagesByChannel[channelId] ?? []).filter((m) => m.id !== messageId && m._tempId !== messageId),
      },
    })),

  removeDMMessage: (dmId, messageId) =>
    set((s) => ({
      messagesByDM: {
        ...s.messagesByDM,
        [dmId]: (s.messagesByDM[dmId] ?? []).filter((m) => m.id !== messageId && m._tempId !== messageId),
      },
    })),
}))
