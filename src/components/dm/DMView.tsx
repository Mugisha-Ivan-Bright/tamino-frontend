import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../../store'
import { MessageList } from '../chat/MessageList'
import { Composer } from '../chat/Composer'
import { RightPanel } from '../chat/RightPanel'
import { TypingIndicator } from '../chat/TypingIndicator'
import type { Message } from '../../types'

function formatFingerprint(fp: string) {
  const match = fp.match(/^SHA256:(.+)$/)
  if (!match) return fp
  const hash = match[1]
  return `SHA256:${hash.slice(0, 4)}…${hash.slice(-3)}`
}

function PresenceDot({ status }: { status: string }) {
  if (status === 'online') return <span className="w-2 h-2 rounded-full bg-p2 inline-block shrink-0" />
  if (status === 'away') return <span className="w-2 h-2 rounded-full bg-amber inline-block shrink-0" />
  return <span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ background: 'var(--bg5)', border: '1px solid var(--border3)' }} />
}

const SIMULATED_REPLIES: Record<string, string[]> = {
  'zara.osei': [
    'makes sense, let me know how it goes',
    'can you push that to a branch so i can review?',
    'good point. updated the PR with that change',
    'lgtm, ship it',
    'do we need to update the docs too?',
    'ill take a look after standup',
    'can we pair on this?',
    'the tests pass on my branch',
    'ill deploy to staging first',
    'mind if i refactor that module while im at it?',
    'added a comment with the benchmark results',
    'agree. lets flag it in the arch meeting',
    'this is exactly what i was thinking',
    'nice work!',
  ],
  'luca.ferrari': [
    'totally agree. consistency > cleverness',
    'ill open a separate PR for the cleanup',
    'let me check if theres a tailwind utility for that',
    'the tree-shaking should handle unused classes',
    'we could extract that into a shared hook',
    'good catch. fixing now',
    'the types look clean. nice',
    'should we add a storybook story for that?',
    'moved it to a composable — much better',
    'the bundle analyzer confirms saved 12kb',
    'i think we should deprecate the old approach',
    'tag me when the PR is up',
  ],
  'nova.patel': [
    'thanks for the tip!',
    'that makes sense. trying it now',
    'the docs were outdated. updating them',
    'do you have a minute to review my PR?',
    'great suggestion. deployed and working',
    'the terraform plan looks clean',
    'i set up the alert as you suggested',
    'mind if i shadow deploy this?',
    'the metrics look stable after the change',
    'ill add that to the runbook',
    'can i pair with you on this tomorrow?',
  ],
}

function getRandomReplies(username: string, count: number = 1): string[] {
  const pool = SIMULATED_REPLIES[username]
  if (!pool) return ['got it']
  const shuffled = [...pool].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

export function DMView() {
  const navigate = useNavigate()
  const activeDM = useStore((s) => s.activeDM)
  const currentUser = useStore((s) => s.currentUser)
  const messages = useStore((s) => s.messages)
  const addMessage = useStore((s) => s.addMessage)
  const setRightPanel = useStore((s) => s.setRightPanel)
  const setFlashMessage = useStore((s) => s.setFlashMessage)
  const setMode = useStore((s) => s.setMode)
  const [typingUsername, setTypingUsername] = useState<string | null>(null)
  const simTimerRef = useRef<number | null>(null)
  const typingTimerRef = useRef<number | null>(null)

  if (!activeDM || !currentUser) return null

  const dmMessages = messages[activeDM.id] || []
  const fingerprint = ''

  const handleClose = useCallback(() => {
    navigate('/app')
  }, [navigate])

  const handleProfile = useCallback(() => {
    setRightPanel('profile')
  }, [setRightPanel])

  const copyFingerprint = useCallback(() => {
    if (!fingerprint) return
    navigator.clipboard.writeText(fingerprint).then(() => {
      setFlashMessage('fingerprint copied')
    })
  }, [fingerprint, setFlashMessage])

  const scheduleSimulatedReply = useCallback(() => {
    if (simTimerRef.current) clearTimeout(simTimerRef.current)
    const delay = 2000 + Math.random() * 6000
    const typingDelay = 1500 + Math.random() * 1500

    typingTimerRef.current = window.setTimeout(() => {
      setTypingUsername(activeDM.with)
    }, typingDelay)

    simTimerRef.current = window.setTimeout(() => {
      setTypingUsername(null)
      const replies = getRandomReplies(activeDM.with, 1)
      const reply = replies[0]
      const msgId = `dm_sim_${Date.now()}`
      const replyMsg: Message = {
        id: msgId,
        channelId: activeDM.id,
        userId: '',
        username: activeDM.with,
        userRole: 'member',
        body: reply,
        timestamp: new Date().toISOString(),
      }
      addMessage(activeDM.id, replyMsg)
    }, delay)

    return () => {
      if (simTimerRef.current) clearTimeout(simTimerRef.current)
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    }
  }, [activeDM, addMessage])

  useEffect(() => {
    const msgs = messages[activeDM.id] || []
    if (msgs.length > 0) {
      const last = msgs[msgs.length - 1]
      if (last.username === currentUser.username) {
        scheduleSimulatedReply()
      }
    }
    return () => {
      if (simTimerRef.current) clearTimeout(simTimerRef.current)
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    }
  }, [activeDM.id, messages])

  useEffect(() => {
    setTypingUsername(null)
  }, [activeDM.id])

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-[34px] flex items-center px-3 border-b border-border shrink-0 bg-bg2">
          <div className="flex items-center gap-2 flex-1">
            <PresenceDot status={activeDM.status} />
            <span className="text-p0 text-[11px] font-bold">{activeDM.with}</span>
            <span className="text-border3 text-[9px]">│</span>
            {fingerprint && (
              <span
                onClick={copyFingerprint}
                className="text-p5 text-[8px] border border-border2 rounded px-1 py-0.5 font-mono bg-bg3 cursor-pointer hover:border-p4"
              >
                {formatFingerprint(fingerprint)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleProfile}
              className="text-p4 text-[9px] px-1.5 py-0.5 border border-border2 hover:border-p4 transition-colors"
            >
              [profile]
            </button>
            <button
              onClick={handleClose}
              className="text-p4 hover:text-p2 text-[10px] px-1"
            >
              ×
            </button>
          </div>
        </div>
        {dmMessages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
            <span className="text-p0 text-[11px] font-bold">● {activeDM.with}</span>
            <div className="w-full max-w-[200px] my-2">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-[1px] bg-border" />
                <span className="text-p5 text-[9px]">──────────────</span>
                <div className="flex-1 h-[1px] bg-border" />
              </div>
            </div>
            <div className="text-dim text-[10px] leading-relaxed">
              this is the beginning of your<br />
              direct message history with<br />
              {activeDM.with}.<br /><br />
              {fingerprint && <span className="text-p5 text-[9px]">fingerprint: {fingerprint}</span>}<br />
              <span className="text-p5 text-[9px]">member since: {activeDM.with}</span><br />
            </div>
            <button
              onClick={() => {
                setMode('INSERT')
                const composer = document.querySelector('.composer-textarea') as HTMLTextAreaElement
                if (composer) composer.focus()
              }}
              className="mt-3 text-p4 text-[9px] border border-border2 px-2 py-0.5 hover:border-p4"
            >
              [ send a message ]
            </button>
          </div>
        ) : (
          <MessageList />
        )}
        <TypingIndicator typingUsername={typingUsername} />
        <Composer />
      </div>
      <RightPanel />
    </div>
  )
}
