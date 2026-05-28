import { create } from 'zustand'
import api from '../lib/api'

type PresenceMap = Record<string, 'online' | 'away' | 'offline'>

interface PresenceState {
  presence: PresenceMap
  loading: boolean

  fetchPresence: (workspaceId: string) => Promise<void>
  updatePresence: (status: 'online' | 'away') => Promise<void>
  setUserPresence: (userId: string, status: 'online' | 'away' | 'offline') => void
}

export const usePresenceStore = create<PresenceState>((set) => ({
  presence: {},
  loading: false,

  fetchPresence: async (workspaceId) => {
    set({ loading: true })
    try {
      const res = await api.get<PresenceMap>(`/workspaces/${workspaceId}/presence`)
      set({ presence: res.data, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  updatePresence: async (status) => {
    try {
      await api.patch('/presence', { status })
    } catch {
      // best-effort
    }
  },

  setUserPresence: (userId, status) =>
    set((s) => ({
      presence: { ...s.presence, [userId]: status },
    })),
}))
