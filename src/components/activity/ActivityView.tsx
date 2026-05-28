import { useState } from 'react'
import { useStore } from '../../store'
import type { ActivityItem } from '../../types'

const ACTIVITY_ITEMS: ActivityItem[] = []

const TABS = ['all', 'mentions', 'threads', 'reactions'] as const

export function ActivityView() {
  const [activeTab, setActiveTab] = useState('all')
  const setActiveChannel = useStore((s) => s.setActiveChannel)
  const setActiveView = useStore((s) => s.setActiveView)
  const channels = useStore((s) => s.channels)

  const filteredItems = ACTIVITY_ITEMS.filter((item) => {
    if (activeTab === 'all') return true
    return item.type === activeTab.slice(0, -1) // 'mentions' -> 'mention'
  })

  const handleClick = (item: typeof ACTIVITY_ITEMS[0]) => {
    const ch = channels.find((c) => c.id === item.channelId)
    if (ch) {
      setActiveChannel(ch)
      setActiveView('chat')
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="h-[34px] flex items-center px-3 border-b border-border shrink-0 gap-4">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`text-[9px] pb-0.5 cursor-pointer ${
              activeTab === tab ? 'text-p1 border-b-2 border-p2' : 'text-p5 hover:text-p4'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            onClick={() => handleClick(item)}
            className={`px-3 py-2 border-b border-border hover:bg-faint cursor-pointer ${
              !item.read ? 'border-l-2 border-l-p3' : ''
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-p4 text-[9px]">{item.channelName}</span>
              <span className="text-dimmer text-[8px] ml-auto">
                {new Date(item.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="text-white text-[10px] truncate mt-0.5">{item.preview}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
