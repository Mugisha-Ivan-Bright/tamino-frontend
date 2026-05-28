import { motion } from 'framer-motion'
import { useStore } from '../../store'

const typeTags: Record<string, { label: string; color: string }> = {
  mention: { label: 'mention', color: 'text-amber' },
  thread: { label: 'thread', color: 'text-p2' },
  reaction: { label: 'reaction', color: 'text-cyan' },
  dm: { label: 'dm', color: 'text-p0' },
  webhook: { label: 'webhook', color: 'text-p4' },
  channel_invite: { label: 'invite', color: 'text-p2' },
  key_revoked: { label: 'key', color: 'text-red' },
  member_joined: { label: 'join', color: 'text-p4' },
}

export function NotificationsPanel() {
  const notificationsOpen = useStore((s) => s.notificationsOpen)
  const notifications = useStore((s) => s.notifications)
  const setNotificationPrefsOpen = useStore((s) => s.setNotificationPrefsOpen)

  if (!notificationsOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="absolute top-[26px] right-2 z-50 w-[360px] bg-bg2 border border-border3 rounded shadow-lg overflow-hidden"
      style={{ boxShadow: '0 0 40px rgba(0,80,0,0.2)' }}
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
        <span className="text-dim text-[10px] font-medium">notifications</span>
        <div className="flex items-center gap-2">
          <span onClick={() => setNotificationPrefsOpen(true)} className="text-p5 text-[8px] cursor-pointer hover:text-p4">prefs</span>
          <span className="text-p5 text-[8px] cursor-pointer hover:text-p4">mark all read</span>
        </div>
      </div>
      <div className="max-h-[400px] overflow-y-auto">
        {notifications.length === 0 && (
          <div className="p-3 text-p5 text-[9px] text-center">no notifications</div>
        )}
        {notifications.map((n) => {
          const tag = typeTags[n.type] || { label: n.type, color: 'text-p5' }
          return (
            <div
              key={n.id}
              className={`px-3 py-2 border-b border-border hover:bg-faint cursor-pointer ${
                !n.read ? 'border-l-2 border-l-p3' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`text-[8px] ${tag.color}`}>[{tag.label}]</span>
                <span className="text-p4 text-[9px]">{n.fromUser}</span>
                <span className="text-dimmer text-[8px] ml-auto">{new Date(n.ts).toLocaleTimeString()}</span>
              </div>
              <div className="text-white text-[10px] truncate mt-0.5">{n.preview}</div>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}
