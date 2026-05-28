import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../../store'
import { renderBody } from '../../utils/markdown'

const DRAFT_KEY = 'tamino-drafts'

const REACTION_CODES = ['+1', '-1', 'ship', 'check', 'fail', 'fire', 'rip', 'party', 'zap', 'bug', 'rocket', 'eyes']

interface ToolbarAction {
  label: string
  title: string
  action: 'wrap' | 'insert' | 'open'
  prefix: string
  suffix?: string
  open?: string
}

const TOOLBAR_GROUPS: ToolbarAction[][] = [
  [
    { label: '[**B]', title: 'Bold (Ctrl+B)', action: 'wrap', prefix: '**', suffix: '**' },
    { label: '[_i_]', title: 'Italic (Ctrl+I)', action: 'wrap', prefix: '_', suffix: '_' },
    { label: '[~~s~~]', title: 'Strikethrough', action: 'wrap', prefix: '~~', suffix: '~~' },
    { label: '[\`code\`]', title: 'Inline code', action: 'wrap', prefix: '`', suffix: '`' },
    { label: '[\`\`\`block]', title: 'Code block', action: 'wrap', prefix: '```\n', suffix: '\n```' },
    { label: '[> quote]', title: 'Blockquote', action: 'wrap', prefix: '> ', suffix: '' },
    { label: '[• list]', title: 'Bullet list', action: 'wrap', prefix: '- ', suffix: '' },
    { label: '[🔗 link]', title: 'Link (Ctrl+K)', action: 'wrap', prefix: '[', suffix: '](url)' },
    { label: '[👁]', title: 'Toggle preview', action: 'wrap', prefix: '', suffix: '' },
  ],
  [
    { label: '[@mention]', title: 'Mention someone', action: 'insert', prefix: '@' },
    { label: '[:react]', title: 'Add reaction', action: 'open', prefix: '', open: 'reaction' },
    { label: '[/cmd]', title: 'Slash command', action: 'insert', prefix: '/' },
    { label: '[+ file]', title: 'Upload file', action: 'open', prefix: '', open: 'upload' },
  ],
]

function loadDrafts(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}')
  } catch { return {} }
}

function saveDraft(key: string, text: string) {
  try {
    const drafts = loadDrafts()
    if (text) drafts[key] = text
    else delete drafts[key]
    localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts))
  } catch {}
}

