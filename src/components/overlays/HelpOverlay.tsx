import { motion } from 'framer-motion'
import { useStore } from '../../store'

const SECTIONS = [
  {
    title: 'NAVIGATION',
    items: [
      { label: 'channels', key: 'g·c' },
      { label: 'direct messages', key: 'g·d' },
      { label: 'activity', key: 'g·a' },
      { label: 'admin panel', key: 'g·p' },
      { label: 'settings', key: 'g·s' },
      { label: 'toggle sidebar', key: 'ctrl+shift+d' },
      { label: 'toggle right panel', key: 'ctrl+shift+i' },
    ],
  },
  {
    title: 'MESSAGE NAVIGATION (VIM)',
    items: [
      { label: 'move focus down', key: 'j' },
      { label: 'move focus up', key: 'k' },
      { label: 'jump to top', key: 'g·g' },
      { label: 'jump to bottom', key: 'G' },
    ],
  },
  {
    title: 'COMPOSER',
    items: [
      { label: 'enter insert mode', key: 'i' },
      { label: 'return to normal', key: 'esc' },
      { label: 'send message', key: 'enter' },
      { label: 'new line', key: 'shift+enter' },
      { label: 'mention autocomplete', key: '@' },
      { label: 'reaction autocomplete', key: ':' },
      { label: 'slash command', key: '/' },
      { label: 'file upload', key: 'ctrl+u' },
      { label: 'edit last message', key: '↑' },
    ],
  },
  {
    title: 'GLOBAL',
    items: [
      { label: 'command palette', key: 'ctrl+k' },
      { label: 'keyboard shortcuts', key: '?' },
      { label: 'open thread', key: 't' },
      { label: 'reaction picker', key: 'r' },
      { label: 'edit message', key: 'e' },
      { label: 'delete message', key: 'dd' },
      { label: 'copy link', key: 'yy' },
    ],
  },
]

export function HelpOverlay() {
  const helpOpen = useStore((s) => s.helpOpen)
  const setHelpOpen = useStore((s) => s.setHelpOpen)

  if (!helpOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,6,0,0.88)', backdropFilter: 'blur(1px)' }}
      onClick={() => setHelpOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-[580px] bg-bg2 border border-border3 rounded shadow-lg p-4"
        style={{ boxShadow: '0 0 40px rgba(0,80,0,0.2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3 border-b border-border pb-2">
          <span className="text-p0 text-[10px] font-bold">KEYBOARD SHORTCUTS</span>
          <span className="text-p5 text-[8px] cursor-pointer" onClick={() => setHelpOpen(false)}>esc to close</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {SECTIONS.map((section) => (
            <div key={section.title}>
              <div className="text-p4 text-[9px] font-medium mb-1.5">{section.title}</div>
              {section.items.map((item) => (
                <div key={item.label} className="flex items-center justify-between py-0.5">
                  <span className="text-dim text-[9px]">{item.label}</span>
                  <span className="text-[8px] bg-bg4 border border-border2 rounded px-1 py-0.5 text-p2">{item.key}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}
