import { create } from 'zustand'
import api from '../lib/api'
import { configureAuth } from '../lib/api'
import type { AuthStage, User, SessionToken, ChallengeType } from '../types'
import { getSocket } from '../lib/socket'
import { useBiometricStore } from './biometricStore'
import { useStore } from './index'

const STORAGE_KEY = 'tamino_session'
const WORKSPACE_KEY = 'tamino_workspace_id'

function loadSession(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function saveSession(token: string) {
  try { localStorage.setItem(STORAGE_KEY, token) } catch { /* noop */ }
}

function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(WORKSPACE_KEY)
  } catch { /* noop */ }
}

function parseToken(token: string): SessionToken | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    return JSON.parse(atob(parts[1]))
  } catch {
    return null
  }
}

export interface VerifiedUser {
  userId: string
  username: string
  fingerprint: string
  randomart: string
  keyType: string
  keyComment: string
  nonce: string
}

interface AuthState {
  stage: AuthStage
  user: User | null
  sessionToken: string | null
  sessionData: SessionToken | null
  challenge: ChallengeType | null
  workspaceId: string | null
  verifiedUser: VerifiedUser | null
  error: string | null
  loading: boolean

  boot: () => Promise<void>
  beginAuth: (stage: AuthStage) => void
  verifyKey: (publicKey: string) => Promise<void>
  submitChallenge: (answer: string) => Promise<void>
  skipBiometric: () => void
  completeBiometric: () => void
  logout: () => Promise<void>
  restoreSession: (token: string) => Promise<void>
  setWorkspaceId: (id: string) => void
}

function syncStage(stage: AuthStage) {
  useStore.getState().setAuthStage(stage)
}

export const useAuthStore = create<AuthState>((set, get) => {
  const handleUnauthorized = () => {
    clearSession()
    getSocket().disconnect()
    set({ stage: 'fingerprint', user: null, sessionToken: null, sessionData: null, error: null })
    syncStage('fingerprint')
  }

  configureAuth(
    () => get().sessionToken,
    handleUnauthorized,
  )

  return {
    stage: 'boot',
    user: null,
    sessionToken: null,
    sessionData: null,
    challenge: null,
    workspaceId: localStorage.getItem(WORKSPACE_KEY),
    verifiedUser: null,
    error: null,
    loading: false,

    boot: async () => {
      const saved = loadSession()
      if (!saved) {
        set({ stage: 'fingerprint' })
        syncStage('fingerprint')
        return
      }

      const parsed = parseToken(saved)
      if (!parsed || parsed.exp * 1000 < Date.now()) {
        clearSession()
        set({ stage: 'fingerprint' })
        syncStage('fingerprint')
        return
      }

      set({ sessionToken: saved, sessionData: parsed, loading: true })

      try {
        const res = await api.get<User>('/auth/session')
        set({
          user: res.data,
          workspaceId: parsed.wid,
          stage: 'authenticated',
          loading: false,
          error: null,
        })
        syncStage('authenticated')
        try { localStorage.setItem(WORKSPACE_KEY, parsed.wid) } catch { /* noop */ }
        getSocket().connect(saved)
      } catch {
        clearSession()
        set({ stage: 'fingerprint', sessionToken: null, sessionData: null, loading: false })
        syncStage('fingerprint')
      }
    },

    beginAuth: (stage) => {
      set({ stage, error: null })
      syncStage(stage)
    },

    verifyKey: async (publicKey: string) => {
      set({ loading: true, error: null })
      try {
        const res = await api.post<{ userId: string; username: string; fingerprint: string; randomart: string; keyType: string; keyComment: string; nonce: string }>(
          '/auth/verify-key', { publicKey },
        )

        const verified: VerifiedUser = {
          userId: res.data.userId,
          username: res.data.username,
          fingerprint: res.data.fingerprint,
          randomart: res.data.randomart,
          keyType: res.data.keyType,
          keyComment: res.data.keyComment,
          nonce: res.data.nonce,
        }

        set({
          verifiedUser: verified,
          loading: false,
          error: null,
          stage: 'eye-scan',
        })
        syncStage('eye-scan')
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Key verification failed'
        set({ loading: false, error: message, stage: 'fingerprint', verifiedUser: null })
        syncStage('fingerprint')
        throw err
      }
    },

    submitChallenge: async (signature: string) => {
      set({ loading: true, error: null })
      try {
        const vu = get().verifiedUser
        if (!vu) throw new Error('No verified identity')

        const res = await api.post<{ token: string; userId: string; workspaceId: string }>(
          '/auth/challenge',
          { nonce: vu.nonce, signature },
        )

        const token = res.data.token
        saveSession(token)
        const parsed = parseToken(token)

        const sessionRes = await api.get<User>('/auth/session')
        const user = sessionRes.data
        const hasBiometric = !!(user.faceEnrolled || user.webauthnEnrolled)

        set({
          sessionToken: token,
          sessionData: parsed,
          user,
          workspaceId: parsed?.wid ?? res.data.workspaceId,
          stage: hasBiometric ? 'biometric-gate' : 'authenticated',
          loading: false,
          error: null,
        })
        const nextStage: AuthStage = hasBiometric ? 'biometric-gate' : 'authenticated'
        syncStage(nextStage)
        try { localStorage.setItem(WORKSPACE_KEY, parsed?.wid ?? res.data.workspaceId) } catch { /* noop */ }

        useBiometricStore.getState().setFaceEnrollment(!!user.faceEnrolled)
        getSocket().connect(token)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Challenge failed'
        set({ loading: false, error: message })
        throw err
      }
    },

    skipBiometric: () => {
      set({ stage: 'authenticated', error: null })
      syncStage('authenticated')
    },

    completeBiometric: () => {
      set({ stage: 'authenticated', error: null })
      syncStage('authenticated')
    },

    logout: async () => {
      try {
        await api.post('/auth/logout')
      } catch {
        // best-effort
      }
      clearSession()
      getSocket().disconnect()
      set({
        stage: 'fingerprint',
        user: null,
        sessionToken: null,
        sessionData: null,
        challenge: null,
        verifiedUser: null,
        error: null,
      })
      syncStage('fingerprint')
    },

    restoreSession: async (token: string) => {
      set({ loading: true, error: null })
      try {
        const parsed = parseToken(token)
        if (!parsed || parsed.exp * 1000 < Date.now()) {
          clearSession()
          set({ stage: 'fingerprint', loading: false })
          syncStage('fingerprint')
          return
        }
        saveSession(token)
        const res = await api.get<User>('/auth/session')
        set({
          sessionToken: token,
          sessionData: parsed,
          user: res.data,
          workspaceId: parsed.wid,
          stage: 'authenticated',
          loading: false,
        })
        syncStage('authenticated')
        try { localStorage.setItem(WORKSPACE_KEY, parsed.wid) } catch { /* noop */ }
        getSocket().connect(token)
      } catch {
        clearSession()
        set({ stage: 'fingerprint', sessionToken: null, sessionData: null, loading: false })
        syncStage('fingerprint')
      }
    },

    setWorkspaceId: (id) => {
      try { localStorage.setItem(WORKSPACE_KEY, id) } catch { /* noop */ }
      set({ workspaceId: id })
    },
  }
})
