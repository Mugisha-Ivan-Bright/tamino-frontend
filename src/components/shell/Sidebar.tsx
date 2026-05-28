import { useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../../store'
import type { Channel } from '../../types'

function PresenceDot({ status }: { status: 'online' | 'away' | 'offline' }) {
  if (status === 'online') return <span className="w-2 h-2 rounded-full bg-p2 inline-block" />
  if (status === 'away') return <span className="w-2 h-2 rounded-full bg-amber inline-block" />
  return <span className="w-2 h-2 rounded-full inline-block" style={{ background: 'var(--bg5)', border: '1px solid var(--border3)' }} />
}

function focusItem(items: (HTMLDivElement | null)[], idx: number) {
  const i = Math.max(0, Math.min(idx, items.length - 1))
  items[i]?.focus()
  return i
}

function ChannelItem({ channel, itemRefs, idx }: { channel: Channel; itemRefs: React.MutableRefObject<(HTMLDivElement | null)[]>; idx: number }) {
  const navigate = useNavigate()
  const activeChannel = useStore((s) => s.activeChannel)
  const setActiveChannel = useStore((s) => s.setActiveChannel)
  const markChannelRead = useStore((s) => s.markChannelRead)
  const isActive = activeChannel?.id === channel.id

  const handleClick = () => {
    setActiveChannel(channel)
    markChannelRead(channel.id)
    navigate('/app')
  }

  let style = 'text-dim'
  if (isActive) style = 'text-p0 bg-faint border-l-2 border-p1'
  else if (channel.mentions > 0) style = 'text-amber'
  else if (channel.unread > 0) style = 'text-white font-medium'

  return (
    <div
      ref={(el) => { itemRefs.current[idx] = el }}
      onClick={handleClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick() }}
      tabIndex={isActive ? 0 : -1}
      role="button"
      aria-label={'Channel #' + channel.name + (channel.unread > 0 ? ', ' + channel.unread + ' unread' : '')}
      data-sidebar-item="true"
      className={'flex items-center gap-1 px-2 py-0.5 cursor-pointer outline-none ' + style + ' hover:bg-bg4 hover:text-p2 transition-colors' + (channel.muted ? ' opacity-45' : '') + (isActive ? ' pl-[6px]' : '')}
    >
      <span className="text-p4 text-[10px]">#</span>
      <span className="text-[10px] flex-1 truncate">{channel.name}</span>
      {channel.unread > 0 && !channel.mentions && (
        <span className="text-[8px] bg-p5 text-white px-1 rounded leading-3">{channel.unread}</span>
      )}
      {channel.mentions > 0 && (
        <span className="text-[8px] bg-amber-dim text-amber px-1 rounded leading-3">@{channel.mentions}</span>
      )}
    </div>
  )
}

function DMItem({ dm, itemRefs, idx }: { dm: { id: string; with: string; status: string; unread: number }; itemRefs: React.MutableRefObject<(HTMLDivElement | null)[]>; idx: number }) {
  const navigate = useNavigate()
  const activeDM = useStore((s) => s.activeDM)
  const setActiveDM = useStore((s) => s.setActiveDM)
  const markDMRead = useStore((s) => s.markDMRead)
  const setMode = useStore((s) => s.setMode)
  const isActive = activeDM?.id === dm.id
  const isBot = dm.with === 'deploybot'

  const handleClick = () => {
    setActiveDM(dm as any)
    markDMRead(dm.id)
    setMode('NORMAL')
    navigate('/app/dm/' + dm.id)
  }

  return (
    <div
      ref={(el) => { itemRefs.current[idx] = el }}
      onClick={handleClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick() }}
      tabIndex={isActive ? 0 : -1}
      role="button"
      aria-label={'DM with ' + dm.with}
      data-sidebar-item="true"
      className={'flex items-center gap-1.5 px-2 py-0.5 cursor-pointer outline-none ' + (isActive ? 'text-p0 bg-faint border-l-2 border-p1 pl-[6px]' : 'text-dim hover:bg-bg4 hover:text-p2') + ' transition-colors'}
    >
      <PresenceDot status={dm.status as any} />
      <span className={'text-[10px] flex-1 truncate' + (isBot ? ' text-cyan' : '')}>{dm.with}</span>
      {isBot && (
        <span className="text-[7px] bg-cyan-dim text-cyan px-0.5 rounded leading-3">bot</span>
      )}
      {dm.unread > 0 && (
        <span className="text-[8px] bg-p5 text-white px-1 rounded leading-3">{dm.unread}</span>
      )}
    </div>
  )
}

