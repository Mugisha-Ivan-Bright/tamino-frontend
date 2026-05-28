import { useEffect, useRef } from 'react'
import { useStore } from '../../store'
import { Message } from './Message'

function groupByDate(messages: any[]) {
  const groups: { date: string; messages: any[] }[] = []
  for (const msg of messages) {
    const dateKey = new Date(msg.createdAt).toDateString()
    const last = groups[groups.length - 1]
    if (last && last.date === dateKey) {
      last.messages.push(msg)
    } else {
      groups.push({ date: dateKey, messages: [msg] })
    }
  }
  return groups
}

function shouldShowAuthor(msg: any, prevMsg: any | null): boolean {
  if (!prevMsg) return true
  if (msg.author.username !== prevMsg.author.username) return true
  const timeDiff = new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime()
  return timeDiff > 300000
}

export function MessageList() {
  const messages = useStore((s) => s.messages)
  const activeChannel = useStore((s) => s.activeChannel)
  const activeDM = useStore((s) => s.activeDM)
  const focusedMessageIdx = useStore((s) => s.focusedMessageIdx)
  const bottomRef = useRef<HTMLDivElement>(null)

  const currentMessages = activeChannel
    ? messages[activeChannel.id] || []
    : activeDM
      ? messages[activeDM.id] || []
      : []

  const dateGroups = groupByDate(currentMessages)
  const isDM = !!activeDM

  useEffect(() => {
    if (focusedMessageIdx < 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [currentMessages.length, focusedMessageIdx])

  return (
    <div className="flex-1 overflow-y-auto">
      {dateGroups.map((group) => (
        <div key={group.date}>
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="flex-1 h-[1px] bg-border" />
            <span className="text-p5 text-[9px] tracking-widest">{group.date}</span>
            <div className="flex-1 h-[1px] bg-border" />
          </div>
          {group.messages.map((msg, idx) => {
            const globalIdx = currentMessages.indexOf(msg)
            const prevMsg = idx > 0 ? group.messages[idx - 1] : null
            const showAuthor = !isDM || shouldShowAuthor(msg, prevMsg)
            return (
              <Message
                key={msg.id}
                message={msg}
                isFocused={focusedMessageIdx === globalIdx}
                messageIdx={globalIdx}
                showAuthor={showAuthor}
              />
            )
          })}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
