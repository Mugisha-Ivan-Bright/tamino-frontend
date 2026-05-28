import { create } from 'zustand'
import api from '../lib/api'
import type { DirectMessage } from '../types'

interface DMState {
  dms: DirectMessage[]
  dmMap: Record<string, DirectMessage>
  loading: boolean
  error: string | null

  fetchDMs: (workspaceId: string) => Promise<void>
  setDMs: (dms: DirectMessage[]) => void
  markDMRead: (dmId: string) => void
  addDM: (dm: DirectMessage) => void
  getDMById: (dmId: string) => DirectMessage | undefined
  incrementDMUnread: (dmId: string) => void
}

function buildMap(dms: DirectMessage[]): Record<string, DirectMessage> {
  const map: Record<string, DirectMessage> = {}
  for (const dm of dms) {
    map[dm.id] = dm
  }
  return map
}

export const useDMStore = create<DMState>((set, get) => ({
  dms: [],
  dmMap: {},
  loading: false,
  error: null,

  fetchDMs: async (workspaceId) => {
    set({ loading: true, error: null })
    try {
      const res = await api.get<DirectMessage[]>(`/workspaces/${workspaceId}/dms`)
      const dms = res.data
      set({ dms, dmMap: buildMap(dms), loading: false })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load DMs'
      set({ error: message, loading: false })
    }
  },

  setDMs: (dms) => set({ dms, dmMap: buildMap(dms) }),

  markDMRead: (dmId) =>
    set((s) => {
      const updated = s.dms.map((d) => d.id === dmId ? { ...d, unread: 0 } : d)
      return { dms: updated, dmMap: buildMap(updated) }
    }),

  addDM: (dm) =>
    set((s) => {
      const exists = s.dms.some((d) => d.id === dm.id)
      if (exists) return s
      const dms = [...s.dms, dm]
      return { dms, dmMap: buildMap(dms) }
    }),

  getDMById: (dmId) => get().dmMap[dmId],

  incrementDMUnread: (dmId) =>
    set((s) => {
      const updated = s.dms.map((d) => d.id === dmId ? { ...d, unread: d.unread + 1 } : d)
      return { dms: updated, dmMap: buildMap(updated) }
    }),
}))
