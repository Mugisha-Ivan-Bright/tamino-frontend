import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'
import { usePermission } from '../../hooks/usePermission'
import type { Channel } from '../../types'

type SortMode = 'most-active' | 'most-members' | 'newest' | 'alpha'
type FilterTab = 'all' | 'joined' | 'unjoined' | 'archived'

export function ChannelBrowser() {
  const browseChannelsOpen = useStore((s) => s.browseChannelsOpen)
  const setBrowseChannelsOpen = useStore((s) => s.setBrowseChannelsOpen)
  const channels = useStore((s) => s.channels)
  const channelMemberships = useStore((s) => s.channelMemberships)
  const currentUser = useStore((s) => s.currentUser)
  const setActiveChannel = useStore((s) => s.setActiveChannel)
  const joinChannel = useStore((s) => s.joinChannel)
  const setCreateChannelOpen = useStore((s) => s.setCreateChannelOpen)

  const canCreate = usePermission('create_public_channel')

  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortMode>('most-active')
  const [filter, setFilter] = useState<FilterTab>('all')
  const [focusIdx, setFocusIdx] = useState(0)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  const userId = currentUser?.id || ''

  const isMember = useCallback(
    (chId: string) => channelMemberships.some((m) => m.channelId === chId && m.userId === userId),
    [channelMemberships, userId],
  )

  const filtered = useMemo(() => {
    let list = channels.filter((ch) => !ch.deleted && ch.visibility !== 'private')

    if (filter === 'joined') list = list.filter((ch) => isMember(ch.id))
    else if (filter === 'unjoined') list = list.filter((ch) => !isMember(ch.id) && !ch.archived)
    else if (filter === 'archived') list = list.filter((ch) => ch.archived)

    if (search) {
      const q = search.toLowerCase()
      list = list.filter((ch) => ch.name.includes(q) || ch.description.toLowerCase().includes(q))
    }

    const sorted = [...list]
    if (sort === 'most-members') sorted.sort((a, b) => b.memberCount - a.memberCount)
    else if (sort === 'newest') sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    else if (sort === 'alpha') sorted.sort((a, b) => a.name.localeCompare(b.name))
    else sorted.sort((a, b) => (b.unread || 0) - (a.unread || 0))

    return sorted
  }, [channels, filter, search, sort, isMember])

  const handleJoin = useCallback(
    (ch: Channel) => {
      if (!currentUser) return
      if (ch.requireMembershipApproval) {
        useStore.getState().addMessage(ch.id, {
          id: `sys_join_req_${Date.now()}`,
          channelId: ch.id,
          userId: 'system',
          username: 'system',
          userRole: 'bot',
          body: `§ ${currentUser.username} requested to join — awaiting approval`,
          timestamp: new Date().toISOString(),
          system: true,
        })
        useStore.getState().setFlashMessage(`join request sent for #${ch.name}`)
        return
      }
      joinChannel(ch.id)
      setActiveChannel(ch)
      setBrowseChannelsOpen(false)
    },
    [currentUser, joinChannel, setActiveChannel, setBrowseChannelsOpen],
  )

  useEffect(() => {
    if (!browseChannelsOpen) return
    setFocusIdx(0)
    setSearch('')
    setFilter('all')
    setSort('most-active')
  }, [browseChannelsOpen])

  useEffect(() => {
    if (!browseChannelsOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setBrowseChannelsOpen(false)
        return
      }
      if (filtered.length === 0) return
      const down = e.key === 'ArrowDown' || e.key === 'j'
      const up = e.key === 'ArrowUp' || e.key === 'k'
      if (down) {
        e.preventDefault()
        setFocusIdx((prev) => Math.min(prev + 1, filtered.length - 1))
        return
      }
      if (up) {
        e.preventDefault()
        setFocusIdx((prev) => Math.max(prev - 1, 0))
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        const ch = filtered[focusIdx]
        if (!ch) return
        if (isMember(ch.id)) {
          setActiveChannel(ch)
          setBrowseChannelsOpen(false)
        } else {
          handleJoin(ch)
        }
        return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [browseChannelsOpen, filtered, focusIdx, isMember, handleJoin, setActiveChannel, setBrowseChannelsOpen])

  useEffect(() => {
    itemRefs.current[focusIdx]?.scrollIntoView({ block: 'nearest' })
  }, [focusIdx])

  if (!browseChannelsOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh]"
      style={{ background: 'rgba(0,6,0,0.88)' }}
      onClick={() => setBrowseChannelsOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
        className="w-[600px] bg-bg2 border border-border3 rounded shadow-lg max-h-[70vh] flex flex-col"
        style={{ boxShadow: '0 0 40px rgba(0,80,0,0.2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 py-2 border-b border-border flex items-center gap-2">
          <span className="text-p0 text-[11px]">#</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-white text-[11px] outline-none placeholder-dimmer"
            placeholder="browse channels..."
            autoFocus
          />
          <span className="text-p5 text-[8px]">{filtered.length} channels</span>
        </div>

        <div className="flex items-center gap-1 px-3 py-1.5 border-b border-border flex-wrap">
          {(['all', 'joined', 'unjoined', 'archived'] as FilterTab[]).map((t) => (
            <button key={t} onClick={() => setFilter(t)}
              className={`text-[8px] px-1.5 py-0.5 rounded ${filter === t ? 'bg-p6 text-p1' : 'text-p5 hover:text-p4'}`}>
              {t}
            </button>
          ))}
          <span className="text-p5 text-[8px] mx-1">|</span>
          {(['most-active', 'most-members', 'newest', 'alpha'] as SortMode[]).map((s) => (
            <button key={s} onClick={() => setSort(s)}
              className={`text-[8px] px-1.5 py-0.5 rounded ${sort === s ? 'bg-p6 text-p1' : 'text-p5 hover:text-p4'}`}>
              {s === 'most-active' ? 'by activity' : s === 'most-members' ? 'by members' : s === 'newest' ? 'newest' : 'a-z'}
            </button>
          ))}
          {canCreate && (
            <>
              <span className="text-p5 text-[8px] mx-1">|</span>
              <button onClick={() => { setBrowseChannelsOpen(false); setCreateChannelOpen(true) }}
                className="text-[8px] px-1.5 py-0.5 text-p4 hover:text-p1">+ new</button>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 && (
            <div className="p-4 text-p5 text-[10px] text-center">no channels found</div>
          )}
          {filtered.map((ch, i) => {
            const joined = isMember(ch.id)
            return (
              <div key={ch.id}
                ref={(el) => { itemRefs.current[i] = el }}
                className={'flex items-center gap-2 px-3 py-1.5 cursor-pointer border-b border-border transition-colors ' + (i === focusIdx ? 'bg-faint' : 'hover:bg-faint')}
                onClick={() => { if (joined) { setActiveChannel(ch); setBrowseChannelsOpen(false) } else { handleJoin(ch) } }}
              >
                <span className="text-p4 text-[10px]">{ch.visibility === 'private' ? '§' : '#'}</span>
                <span className="text-white text-[10px] flex-1">{ch.name}</span>
                <span className="text-p5 text-[8px]">{ch.memberCount} members</span>
                <span className="text-dim text-[8px] max-w-[200px] truncate">{ch.description}</span>
                {ch.archived && <span className="text-amber text-[8px]">archived</span>}
                {joined ? (
                  <span className="text-p2 text-[8px]">joined</span>
                ) : (
                  <span className="text-p4 text-[8px] border border-border2 px-1 rounded hover:border-p4">+ join</span>
                )}
              </div>
            )
          })}
        </div>

        <div className="px-3 py-1.5 border-t border-border text-p5 text-[8px]">
          j/k or ↑↓ navigate · enter join/select · esc close
        </div>
      </motion.div>
    </motion.div>
  )
}
