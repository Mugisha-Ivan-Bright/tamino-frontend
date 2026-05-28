import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'

export function GrepOverlay() {
  const grepOpen = useStore((s) => s.grepOpen)
  const setGrepOpen = useStore((s) => s.setGrepOpen)
  const messages = useStore((s) => s.messages)
  const activeChannel = useStore((s) => s.activeChannel)
  const [pattern, setPattern] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)

  const results = useMemo(() => {
    if (!pattern.trim()) return []
    const chId = activeChannel?.id
    if (!chId) return []
    const msgs = messages[chId] || []
    try {
      const re = new RegExp(pattern, 'gi')
      return msgs.filter((m) => re.test(m.body)).slice(0, 20)
    } catch {
      return []
    }
  }, [pattern, messages, activeChannel])

  if (!grepOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
      style={{ background: 'rgba(0,6,0,0.88)' }}
      onClick={() => setGrepOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-[500px] bg-bg2 border border-border3 rounded shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
          <span className="text-amber text-[11px]">/</span>
          <input
            value={pattern}
            onChange={(e) => { setPattern(e.target.value); setSelectedIdx(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx((i) => Math.min(i + 1, results.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx((i) => Math.max(i - 1, 0)) }
              if (e.key === 'Escape') setGrepOpen(false)
            }}
            className="flex-1 bg-transparent text-white text-[11px] outline-none placeholder-dimmer"
            placeholder="regex pattern..."
            autoFocus
          />
          <span className="text-p5 text-[8px]">esc</span>
        </div>
        <div className="max-h-[300px] overflow-y-auto p-2">
          {pattern && (
            <div className="text-p5 text-[9px] mb-2">
              searching {activeChannel ? `#${activeChannel.name}` : ''} for "{pattern}"...
              <br />{results.length} matches
            </div>
          )}
          {results.map((msg, i) => (
            <div
              key={msg.id}
              className={`px-2 py-1 cursor-pointer ${i === selectedIdx ? 'bg-bg4 border-l-2 border-p2' : ''}`}
            >
              <span className="text-p5 text-[8px]">{new Date(msg.timestamp).toLocaleTimeString()}</span>
              <span className="text-dim text-[8px] ml-1">{msg.username}:</span>
              <span className="text-white text-[10px] ml-1 truncate block">{msg.body.slice(0, 100)}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}