export function Composer() {
  const [text, setText] = useState('')
  const [showSlash, setShowSlash] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionStart, setMentionStart] = useState(-1)
  const [mentionIdx, setMentionIdx] = useState(0)
  const [reactionQuery, setReactionQuery] = useState('')
  const [reactionStart, setReactionStart] = useState(-1)
  const [reactionIdx, setReactionIdx] = useState(0)
  const [showPreview, setShowPreview] = useState(false)
  const [linkDialog, setLinkDialog] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const activeChannel = useStore((s) => s.activeChannel)
  const activeDM = useStore((s) => s.activeDM)
  const sendMessage = useStore((s) => s.sendMessage)
  const sendDMMessage = useStore((s) => s.sendDMMessage)
  const setReactionPickerOpen = useStore((s) => s.setReactionPickerOpen)
  const setFileUploadOpen = useStore((s) => s.setFileUploadOpen)

  const channelKey = activeChannel?.id || activeDM?.id || ''

  useEffect(() => {
    const drafts = loadDrafts()
    setText(drafts[channelKey] || '')
    setShowSlash(false)
    setMentionStart(-1)
    setMentionQuery('')
  }, [channelKey])

  useEffect(() => {
    saveDraft(channelKey, text)
  }, [text, channelKey])

  const filteredMentions = useMemo(() => {
    if (mentionStart < 0) return []
    return [] as { id: string; username: string; status: string; role: string }[]
  }, [mentionQuery, mentionStart])

  const filteredReactions = useMemo(() => {
    if (reactionStart < 0) return []
    return REACTION_CODES.filter((r) =>
      r.toLowerCase().includes(reactionQuery.toLowerCase()),
    ).slice(0, 8)
  }, [reactionQuery, reactionStart])

  const wrapText = useCallback(
    (prefix: string, suffix: string) => {
      const ta = textareaRef.current
      if (!ta) return
      const start = ta.selectionStart
      const end = ta.selectionEnd
      const selected = text.slice(start, end)
      const newText = text.slice(0, start) + prefix + selected + suffix + text.slice(end)
      setText(newText)
      requestAnimationFrame(() => {
        const pos = start + prefix.length
        ta.setSelectionRange(pos, pos + (selected.length || 0))
        ta.focus()
      })
    },
    [text],
  )

  const insertAtCursor = useCallback(
    (str: string) => {
      const ta = textareaRef.current
      if (!ta) return
      const start = ta.selectionStart
      const newText = text.slice(0, start) + str + text.slice(ta.selectionEnd)
      setText(newText)
      requestAnimationFrame(() => {
        const pos = start + str.length
        ta.setSelectionRange(pos, pos)
        ta.focus()
      })
    },
    [text],
  )

  const applyToolbar = useCallback(
    (item: ToolbarAction) => {
      if (item.label === '[👁]') { setShowPreview((p) => !p); return }

      const ta = textareaRef.current
      if (!ta) return

      if (item.action === 'open') {
        if (item.open === 'reaction') setReactionPickerOpen(true)
        if (item.open === 'upload') setFileUploadOpen(true)
        return
      }

      if (item.action === 'insert') {
        insertAtCursor(item.prefix)
        return
      }

      wrapText(item.prefix, item.suffix ?? '')
    },
    [wrapText, insertAtCursor, setReactionPickerOpen, setFileUploadOpen],
  )

  const insertReaction = useCallback(
    (code: string) => {
      const before = text.slice(0, reactionStart)
      const after = text.slice(textareaRef.current?.selectionStart ?? text.length)
      const newText = before + '[' + code + ']' + after
      setText(newText)
      setReactionStart(-1)
      setReactionQuery('')
      setReactionIdx(0)
      requestAnimationFrame(() => {
        const ta = textareaRef.current
        if (ta) {
          const pos = before.length + code.length + 2
          ta.setSelectionRange(pos, pos)
          ta.focus()
        }
      })
    },
    [text, reactionStart],
  )

  const insertMention = useCallback(
    (username: string) => {
      const before = text.slice(0, mentionStart)
      const after = text.slice(textareaRef.current?.selectionStart ?? text.length)
      const newText = before + '@' + username + ' ' + after
      setText(newText)
      setMentionStart(-1)
      setMentionQuery('')
      setMentionIdx(0)
      requestAnimationFrame(() => {
        const ta = textareaRef.current
        if (ta) {
          const pos = before.length + username.length + 2
          ta.setSelectionRange(pos, pos)
          ta.focus()
        }
      })
    },
    [text, mentionStart],
  )

  const handleSend = useCallback(() => {
    const body = text.trim()
    if (!body) return
    if (activeChannel) {
      sendMessage(activeChannel.id, body)
    } else if (activeDM) {
      sendDMMessage(activeDM.id, body)
    }
    setText('')
    setShowSlash(false)
    setMentionStart(-1)
    setMentionQuery('')
    setReactionStart(-1)
    setReactionQuery('')
  }, [text, activeChannel, activeDM, sendMessage, sendDMMessage])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'b') { e.preventDefault(); wrapText('**', '**'); return }
      if (e.key === 'i') { e.preventDefault(); wrapText('_', '_'); return }
      if (e.key === 'k') {
        e.preventDefault()
        const ta = textareaRef.current
        if (!ta) return
        const selected = text.slice(ta.selectionStart, ta.selectionEnd)
        if (selected) {
          wrapText('[', '](url)')
        } else {
          setLinkDialog(true)
        }
        return
      }
    }

    if (linkDialog) {
      if (e.key === 'Escape') { e.preventDefault(); setLinkDialog(false); return }
      return
    }

    if (mentionStart >= 0 && filteredMentions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setMentionIdx((i) => (i + 1) % filteredMentions.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setMentionIdx((i) => (i - 1 + filteredMentions.length) % filteredMentions.length)
        return
      }
      if (e.key === 'Tab') {
        e.preventDefault()
        insertMention(filteredMentions[mentionIdx].username)
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        insertMention(filteredMentions[mentionIdx].username)
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setMentionStart(-1)
        setMentionQuery('')
        setMentionIdx(0)
        return
      }
    }

    if (reactionStart >= 0 && filteredReactions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setReactionIdx((i) => (i + 1) % filteredReactions.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setReactionIdx((i) => (i - 1 + filteredReactions.length) % filteredReactions.length)
        return
      }
      if (e.key === 'Tab') {
        e.preventDefault()
        insertReaction(filteredReactions[reactionIdx])
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        insertReaction(filteredReactions[reactionIdx])
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setReactionStart(-1)
        setReactionQuery('')
        setReactionIdx(0)
        return
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (mentionStart >= 0 && filteredMentions.length > 0) return
      if (reactionStart >= 0 && filteredReactions.length > 0) return

      const ta = textareaRef.current
      const cursor = ta?.selectionStart ?? text.length
      const atEnd = cursor >= text.length

      if (atEnd) {
        const lineStart = text.slice(0, cursor).lastIndexOf('\n') + 1
        const currentLine = text.slice(lineStart, cursor)
        if (currentLine.startsWith('- ') || currentLine.startsWith('> ')) {
          insertAtCursor('\n' + (currentLine.startsWith('- ') ? '- ' : '> '))
          return
        }
        handleSend()
      } else {
        insertAtCursor('\n')
      }
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      if (mentionStart >= 0) {
        setMentionStart(-1); setMentionQuery(''); setMentionIdx(0); return
      }
      if (reactionStart >= 0) {
        setReactionStart(-1); setReactionQuery(''); setReactionIdx(0); return
      }
      setMode('NORMAL')
      textareaRef.current?.blur()
    }

    if (e.key === '/' && text === '') {
      setShowSlash(true)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setText(val)
    const cursor = e.target.selectionStart ?? val.length
    const beforeCursor = val.slice(0, cursor)

    const atIdx = beforeCursor.lastIndexOf('@')
    const atActive = atIdx >= 0 && (atIdx === 0 || beforeCursor[atIdx - 1] === ' ') && /^[\w.]*$/.test(beforeCursor.slice(atIdx + 1))

    const colonIdx = beforeCursor.lastIndexOf(':')
    const colonActive = colonIdx >= 0 && (colonIdx === 0 || beforeCursor[colonIdx - 1] === ' ') && /^\w*$/.test(beforeCursor.slice(colonIdx + 1))

    if (colonActive && !atActive) {
      setReactionStart(colonIdx)
      setReactionQuery(beforeCursor.slice(colonIdx + 1))
      setReactionIdx(0)
      setMentionStart(-1)
      setMentionQuery('')
      setShowSlash(false)
      return
    } else {
      setReactionStart(-1)
      setReactionQuery('')
    }

    if (atActive) {
      setMentionStart(atIdx)
      setMentionQuery(beforeCursor.slice(atIdx + 1))
      setMentionIdx(0)
      setShowSlash(false)
      return
    }
    setMentionStart(-1)
    setMentionQuery('')

    if (val.startsWith('/')) {
      setShowSlash(true)
    } else {
      setShowSlash(false)
    }
  }

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const pasted = e.clipboardData.getData('text/plain')
      if (!pasted) return
      try { new URL(pasted); e.preventDefault(); insertAtCursor('<' + pasted + '>') } catch {}
    },
    [insertAtCursor],
  )

  const handleLinkSubmit = (url: string) => {
    const ta = textareaRef.current
    if (!ta) return
    if (url) insertAtCursor(url)
    setLinkDialog(false)
    requestAnimationFrame(() => ta.focus())
  }

  const isFocused = mode === 'INSERT'

  return (
    <div className="border-t border-border">
      <div className="px-3 py-1 flex items-center gap-2">
        <div
          className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors ${
            isFocused
              ? 'bg-faint border-p3 text-p1'
              : 'bg-p6 border-p5 text-p3'
          }`}
        >
          {mode === 'INSERT' ? 'INSERT' : 'NORMAL'}
        </div>
        <span className="text-p5 text-[8px]">
          {isFocused ? (
            'esc to return   enter to send   shift+enter newline'
          ) : (
            'press i to compose · / for commands · esc to return'
          )}
        </span>
      </div>
      <div className="flex items-center gap-1 px-3 pb-1 flex-wrap">
        {TOOLBAR_GROUPS.map((group, gi) => (
          <span key={gi} className="flex items-center gap-1">
            {gi > 0 && <span className="text-p5 text-[9px] mx-0.5">|</span>}
            {group.map((item) => (
              <button
                key={item.label}
                onClick={() => applyToolbar(item)}
                title={item.title}
                className="text-p5 text-[9px] hover:text-p1 hover:bg-p6 px-1 py-0.5 rounded transition-colors"
              >
                {item.label}
              </button>
            ))}
          </span>
        ))}
      </div>
      <div className="mx-3 mb-2 border border-border2 rounded overflow-hidden relative">
        <div className="flex items-center text-p5 text-[9px] px-2 py-0.5 bg-bg3 border-b border-border">
          → {activeChannel ? `#${activeChannel.name}` : activeDM ? `@${activeDM.with}` : ''}
        </div>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onFocus={() => setMode('INSERT')}
          className="composer-textarea w-full h-[60px] bg-bg3 text-white text-[11px] p-2 outline-none resize-none placeholder-dimmer"
          placeholder={mode === 'INSERT' ? (activeDM ? `message ${activeDM.with}` : 'Type a message...') : (activeDM ? `press i to message ${activeDM.with}` : 'press i to compose')}
        />

        <AnimatePresence>
          {reactionStart >= 0 && filteredReactions.length > 0 && (
            <motion.div
              key="reaction-popup"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="absolute bottom-full left-2 mb-1 bg-bg2 border border-border3 rounded p-1 max-h-[160px] overflow-y-auto z-50"
            >
              {filteredReactions.map((r, i) => (
                <div
                  key={r}
                  onClick={() => insertReaction(r)}
                  onMouseEnter={() => setReactionIdx(i)}
                  className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[10px] ${
                    i === reactionIdx ? 'bg-faint text-p1' : 'text-p4 hover:bg-bg3'
                  }`}
                >
                  <span className="text-p1">[{r}]</span>
                </div>
              ))}
            </motion.div>
          )}

          {mentionStart >= 0 && filteredMentions.length > 0 && (
            <motion.div
              key="mention-popup"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="absolute bottom-full left-2 mb-1 bg-bg2 border border-border3 rounded p-1 max-h-[160px] overflow-y-auto z-50"
            >
              {filteredMentions.map((m, i) => (
                <div
                  key={m.id}
                  onClick={() => insertMention(m.username)}
                  onMouseEnter={() => setMentionIdx(i)}
                  className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-[10px] ${
                    i === mentionIdx ? 'bg-faint text-p1' : 'text-p4 hover:bg-bg3'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      m.status === 'online' ? 'bg-green' : m.status === 'away' ? 'bg-amber' : 'bg-p5'
                    }`}
                  />
                  <span className={m.role === 'admin' ? 'text-amber' : m.role === 'bot' ? 'text-cyan' : ''}>
                    {m.username}
                  </span>
                  <span className="text-p5 ml-auto text-[8px]">{m.role}</span>
                </div>
              ))}
            </motion.div>
          )}

          {linkDialog && (
            <motion.div
              key="link-dialog"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-bg3 flex items-center gap-1 px-2 z-50"
            >
              <span className="text-p5 text-[9px] whitespace-nowrap">URL:</span>
              <input
                autoFocus
                type="text"
                className="flex-1 bg-bg4 text-white text-[11px] p-1 outline-none border border-border2 rounded placeholder-dimmer"
                placeholder="https://..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleLinkSubmit((e.target as HTMLInputElement).value)
                  if (e.key === 'Escape') { setLinkDialog(false); textareaRef.current?.focus() }
                }}
                onBlur={(e) => handleLinkSubmit(e.target.value)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showPreview && text.trim() && (
        <div className="mx-3 mb-1 border border-border2 rounded bg-bg3 overflow-hidden">
          <div className="text-p5 text-[8px] px-2 py-0.5 bg-bg3 border-b border-border">preview</div>
          <div className="p-2 text-white text-[11px] leading-[1.65] min-h-[24px]">
            {renderBody(text)}
          </div>
        </div>
      )}
      {showSlash && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-3 mb-1 bg-bg2 border border-border3 rounded p-1"
        >
          {(activeDM
            ? ['/remind', '/status', '/grep']
            : ['/remind', '/invite', '/status', '/grep', '/run']
          ).map((cmd) => (
            <div key={cmd} className="text-p4 text-[9px] px-1 py-0.5 hover:bg-bg3 cursor-pointer">
              {cmd}
            </div>
          ))}
        </motion.div>
      )}
      <div className="flex items-center justify-between px-3 pb-2">
        <span className="text-p5 text-[8px]">
          ↵ send  shift+↵ newline  ↑ edit last  ctrl+u upload
        </span>
        <button
          onClick={handleSend}
          disabled={!text.trim()}
          className="flex items-center gap-1 text-[9px] px-2 py-0.5 border border-p5 text-p3 hover:border-p3 hover:text-p1 transition-colors disabled:opacity-30"
        >
          send [↵]
        </button>
      </div>
    </div>
  )
}
