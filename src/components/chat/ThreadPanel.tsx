import { useState, useEffect, useRef, useCallback } from 'react'
import { useStore } from '../../store'
import { renderBody } from '../../utils/markdown'
import type { Message } from '../../types'

let replyCounter = 30000

const SIMULATED_THREAD_REPLIES: Record<string, string[]> = {
  'kai.morgan': [
    'agreed, lets go with this approach',
    'can you add tests for the edge cases?',
    'this looks good to merge',
    'nice find. been hunting this for days',
    'lets discuss in the next sync',
  ],
  'zara.osei': [
    'i think we should benchmark this first',
    'good thinking. added a comment on the PR',
    'lets take this to the arch meeting',
    'consistent with what we discussed last week',
    'mind if i refactor the surrounding code too?',
  ],
  'luca.ferrari': [
    'this is the right call',
    'docs updated to reflect this change',
    'clean solution. lgtm',
    'should we add a warning in the logs?',
    'i had the same thought',
  ],
  'nova.patel': [
    'thanks for explaining that',
    'makes total sense now',
    'ill update my PR accordingly',
    'great catch. didnt see that',
  ],
}

function getRandomReply(username: string): string {
  const pool = SIMULATED_THREAD_REPLIES[username]
  if (!pool) return '👍'
  return pool[Math.floor(Math.random() * pool.length)]
}