export function Sidebar() {
  const navigate = useNavigate()
  const workspace = useStore((s) => s.workspace)
  const channels = useStore((s) => s.channels)
  const dms = useStore((s) => s.dms)
  const currentUser = useStore((s) => s.currentUser)
  const activeView = useStore((s) => s.activeView)
  const setActiveView = useStore((s) => s.setActiveView)
  const setActiveDM = useStore((s) => s.setActiveDM)
  const setCreateChannelOpen = useStore((s) => s.setCreateChannelOpen)

  const channelRefs = useRef<(HTMLDivElement | null)[]>([])
  const dmRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const el = document.querySelector('[data-sidebar]') as HTMLElement | null
    if (!el) return
    const handler = (e: Event) => {
      const ke = e as KeyboardEvent
      if (!el.contains(ke.target as Node)) return
      const active = document.activeElement as HTMLDivElement | null
      if (!active) return
      const chIdx = channelRefs.current.indexOf(active)
      const dmIdx = dmRefs.current.indexOf(active)
      const section = chIdx >= 0 ? 'channels' : dmIdx >= 0 ? 'dms' : null
      if (!section) return

      const items = section === 'channels' ? channelRefs.current : dmRefs.current
      const otherItems = section === 'channels' ? dmRefs.current : channelRefs.current
      const otherLen = section === 'channels' ? dms.length : channels.length
      const idx = section === 'channels' ? chIdx : dmIdx
      const len = section === 'channels' ? channels.length : dms.length

      const key = ke.key
      const isDown = key === 'j' || key === 'ArrowDown'
      const isUp = key === 'k' || key === 'ArrowUp'

      if (isDown) {
        ke.preventDefault(); ke.stopPropagation()
        if (idx >= len - 1 && otherLen > 0) {
          focusItem(otherItems, 0)
        } else {
          focusItem(items, idx + 1)
        }
      } else if (isUp) {
        ke.preventDefault(); ke.stopPropagation()
        if (idx <= 0 && otherLen > 0) {
          focusItem(otherItems, otherLen - 1)
        } else {
          focusItem(items, idx - 1)
        }
      } else if (key === 'Home') {
        ke.preventDefault(); ke.stopPropagation()
        focusItem(items, 0)
      } else if (key === 'End') {
        ke.preventDefault(); ke.stopPropagation()
        focusItem(items, len - 1)
      }
    }
    el.addEventListener('keydown', handler as EventListener)
    return () => el.removeEventListener('keydown', handler as EventListener)
  }, [channels.length, dms.length])

  const handleQuickNav = (view: 'activity' | 'dms') => {
    setActiveView(view)
    if (view === 'dms' && dms.length > 0) {
      setActiveDM(dms[0] as any)
      navigate('/app/dm/' + dms[0].id)
    }
  }

  const notificationCount = channels.reduce((sum, ch) => sum + ch.unread, 0)
  const mentionCount = channels.reduce((sum, ch) => sum + ch.mentions, 0)
  const unreadDMs = dms.reduce((s, d) => s + d.unread, 0)

  const quickNavItems = [
    { id: 'activity', icon: '[*]', label: 'activity', badge: notificationCount > 0 ? String(notificationCount) : null, badgeClass: 'bg-amber-dim text-amber', action: () => handleQuickNav('activity') },
    { id: 'dms', icon: '[>]', label: 'dms', badge: unreadDMs > 0 ? String(unreadDMs) : null, badgeClass: 'bg-p5 text-white', action: () => handleQuickNav('dms') },
  ]

  return (
    <div data-sidebar="true" className="w-[210px] bg-bg border-r border-border flex flex-col shrink-0 overflow-hidden">
      <div className="px-3 py-2 border-b border-border">
        <div className="text-p1 text-[11px] font-bold">{workspace?.name ?? '...'}</div>
        <div className="text-p4 text-[8px]">{workspace?.memberCount ?? 0} members - {workspace?.plan ?? '...'}</div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-2 py-1 space-y-0.5">
          {quickNavItems.map((item) => (
            <div
              key={item.id}
              tabIndex={0}
              role="button"
              aria-label={item.label}
              onClick={item.action}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') { item.action(); return }
                const down = e.key === 'ArrowDown' || e.key === 'j'
                const up = e.key === 'ArrowUp' || e.key === 'k'
                if (down || up) {
                  e.preventDefault()
                  const i = quickNavItems.indexOf(item)
                  const next = quickNavItems[i + (down ? 1 : -1)]
                  if (next) {
                    const el = document.querySelector('[data-quicknav="' + next.id + '"]') as HTMLDivElement
                    el?.focus()
                  }
                }
              }}
              data-quicknav={item.id}
              className={'flex items-center gap-1.5 px-2 py-0.5 cursor-pointer outline-none ' + (activeView === item.id ? 'text-p0 bg-faint border-l-2 border-p1 pl-[6px]' : 'text-dim hover:bg-bg4 hover:text-p2') + ' transition-colors'}
            >
              <span className="text-[10px]">{item.icon}</span>
              <span className="text-[10px] flex-1">{item.label}</span>
              {item.badge && <span className={'text-[8px] px-1 rounded leading-3 ' + item.badgeClass}>{item.badge}</span>}
            </div>
          ))}
          <div className="flex items-center gap-1.5 px-2 py-0.5 text-dim cursor-default">
            <span className="text-[10px]">[+]</span>
            <span className="text-[10px]">saved</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 text-dim cursor-default">
            <span className="text-[10px]">[~]</span>
            <span className="text-[10px]">later</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 text-dim cursor-default">
            <span className="text-[10px]">[@]</span>
            <span className="text-[10px] flex-1">mentions</span>
            {mentionCount > 0 && <span className="text-[8px] bg-red-dim text-red px-1 rounded leading-3">@{mentionCount}</span>}
          </div>
        </div>

        <div className="border-t border-border mt-1 pt-1">
          <div className="flex items-center justify-between px-3 py-1">
            <span className="text-p4 text-[9px] font-medium">CHANNELS</span>
            <span className="text-p5 cursor-pointer hover:text-p2 text-[10px]" onClick={() => setCreateChannelOpen(true)} tabIndex={0} role="button" aria-label="Create channel" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setCreateChannelOpen(true) }}>+</span>
          </div>
          <div className="px-1">
            {channels.map((ch, i) => (
              <ChannelItem key={ch.id} channel={ch} itemRefs={channelRefs} idx={i} />
            ))}
          </div>
          <div className="px-3 py-0.5 text-p5 text-[9px] cursor-pointer hover:text-p4" onClick={() => setActiveView('admin')} tabIndex={0} role="button" aria-label="Browse all channels" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveView('admin') }}>
            browse all channels
          </div>
        </div>

        <div className="border-t border-border mt-1 pt-1">
          <div className="flex items-center justify-between px-3 py-1">
            <span className="text-p4 text-[9px] font-medium">DIRECT MESSAGES</span>
          </div>
          <div className="px-1">
            {dms.map((dm, i) => (
              <DMItem key={dm.id} dm={dm} itemRefs={dmRefs} idx={i} />
            ))}
          </div>
        </div>

        <div className="border-t border-border mt-1 pt-1">
          <div className="px-3 py-1">
            <span className="text-p4 text-[9px] font-medium">APPS</span>
          </div>
          <div className="px-2 space-y-0.5">
            {['pagerduty', 'github', 'jira', 'datadog'].map((app) => (
              <div key={app} className="flex items-center gap-1.5 px-2 py-0.5 text-dim">
                <span className="text-p4 text-[10px]">diams</span>
                <span className="text-[10px]">{app}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-border px-3 py-1.5 flex items-center gap-2">
        <PresenceDot status={currentUser?.status || 'offline'} />
        <span className="text-dim text-[9px] font-medium flex-1 truncate">{currentUser?.username}</span>
        <span tabIndex={0} role="button" className="text-p5 text-[8px] cursor-pointer hover:text-p4 outline-none" onClick={() => setActiveView('settings')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveView('settings') }}>ghost</span>
      </div>
    </div>
  )
}
