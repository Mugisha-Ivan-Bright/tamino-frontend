import { useState, useCallback, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const SSH_PREFIXES = ['ssh-rsa', 'ssh-ed25519', 'ecdsa-sha2-nistp256', 'sk-ssh-ed25519@openssh.com']

export function FingerprintAuth() {
  const [input, setInput] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [storedKey, setStoredKey] = useState('')
  const [useNewKey, setUseNewKey] = useState(false)
  const [showNewUser, setShowNewUser] = useState(false)
  const [inviteInput, setInviteInput] = useState('')
  const authError = useAuthStore((s) => s.error)
  const authLoading = useAuthStore((s) => s.loading)
  const navigate = useNavigate()
  useEffect(() => {
    const saved = localStorage.getItem('tamino_pubkey')
    if (saved) {
      const parts = saved.split(/\s+/)
      const display = parts[0] + ' AAAA...' + (parts[1]?.slice(-8) || '')
      setStoredKey(display)
    }
  }, [])

  const validationError = useMemo(() => {
    if (verifying || authLoading) return ''
    if (!input.trim()) return ''

    const parts = input.trim().split(/\s+/)
    const prefix = parts[0]
    if (!SSH_PREFIXES.includes(prefix)) {
      return 'invalid key format — expected ssh-rsa, ssh-ed25519, or ecdsa-*'
    }
    if (!parts[1] || parts[1].length < 40) {
      return 'key too short — paste your full public key'
    }
    return ''
  }, [input, verifying, authLoading])

  const handleVerify = useCallback(async () => {
    const parts = input.trim().split(/\s+/)
    const prefix = parts[0]
    if (!SSH_PREFIXES.includes(prefix)) { setErrorMsg('invalid key format'); return }
    if (!parts[1] || parts[1].length < 40) { setErrorMsg('key too short'); return }

    setVerifying(true)
    setErrorMsg('')

    const rawKey = input.trim()

    try {
      await useAuthStore.getState().verifyKey(rawKey)
      localStorage.setItem('tamino_pubkey', rawKey)
      setVerifying(false)
    } catch (err: unknown) {
      const apiErr = err as { response?: { status?: number; data?: { code?: string } } }
      const status = apiErr?.response?.status
      const code = apiErr?.response?.data?.code
      if (status === 404 && code === 'auth/unknown-key') {
        setErrorMsg('key not recognized — register first via invite link')
      } else if (status === 403 && code === 'auth/deactivated') {
        setErrorMsg('account deactivated — contact your workspace admin')
      } else {
        const message = err instanceof Error ? err.message : 'verification failed'
        setErrorMsg(message)
      }
      setVerifying(false)
    }
  }, [input])

  const displayError = errorMsg || authError

  if (storedKey && !useNewKey && !input) {
    return (
      <div className="flex items-center justify-center h-full px-4">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-md">
          <div className="border border-border2 rounded p-5 bg-bg2">
            <div className="text-p1 text-[11px] font-bold mb-4">tamino · identity verification</div>
            <div className="border-t border-border mb-4" />
            <div className="text-dimmer text-[10px] mb-2">registered key</div>
            <div className="bg-bg3 border border-border2 rounded p-2 mb-3 text-p3 text-[10px] font-mono">{storedKey}</div>
            <button onClick={() => { setUseNewKey(true); setStoredKey('') }} className="text-p5 text-[9px] hover:text-p2 underline cursor-pointer bg-transparent border-0">
              [ use different key ]
            </button>
            <div className="mt-3">
              <button onClick={handleVerify} className="w-full py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors">
                VERIFY KEY →
              </button>
            </div>
            <div className="mt-4 pt-3 border-t border-border">
              <button onClick={() => setShowNewUser(true)} className="text-p5 text-[9px] hover:text-p2 underline cursor-pointer bg-transparent border-0">
                [ new here? join via invite ]
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    )
  }

  if (showNewUser) {
    return (
      <div className="flex items-center justify-center h-full px-4">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-md">
          <div className="border border-border2 rounded p-5 bg-bg2">
            <div className="text-p1 text-[11px] font-bold mb-4">tamino · new user</div>
            <div className="border-t border-border mb-4" />
            <div className="text-dimmer text-[10px] mb-3">
              to join a workspace you need an invite link from a workspace admin.
            </div>
            <div className="text-dimmer text-[10px] mb-2">paste your invite link or token</div>
            <div className="border border-border2 rounded overflow-hidden mb-3">
              <input
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="> tamino_inv_..."
                className="w-full bg-bg3 text-white text-[11px] p-2 outline-none placeholder-dimmer border-0"
              />
            </div>
            <button
              onClick={() => {
                const token = inviteInput.trim().split('/').pop() || inviteInput.trim()
                if (token) navigate(`/join/${token}`)
              }}
              className="w-full py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors"
              disabled={!inviteInput.trim()}
            >
              JOIN WORKSPACE →
            </button>
            <div className="mt-3 pt-3 border-t border-border">
              <button onClick={() => setShowNewUser(false)} className="text-p5 text-[9px] hover:text-p2 underline cursor-pointer bg-transparent border-0">
                [ returning user? verify key ]
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center h-full px-4">
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="w-full max-w-md"
      >
        <div className="border border-border2 rounded p-5 bg-bg2">
          <div className="text-p1 text-[11px] font-bold mb-4">tamino · identity verification</div>
          <div className="border-t border-border mb-4" />
          <div className="text-center mb-4">
            <div className="inline-block border border-dashed border-p5 rounded px-6 py-3">
              <span className="text-p4 text-[10px]">FINGERPRINT SCAN</span>
            </div>
          </div>
          <div className="text-dimmer text-[10px] mb-2">paste your SSH public key</div>
          <div className="border border-border2 rounded overflow-hidden mb-1">
            <textarea
              value={input}
              onChange={(e) => { setInput(e.target.value); setErrorMsg('') }}
              placeholder="> ssh-ed25519 AAAA..."
              className="w-full h-20 bg-bg3 text-white text-[11px] p-2 outline-none resize-none placeholder-dimmer border-0"
            />
          </div>
          {validationError && !verifying && !authLoading && (
            <div className="text-red text-[9px] mb-2">{validationError}</div>
          )}
          {displayError && (
            <div className="text-red text-[9px] mb-2">{displayError}</div>
          )}
          <div className="border-t border-border mb-3" />
          <div className="text-dimmer text-[10px] mb-1">
            fingerprint:{' '}
            {input.trim() ? (
              <span className="text-p0 text-[11px]" style={{ textShadow: '0 0 6px rgba(57,255,110,0.4)' }}>
                SHA256:{input.trim().split(/\s+/)[1]?.slice(0, 12) || ''}...
              </span>
            ) : (
              <span className="text-p5 text-[11px]">[ paste your key above ]</span>
            )}
          </div>
          {(verifying || authLoading) && (
            <div className="mb-3">
              <div className="h-1 bg-bg3 rounded overflow-hidden">
                <motion.div
                  className="h-full bg-p1"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1.8, ease: 'easeInOut' }}
                />
              </div>
              <div className="text-p5 text-[10px] mt-1">scanning key...</div>
            </div>
          )}
          {!verifying && !authLoading && (
            <button
              onClick={handleVerify}
              className="w-full py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors"
              disabled={!input.trim() || !!validationError}
            >
              VERIFY KEY →
            </button>
          )}
          <div className="mt-3 pt-3 border-t border-border">
            <button onClick={() => setShowNewUser(true)} className="text-p5 text-[9px] hover:text-p2 underline cursor-pointer bg-transparent border-0">
              [ new here? join via invite ]
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
