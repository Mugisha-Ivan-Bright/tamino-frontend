import { create } from 'zustand'

interface WsState {
  connected: boolean
  latency: number
  setConnected: (v: boolean) => void
  setLatency: (v: number) => void
}

export const useWsStore = create<WsState>((set) => ({
  connected: false,
  latency: 0,
  setConnected: (v) => set({ connected: v }),
  setLatency: (v) => set({ latency: v }),
}))
