import { create } from 'zustand'
import api from '../lib/api'
import type { Workspace } from '../types'

interface WorkspaceState {
  workspace: Workspace | null
  loading: boolean
  error: string | null

  fetchWorkspace: (workspaceId: string) => Promise<void>
  setWorkspace: (ws: Workspace) => void
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  workspace: null,
  loading: false,
  error: null,

  fetchWorkspace: async (workspaceId) => {
    set({ loading: true, error: null })
    try {
      const res = await api.get<Workspace>(`/workspaces/${workspaceId}`)
      set({ workspace: res.data, loading: false })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load workspace'
      set({ error: message, loading: false })
    }
  },

  setWorkspace: (ws) => set({ workspace: ws }),
}))