function formatTime(ts: string) {
  const d = new Date(ts)
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function formatRelativeTime(ts: number) {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function ThreadPanel() {
  const activeThread = useStore((s) => s.activeThread)
  const activeChannel = useStore((s) => s.activeChannel)
  const activeDM = useStore((s) => s.activeDM)
  const currentUser = useStore((s) => s.currentUser)
  const addReply = useStore((s) => s.addReply)
  const setRightPanel = useStore((s) => s.setRightPanel)
  const setActiveThread = useStore((s) => s.setActiveThread)
  const setMode = useStore((s) => s.setMode)
  const [replyText, setReplyText] = useState('')
  const [simTyping, setSimTyping] = useState<string | null>(null)
  const replyInputRef = useRef<HTMLTextAreaElement>(null)
  const simTimerRef = useRef<number | null>(null)
  const typingTimerRef = useRef<number | null>(null)

  if (!activeThread) return null

  const channelId = activeChannel?.id || activeDM?.id || activeThread.channelId
  const channelName = activeChannel ? `# ${activeChannel.name}` : activeDM ? `@ ${activeDM.with}` : ''
  const thread = activeThread.thread
  const replies = thread?.replies || []
  const replyCount = thread?.replyCount || 0
  const lastReplyAt = thread?.lastReplyAt || 0

  const scheduleSimulatedReply = useCallback(() => {
    if (simTimerRef.current) clearTimeout(simTimerRef.current)
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    const delay = 3000 + Math.random() * 7000
    const typingDelay = 1500 + Math.random() * 1500
    const participants = thread?.participants.filter((p) => p !== currentUser?.username) || []
    if (participants.length === 0) return
    const replier = participants[Math.floor(Math.random() * participants.length)]

    typingTimerRef.current = window.setTimeout(() => {
      setSimTyping(replier)
    }, typingDelay)

    simTimerRef.current = window.setTimeout(() => {
      setSimTyping(null)
      const body = getRandomReply(replier)
      const replyMsg: Message = {
        id: `thread_reply_sim_${replyCounter++}`,
        channelId,
        body,
        author: { id: '', username: replier, role: 'member', status: '' },
        createdAt: new Date().toISOString(),
        editedAt: null,
        deleted: false,
        replyCount: 0,
        lastReplyAt: null,
        reactions: [],
        isMine: false,
      }
      addReply(channelId, activeThread.id, replyMsg)
    }, delay)
  }, [activeThread?.id, channelId, thread?.participants, currentUser?.username, addReply])

  useEffect(() => {
    scheduleSimulatedReply()
    return () => {
      if (simTimerRef.current) clearTimeout(simTimerRef.current)
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    }
  }, [replyCount])

  const handleSendReply = useCallback(() => {
    const body = replyText.trim()
    if (!body || !currentUser) return
    const replyMsg: Message = {
      id: `thread_reply_${replyCounter++}`,
      channelId,
      body,
      author: { id: currentUser.id, username: currentUser.username, role: currentUser.role, status: currentUser.status || 'online' },
      createdAt: new Date().toISOString(),
      editedAt: null,
      deleted: false,
      replyCount: 0,
      lastReplyAt: null,
      reactions: [],
      isMine: true,
    }
    addReply(channelId, activeThread.id, replyMsg)
    setReplyText('')
    scheduleSimulatedReply()
  }, [replyText, currentUser, channelId, activeThread?.id, addReply, scheduleSimulatedReply])

  const handleReplyKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendReply()
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      setMode('NORMAL')
      replyInputRef.current?.blur()
    }
  }

  const handleClose = () => {
    setRightPanel(null)
    setActiveThread(null)
  }

  const authorColor = (role: string) =>
    role === 'admin' ? 'text-amber' : role === 'bot' ? 'text-cyan' : 'text-p0'

  return (
    <div className="w-[240px] bg-bg border-l border-border shrink-0 overflow-hidden flex flex-col">
      <div className="p-2 border-b border-border">
        <div className="flex items-center justify-between">
          <span className="text-p0 text-[10px] font-bold uppercase tracking-wider">THREAD</span>
          <button onClick={handleClose} className="text-p4 hover:text-p2 text-[10px]">×</button>
        </div>
        <div className="text-p5 text-[8px] mt-0.5 cursor-pointer hover:text-p4" onClick={handleClose}>
          in {channelName}
        </div>
      </div>

      <div className="bg-bg3 border-b border-border p-2">
        <div className="flex items-baseline gap-2">
          <span className={`text-[10px] font-bold ${authorColor(activeThread.author.role)}`}>
            {activeThread.author.username}
          </span>
          <span className="text-dimmer text-[9px]">{formatTime(activeThread.createdAt)}</span>
        </div>
        <div className="text-white text-[11px] leading-[1.65] mt-0.5">
          {renderBody(activeThread.body)}
        </div>
        {activeThread.reactions && activeThread.reactions.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {activeThread.reactions.map((r, i) => (
              <span key={i} className={`text-[9px] px-1 py-0.5 rounded border ${r.mine ? 'bg-p6 border-p4 text-p1' : 'bg-transparent border-transparent text-p4'}`}>
                [{r.code} {r.count}]
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="text-p5 text-[9px] px-2 py-1 border-b border-border">
        {replyCount > 0 ? `${replyCount} replies · last reply ${lastReplyAt ? formatRelativeTime(lastReplyAt) : ''}` : 'no replies yet'}
      </div>

      <div className="flex-1 overflow-y-auto">
        {replies.length === 0 ? (
          <div className="flex items-center justify-center h-full text-p5 text-[10px]">
            be the first to reply.
          </div>
        ) : (
          replies.map((reply) => (
            <div key={reply.id} className="p-2 border-b border-border hover:bg-faint">
              <div className="flex items-baseline gap-2">
                <span className={`text-[10px] font-bold ${authorColor(reply.author.role)}`}>
                  {reply.author.username === 'you' ? 'you' : reply.author.username}
                </span>
                <span className="text-dimmer text-[9px]">{formatTime(reply.createdAt)}</span>
              </div>
              <div className="text-white text-[11px] leading-[1.65] mt-0.5">
                {renderBody(reply.body)}
              </div>
            </div>
          ))
        )}
        {simTyping && (
          <div className="text-p4 italic text-[10px] px-2 py-1">
            {simTyping} is typing<span className="animate-blink">▋</span>
          </div>
        )}
      </div>

      <div className="border-t border-border p-2">
        <textarea
          ref={replyInputRef}
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          onKeyDown={handleReplyKeyDown}
          onFocus={() => setMode('INSERT')}
          placeholder="reply in thread..."
          className="w-full bg-bg3 text-white text-[11px] p-2 outline-none resize-none border border-border2 rounded placeholder-dimmer h-[40px]"
        />
        <div className="flex items-center justify-between mt-1">
          <span className="text-p5 text-[8px]">↵ send · shift+↵ newline</span>
          <button
            onClick={handleSendReply}
            disabled={!replyText.trim()}
            className="text-[9px] px-2 py-0.5 border border-p5 text-p3 hover:border-p3 disabled:opacity-30"
          >
            send [↵]
          </button>
        </div>
      </div>
    </div>
  )
}
