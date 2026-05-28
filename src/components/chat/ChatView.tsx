import { useEffect } from 'react'
import { useStore } from '../../store'
import { MessageList } from './MessageList'
import { Composer } from './Composer'
import { RightPanel } from './RightPanel'
import { TypingIndicator } from './TypingIndicator'

export function ChatView() {
  const activeChannel = useStore((s) => s.activeChannel)
  const setRightPanel = useStore((s) => s.setRightPanel)
  const markChannelRead = useStore((s) => s.markChannelRead)
  const fetchMessages = useStore((s) => s.fetchMessages)

  useEffect(() => {
    if (activeChannel) {
      markChannelRead(activeChannel.id)
      fetchMessages(activeChannel.id)
    }
  }, [activeChannel?.id])

  if (!activeChannel) return null

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-[34px] flex items-center px-3 border-b border-border shrink-0 gap-2">
          <span className="text-p2 text-[11px]">#</span>
          <span className="text-p0 text-[11px] font-bold">{activeChannel.name}</span>
          <span className="text-dim text-[9px]">{activeChannel.memberCount} members · {activeChannel.description}</span>
          <div className="ml-auto flex items-center gap-1">
            {['members', 'thread', 'canvas'].map((p) => (
              <button
                key={p}
                onClick={() => setRightPanel(p as any)}
                className="text-p4 text-[9px] px-1.5 py-0.5 border border-border2 hover:border-p4 transition-colors"
                aria-label={p}
              >
                [{p}]
              </button>
            ))}
            <span className="text-p5 text-[9px]">[⌘k]</span>
          </div>
        </div>
        <div className="flex gap-3 px-3 py-1 border-b border-border">
          {['messages', 'canvas', 'files', 'workflows', 'pins'].map((tab) => (
            <span key={tab} className={`text-[9px] cursor-pointer pb-0.5 ${
              tab === 'messages' ? 'text-p1 border-b-2 border-p2' : 'text-p5 hover:text-p4'
            }`}>
              {tab}
            </span>
          ))}
        </div>
        <MessageList />
        <TypingIndicator />
        <Composer />
      </div>
      <RightPanel />
    </div>
  )
}
