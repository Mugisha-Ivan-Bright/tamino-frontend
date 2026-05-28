import { motion } from 'framer-motion'
import { useStore } from '../../store'

export function ProfilePopover() {
  const profilePopoverUser = useStore((s) => s.profilePopoverUser)
  const setProfilePopoverUser = useStore((s) => s.setProfilePopoverUser)
  const setActiveDM = useStore((s) => s.setActiveDM)
  const setActiveView = useStore((s) => s.setActiveView)
  const dms = useStore((s) => s.dms)

  if (!profilePopoverUser) return null

  const currentUser = useStore((s) => s.currentUser)
  const user = currentUser?.username === profilePopoverUser ? currentUser : null

  const handleOpenDM = () => {
    const existingDM = dms.find((d) => d.with === profilePopoverUser)
    if (existingDM) {
      setActiveDM(existingDM as any)
      setActiveView('dms')
    }
    setProfilePopoverUser(null)
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed z-50 bg-bg2 border border-border3 rounded shadow-lg p-3"
      style={{ boxShadow: '0 0 40px rgba(0,80,0,0.2)', top: '40%', left: '50%', transform: 'translate(-50%, -50%)' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${
            user?.status === 'online' ? 'bg-p2' : user?.status === 'away' ? 'bg-amber' : 'bg-bg5 border border-border3'
          }`} />
          <span className="text-white text-[10px] font-bold">{user?.username}</span>
        </div>
        <button onClick={() => setProfilePopoverUser(null)} className="text-p4 hover:text-p2 text-[10px]">×</button>
      </div>
      <div className="border-t border-border mb-2" />
      <div className="text-[9px] space-y-1">
        <div><span className="text-p4">role:         </span><span className="text-dim">{user?.role}</span></div>
        <div><span className="text-p4">fingerprint:  </span><span className="text-dim text-[8px]">{user?.fingerprint?.slice(0, 16)}…</span></div>
        <div><span className="text-p4">status:       </span><span className="text-dim">{user?.status}</span></div>
        <div><span className="text-p4">member since: </span><span className="text-dim">2025-11-03</span></div>
      </div>
      <div className="border-t border-border mt-2 pt-2 flex gap-2">
        <button onClick={handleOpenDM} className="text-[8px] text-p1 border border-p5 px-1.5 py-0.5 hover:border-p2 transition-colors">
          [ open dm ]
        </button>
        <button className="text-[8px] text-p4 border border-p5 px-1.5 py-0.5 hover:border-p2 transition-colors">
          [ copy fingerprint ]
        </button>
      </div>
    </motion.div>
  )
}
