import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'

interface InviteInfo {
  email: string
  role: string
  workspaceName: string
  expiresAt: string
}

interface AcceptResult {
  token: string
  user: { id: string; username: string }
  workspace: { id: string; name: string }
  isNewUser: boolean
}

type JoinState = 'loading' | 'invalid' | 'expired' | 'valid' | 'submitting' | 'done' | 'error'

export function JoinPage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<JoinState>('loading')
  const [invite, setInvite] = useState<InviteInfo | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  const [username, setUsername] = useState('')
  const [publicKey, setPublicKey] = useState('')
  const [usernameError, setUsernameError] = useState('')
  const [keyError, setKeyError] = useState('')

  useEffect(() => {
    if (!token) { setState('invalid'); return }
    api.get<InviteInfo>(`/invites/${token}`)
      .then((res) => { setInvite(res.data); setState('valid') })
      .catch((err) => {
        const code = err?.response?.data?.code
        if (code === 'invite/expired') setState('expired')
        else setState('invalid')
      })
  }, [token])

  const validateUsername = useCallback((value: string) => {
    if (!value.trim()) return 'username is required'
    if (!/^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/.test(value)) return '3-32 chars, lowercase, start/end with letter or number'
    return ''
  }, [])

  const validateKey = useCallback((value: string) => {
    if (!value.trim()) return 'SSH public key is required'
    const parts = value.trim().split(/\s+/)
    if (!['ssh-rsa', 'ssh-ed25519', 'ecdsa-sha2-nistp256'].includes(parts[0])) return 'invalid key type'
    if (!parts[1] || parts[1].length < 40) return 'key too short'
    return ''
  }, [])

  const handleAccept = useCallback(async () => {
    const ue = validateUsername(username)
    const ke = validateKey(publicKey)
    setUsernameError(ue)
    setKeyError(ke)
    if (ue || ke) return

    setState('submitting')
    setErrorMsg('')

    try {
      const res = await api.post<AcceptResult>(`/invites/${token}/accept`, { username, publicKey })
      const { token: jwt, isNewUser } = res.data

      useAuthStore.getState().restoreSession(jwt)
      setState('done')
      setTimeout(() => navigate(isNewUser ? '/app' : '/app', { replace: true }), 1000)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'acceptance failed'
      setErrorMsg(msg)
      setState('error')
    }
  }, [token, username, publicKey, validateUsername, validateKey, navigate])

  if (state === 'loading') {
    return (
      <div className="flex items-center justify-center h-screen bg-bg1">
        <div className="text-p5 text-[11px]">validating invite...</div>
      </div>
    )
  }

  if (state === 'invalid') {
    return (
      <div className="flex items-center justify-center h-screen bg-bg1 px-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border border-border2 rounded p-6 bg-bg2 max-w-md w-full text-center">
          <div className="text-red text-[11px] font-bold mb-2">INVITE NOT FOUND</div>
          <div className="text-dimmer text-[10px] mb-4">this invite link is invalid or has been revoked</div>
          <button onClick={() => navigate('/auth')} className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 transition-colors">
            back to login
          </button>
        </motion.div>
      </div>
    )
  }

  if (state === 'expired') {
    return (
      <div className="flex items-center justify-center h-screen bg-bg1 px-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border border-border2 rounded p-6 bg-bg2 max-w-md w-full text-center">
          <div className="text-yellow text-[11px] font-bold mb-2">INVITE EXPIRED</div>
          <div className="text-dimmer text-[10px] mb-4">this invite link has expired — ask your workspace admin for a new one</div>
          <button onClick={() => navigate('/auth')} className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 transition-colors">
            back to login
          </button>
        </motion.div>
      </div>
    )
  }

  if (state === 'done') {
    return (
      <div className="flex items-center justify-center h-screen bg-bg1 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
          <div className="text-p0 text-[13px] font-bold mb-2">WELCOME TO TAMINO</div>
          <div className="text-dimmer text-[10px]">redirecting to workspace...</div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center h-screen bg-bg1 px-4">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="border border-border2 rounded p-6 bg-bg2">
          <div className="text-p1 text-[11px] font-bold mb-1">tamino · workspace invitation</div>
          {invite?.workspaceName && (
            <div className="text-dimmer text-[9px] mb-3">you've been invited to <span className="text-p3">{invite.workspaceName}</span></div>
          )}
          <div className="border-t border-border mb-4" />

          {invite && (
            <div className="text-dimmer text-[10px] mb-4">
              invite for <span className="text-p3">{invite.email}</span> · role: <span className="text-p3">{invite.role}</span>
            </div>
          )}

          <div className="text-dimmer text-[10px] mb-2">choose a username</div>
          <input
            value={username}
            onChange={(e) => { setUsername(e.target.value); setUsernameError('') }}
            placeholder="> username"
            className="w-full bg-bg3 text-white text-[11px] p-2 outline-none border border-border2 rounded mb-1 placeholder-dimmer"
          />
          {usernameError && <div className="text-red text-[9px] mb-3">{usernameError}</div>}

          <div className="text-dimmer text-[10px] mb-2 mt-3">paste your SSH public key</div>
          <textarea
            value={publicKey}
            onChange={(e) => { setPublicKey(e.target.value); setKeyError('') }}
            placeholder="> ssh-ed25519 AAAA..."
            className="w-full h-20 bg-bg3 text-white text-[11px] p-2 outline-none border border-border2 rounded mb-1 resize-none placeholder-dimmer"
          />
          {keyError && <div className="text-red text-[9px] mb-3">{keyError}</div>}

          {errorMsg && (
            <div className="text-red text-[9px] mb-2 mt-2">{errorMsg}</div>
          )}

          <div className="border-t border-border mt-4 mb-3" />
          <button
            onClick={handleAccept}
            disabled={state === 'submitting'}
            className="w-full py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors disabled:opacity-40"
          >
            {state === 'submitting' ? 'ACCEPTING...' : 'ACCEPT & JOIN →'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
