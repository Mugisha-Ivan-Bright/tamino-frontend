import { useState, useEffect, useRef, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'


const COMMANDS = [
  { key: '/remind', desc: 'set a reminder' },
  { key: '/invite', desc: 'add member to channel' },
  { key: '/status', desc: 'set your status' },
  { key: '/grep', desc: 'regex search messages' },
  { key: '/run', desc: 'post command output' },
]

const NAV_ITEMS = [
  { key: 'admin panel', desc: 'workspace admin', shortcut: 'g p' },
  { key: 'settings', desc: 'themes, keys, profile', shortcut: 'g s' },
  { key: 'keyboard shortcuts', desc: 'full reference', shortcut: '?' },
]

export function CommandPalette() {
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const commandPaletteOpen = useStore((s) => s.commandPaletteOpen)
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen)
  const setActiveChannel = useStore((s) => s.setActiveChannel)
  const setActiveView = useStore((s) => s.setActiveView)
  const setCreateChannelOpen = useStore((s) => s.setCreateChannelOpen)
  const channels = useStore((s) => s.channels)

  const filteredChannels = useMemo(() => {
    if (!query) return channels
    return channels.filter((ch) => ch.name.includes(query.toLowerCase()))
  }, [query, channels])

  const filteredPeople = useMemo(() => {
    return [] as { username: string; role: string; status: string }[]
  }, [query])

  const filteredCommands = useMemo(() => {
    if (!query) return COMMANDS
    return COMMANDS.filter((c) => c.key.includes(query.toLowerCase()))
  }, [query])

  const allItems = useMemo(() => {
    const items: { type: string; label: string; desc?: string; action: () => void }[] = []
    const q = query.toLowerCase()
    if (!q || 'channels'.includes(q)) {
      filteredChannels.forEach((ch) => {
        items.push({
          type: 'channel',
          label: `# ${ch.name}`,
          desc: `${ch.unread > 0 ? `${ch.unread} unread` : ch.memberCount + ' members'}`,
          action: () => { setActiveChannel(ch); setActiveView('chat'); setCommandPaletteOpen(false) },
        })
      })
    }
    if (!q || 'people'.includes(q)) {
      filteredPeople.forEach((u) => {
        items.push({
          type: 'person',
          label: `@ ${u.username}`,
          desc: `${u.status === 'online' ? '●' : u.status === 'away' ? '◑' : '○'} ${u.role}`,
          action: () => setCommandPaletteOpen(false),
        })
      })
    }
    if (!q || 'commands'.includes(q) || COMMANDS.some((c) => c.key.includes(q))) {
      filteredCommands.forEach((c) => {
        items.push({
          type: 'command',
          label: c.key,
          desc: c.desc,
          action: () => setCommandPaletteOpen(false),
        })
      })
    }
    if (!query || query.startsWith('create') || query.startsWith('new')) {
      items.push({
        type: 'nav',
        label: 'create channel',
        desc: 'new channel in workspace',
        action: () => { setCreateChannelOpen(true); setCommandPaletteOpen(false) },
      })
    }
    if (!query) {
      NAV_ITEMS.forEach((n) => {
        items.push({
          type: 'nav',
          label: n.key,
          desc: n.desc,
          action: () => {
            if (n.key === 'admin panel') setActiveView('admin')
            if (n.key === 'settings') setActiveView('settings')
            setCommandPaletteOpen(false)
          },
        })
      })
    }
    return items
  }, [query, filteredChannels, filteredPeople, filteredCommands, setActiveChannel, setActiveView, setCommandPaletteOpen, setCreateChannelOpen, channels])

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('')
      setSelectedIdx(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [commandPaletteOpen])

  useEffect(() => {
    setSelectedIdx(0)
  }, [query])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx((i) => Math.min(i + 1, allItems.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx((i) => Math.max(i - 1, 0)) }
    if (e.key === 'Enter' && allItems[selectedIdx]) {
      allItems[selectedIdx].action()
    }
    if (e.key === 'Escape') setCommandPaletteOpen(false)
  }

  if (!commandPaletteOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      style={{ background: 'rgba(0,6,0,0.88)', backdropFilter: 'blur(1px)' }}
      onClick={() => setCommandPaletteOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.12 }}
        className="w-[500px] bg-bg2 border border-border3 rounded shadow-lg"
        style={{ boxShadow: '0 0 40px rgba(0,80,0,0.2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
          <span className="text-p0 text-[11px]">›</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-white text-[11px] outline-none placeholder-dimmer"
            placeholder="Search channels, people, commands..."
          />
          <span className="text-p5 text-[8px]">esc</span>
        </div>
        <div className="max-h-[400px] overflow-y-auto">
          {allItems.length === 0 && (
            <div className="p-4 text-p5 text-[10px] text-center">No results found</div>
          )}
          {allItems.map((item, i) => (
            <div
              key={`${item.type}-${item.label}-${i}`}
              onClick={item.action}
              className={`flex items-center gap-2 px-3 py-1.5 cursor-pointer ${
                i === selectedIdx ? 'bg-bg4 border-l-2 border-p2' : ''
              } transition-colors`}
            >
              <span className={`text-[10px] ${
                item.type === 'channel' ? 'text-p1' : item.type === 'person' ? 'text-p0' : item.type === 'command' ? 'text-amber' : 'text-cyan'
              }`}>
                {item.type === 'channel' ? '#' : item.type === 'person' ? '@' : item.type === 'command' ? '/' : '⬡'}
              </span>
              <span className="text-white text-[10px] flex-1">{item.label}</span>
              {item.desc && <span className="text-p5 text-[8px]">{item.desc}</span>}
            </div>
          ))}
        </div>
        <div className="px-3 py-1.5 border-t border-border text-p5 text-[8px] flex items-center gap-3">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span>esc close</span>
          <span className="ml-auto">ctrl+k anywhere</span>
        </div>
      </motion.div>
    </motion.div>
  )
}
