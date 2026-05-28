import { useStore } from '../../store'
import { renderBody } from '../../utils/markdown'
import type { Message as MessageType } from '../../types'

function formatTime(ts: string) {
  const d = new Date(ts)
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function formatRelativeTime(ts: number | string) {
  const t = typeof ts === 'string' ? new Date(ts).getTime() : ts
  const diff = Date.now() - t
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

interface MessageProps {
  message: MessageType
  isFocused: boolean
  messageIdx: number
  showAuthor?: boolean
}

export function Message({ message, isFocused, showAuthor = true }: MessageProps) {
  const setRightPanel = useStore((s) => s.setRightPanel)
  const setActiveThread = useStore((s) => s.setActiveThread)
  const setProfilePopoverUser = useStore((s) => s.setProfilePopoverUser)
  const activeThread = useStore((s) => s.activeThread)

  const isSystem = message.system
  const isActiveThread = activeThread?.id === message.id

  const authorColor = message.author.role === 'admin' ? 'text-amber' : message.author.role === 'bot' ? 'text-cyan' : 'text-p0'

  if (isSystem) {
    return (
      <div className="text-dimmer italic text-[10px] leading-5 px-2">
        <span className="text-border3 mr-1">│</span>
        {renderBody(message.body, (u) => setProfilePopoverUser(u))}
      </div>
    )
  }

  const handleOpenThread = () => {
    setActiveThread(message)
    setRightPanel('thread')
  }

  const threadCount = message.thread?.replyCount || message.replyCount || 0
  const threadLastReply = message.thread?.lastReplyAt
    ? formatRelativeTime(message.thread.lastReplyAt)
    : message.lastReplyAt
      ? formatRelativeTime(message.lastReplyAt)
      : ''
  const participants = message.thread?.participants || []
  const displayedParticipants = participants.slice(0, 2)
  const extraCount = participants.length - 2

  return (
    <div
      className={`group py-0.5 px-2 border-l-2 transition-colors ${
        isFocused ? 'bg-faint border-l-p3' : isActiveThread ? 'bg-faint border-l-p2' : 'border-l-transparent hover:bg-faint hover:border-l-border3'
      }`}
    >
      <div className="flex items-baseline gap-2">
        {showAuthor ? (
          <>
            <span
              className={`text-[10px] font-bold cursor-pointer ${authorColor} hover:underline`}
              onClick={() => setProfilePopoverUser(message.author.username)}
            >
              {message.author.username === 'you' ? 'you' : message.author.username}
            </span>
            {message.author.role === 'admin' && <span className="text-amber-dim text-[8px]">[admin]</span>}
            {message.author.role === 'bot' && <span className="text-cyan-dim text-[8px]">[app]</span>}
          </>
        ) : (
          <span className="w-0" />
        )}
        <span className={`text-dimmer text-[9px] ${showAuthor ? 'ml-auto' : ''} ${!showAuthor ? 'opacity-0 group-hover:opacity-100 transition-opacity' : ''}`}>{formatTime(message.createdAt)}</span>
        {message.editedAt && <span className="text-p5 text-[8px]">(edited)</span>}
      </div>
      <div className="text-white text-[11px] leading-[1.65] mt-0.5">
        {renderBody(message.body, (u) => setProfilePopoverUser(u))}
      </div>
      {message.reactions && message.reactions.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {message.reactions.map((r, i) => (
            <span
              key={i}
              className={`text-[9px] px-1 py-0.5 rounded border cursor-pointer ${
                r.mine
                  ? 'bg-p6 border-p4 text-p1'
                  : 'bg-transparent border-transparent text-p4 hover:border-p4'
              }`}
            >
              [{r.code} {r.count}]
            </span>
          ))}
        </div>
      )}
      {threadCount > 0 && (
        <div
          className={`text-[9px] mt-0.5 cursor-pointer transition-colors ${
            isActiveThread ? 'text-p2' : 'text-p4 hover:text-p2'
          }`}
          onClick={handleOpenThread}
        >
          {isActiveThread ? (
            <>↳ thread open ←</>
          ) : (
            <>↳ {threadCount} replies{participants.length > 0 && ` · ${displayedParticipants.join(', ')}${extraCount > 0 ? ` + ${extraCount} more` : ''}`} · last reply {threadLastReply} →</>
          )}
        </div>
      )}
      {isFocused && (
        <div className="text-p5 text-[8px] text-right mt-0.5">
          [ focused · j/k · r react · t thread · e edit · dd delete ]
        </div>
      )}
    </div>
  )
}
