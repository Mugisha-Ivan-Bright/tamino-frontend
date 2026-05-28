import { create } from 'zustand'
import api from '../lib/api'
import type { Channel } from '../types'

interface ChannelState {
  channels: Channel[]
  loading: boolean
  error: string | null

  fetchChannels: (workspaceId: string) => Promise<void>
  setChannels: (channels: Channel[]) => void
  updateChannel: (channelId: string, updates: Partial<Channel>) => void
  addChannel: (channel: Channel) => void
  removeChannel: (channelId: string) => void
  markChannelRead: (channelId: string) => void
}

export const useChannelStore = create<ChannelState>((set) => ({
  channels: [],
  loading: false,
  error: null,

  fetchChannels: async (workspaceId) => {
    set({ loading: true, error: null })
    try {
      const res = await api.get<Channel[]>(`/workspaces/${workspaceId}/channels`)
      set({ channels: res.data, loading: false })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load channels'
      set({ error: message, loading: false })
    }
  },

  setChannels: (channels) => set({ channels }),

  updateChannel: (channelId, updates) =>
    set((s) => ({
      channels: s.channels.map((ch) =>
        ch.id === channelId ? { ...ch, ...updates } : ch,
      ),
    })),

  addChannel: (channel) =>
    set((s) => ({ channels: [...s.channels, channel] })),

  removeChannel: (channelId) =>
    set((s) => ({
      channels: s.channels.filter((ch) => ch.id !== channelId),
    })),

  markChannelRead: (channelId) =>
    set((s) => ({
      channels: s.channels.map((ch) =>
        ch.id === channelId ? { ...ch, unread: 0, mentions: 0 } : ch,
      ),
    })),
}))
