import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useStore } from '../../store'

export function JoinWorkspace() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()

  const currentUser = useStore((s) => s.currentUser)
  const authStage = useStore((s) => s.authStage)
  const pendingInvites = useStore((s) => s.pendingInvites)
  const acceptInvite = useStore((s) => s.acceptInvite)
  const setActiveChannel = useStore((s) => s.setActiveChannel)

  const [status, setStatus] = useState<'validating' | 'authenticating' | 'accepted' | 'invalid' | 'expired'>('validating')

  const invite = useMemo(() => {
    return pendingInvites.find((i) => i.token === token)
  }, [pendingInvites, token])

  useEffect(() => {
    if (!token) { setStatus('invalid'); return }
    if (authStage !== 'authenticated') {
      setStatus('authenticating')
      return
    }
    if (!invite) { setStatus('invalid'); return }
    if (invite.status !== 'pending') { setStatus('invalid'); return }
    if (invite.expiresAt < Date.now()) { setStatus('expired'); return }

    acceptInvite(token)
    setStatus('accepted')

    const timer = setTimeout(() => {
      const general = useStore.getState().channels.find((c) => c.id === 'ch_general')
      if (general) setActiveChannel(general)
      navigate('/app')
    }, 2000)

    return () => clearTimeout(timer)
  }, [token, invite, authStage, currentUser, acceptInvite, setActiveChannel, navigate])

  return (
    <div className="flex items-center justify-center min-h-screen bg-bg px-4">
      <motion.div
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="border border-border2 rounded p-6 bg-bg2 text-center">
          {status === 'validating' && (
            <>
              <div className="text-p5 text-[10px] mb-2">validating invite...</div>
              <div className="h-1 bg-bg3 rounded overflow-hidden">
                <motion.div className="h-full bg-p2" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 1.5 }} />
              </div>
            </>
          )}

          {status === 'authenticating' && (
            <>
              <div className="text-amber text-[10px] mb-2">authentication required</div>
              <div className="text-p4 text-[10px] mb-3">you must log in before accepting an invite</div>
              <button onClick={() => navigate('/auth')} className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 transition-colors">
                go to login
              </button>
            </>
          )}

          {status === 'accepted' && (
            <>
              <div className="text-p0 text-[11px] font-bold mb-2">welcome to tamino!</div>
              <div className="text-p2 text-[10px] mb-2">you have joined the workspace</div>
              <div className="text-p5 text-[9px]">redirecting...</div>
            </>
          )}

          {status === 'expired' && (
            <>
              <div className="text-red text-[10px] mb-2">invite expired</div>
              <div className="text-p4 text-[10px] mb-3">this invite link is no longer valid — ask for a new one</div>
              <button onClick={() => navigate('/auth')} className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 transition-colors">
                back to login
              </button>
            </>
          )}

          {status === 'invalid' && (
            <>
              <div className="text-red text-[10px] mb-2">invalid invite</div>
              <div className="text-p4 text-[10px] mb-3">this invite link could not be found or has already been used</div>
              <button onClick={() => navigate('/auth')} className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 transition-colors">
                back to login
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
