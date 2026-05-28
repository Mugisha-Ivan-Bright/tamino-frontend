import { useState, useMemo, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'

type Delivery = 'all' | 'mentions' | 'nothing'

const DELIVERY_OPTIONS: { value: Delivery; label: string }[] = [
  { value: 'all', label: 'all messages' },
  { value: 'mentions', label: 'mentions only' },
  { value: 'nothing', label: 'nothing' },
]

export function NotificationPrefs() {
  const open = useStore((s) => s.notificationPrefsOpen)
  const setOpen = useStore((s) => s.setNotificationPrefsOpen)
  const channels = useStore((s) => s.channels)
  const updateChannel = useStore((s) => s.updateChannel)
  const delivery = useStore((s) => s.notificationDelivery)
  const setDelivery = useStore((s) => s.setNotificationDelivery)

  const [search, setSearch] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50)
  }, [open])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, setOpen])

  const filtered = useMemo(() => {
    let list = channels.filter((ch) => !ch.deleted)
    if (search) {
      const q = search.toLowerCase()
      list = list.filter((ch) => ch.name.includes(q))
    }
    return list
  }, [channels, search])

  if (!open) return null

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh]"
      style={{ background: 'rgba(0,6,0,0.88)' }}
      onClick={() => setOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
        className="w-[480px] bg-bg2 border border-border3 rounded shadow-lg max-h-[70vh] flex flex-col"
        style={{ boxShadow: '0 0 40px rgba(0,80,0,0.2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 py-2 border-b border-border">
          <div className="text-p0 text-[10px] font-bold">notification preferences</div>
        </div>

        <div className="px-3 py-2 border-b border-border space-y-1.5">
          <div className="text-p4 text-[9px]">workspace delivery</div>
          <div className="flex gap-1">
            {DELIVERY_OPTIONS.map((opt) => (
              <button key={opt.value} onClick={() => setDelivery(opt.value)}
                className={`text-[8px] px-2 py-0.5 rounded ${delivery === opt.value ? 'bg-p6 text-p1' : 'text-p5 hover:text-p4 border border-border2'}`}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-3 py-1.5 border-b border-border">
          <input ref={searchRef} value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-bg3 text-white text-[10px] p-1 outline-none border border-border2 rounded placeholder-dimmer"
            placeholder="filter channels..." />
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 && (
            <div className="p-3 text-p5 text-[10px] text-center">no channels found</div>
          )}
          {filtered.map((ch) => (
            <div key={ch.id} className="flex items-center gap-2 px-3 py-1.5 hover:bg-faint border-b border-border transition-colors">
              <button onClick={() => updateChannel(ch.id, { muted: !ch.muted })}
                className="text-[10px] cursor-pointer bg-transparent border-0">
                {ch.muted ? (
                  <span className="text-p5">[~]</span>
                ) : (
                  <span className="text-p3">[b]</span>
                )}
              </button>
              <span className="text-p4 text-[10px]">#</span>
              <span className={`text-[10px] flex-1 ${ch.muted ? 'text-p5 line-through' : 'text-white'}`}>
                {ch.name}
              </span>
              <span className={`text-[8px] px-1 rounded ${ch.muted ? 'text-p5 bg-bg3' : 'text-p2'}`}>
                {ch.muted ? 'muted' : 'enabled'}
              </span>
            </div>
          ))}
        </div>

        <div className="px-3 py-1.5 border-t border-border text-p5 text-[8px]">
          esc close · [{`[b]`}] enabled · [~] muted
        </div>
      </motion.div>
    </motion.div>
  )
}
