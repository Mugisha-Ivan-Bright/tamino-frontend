import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'
import { usePermission } from '../../hooks/usePermission'
import type { Member } from '../../types'

const RESERVED_NAMES = [
  'general', 'everyone', 'here', 'channel', 'admin',
  'system', 'tamino', 'deploybot', 'bot', 'null', 'undefined',
]

const NAME_REGEX = /^[a-z0-9][a-z0-9\-]{1,62}[a-z0-9]$/

export function CreateChannel() {
  const createChannelOpen = useStore((s) => s.createChannelOpen)
  const setCreateChannelOpen = useStore((s) => s.setCreateChannelOpen)
  const createChannel = useStore((s) => s.createChannel)
  const setActiveChannel = useStore((s) => s.setActiveChannel)
  const channels = useStore((s) => s.channels)
  const setFlashMessage = useStore((s) => s.setFlashMessage)

  const canCreatePublic = usePermission('create_public_channel')
  const canCreatePrivate = usePermission('create_private_channel')

  const canCreate = canCreatePublic || canCreatePrivate

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [purpose, setPurpose] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [membersQuery, setMembersQuery] = useState('')
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [membersSuggestions, setMembersSuggestions] = useState<Member[]>([])
  const [membersFocused, setMembersFocused] = useState(false)
  const [requireApproval, setRequireApproval] = useState(false)
  const [membersCanInvite, setMembersCanInvite] = useState(true)
  const [readOnly, setReadOnly] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const descRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (createChannelOpen) {
      setName(''); setDescription(''); setPurpose('')
      setVisibility('public'); setMembersQuery(''); setSelectedMembers([])
      setRequireApproval(false); setMembersCanInvite(true); setReadOnly(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [createChannelOpen])

  const normalized = useMemo(() => {
    return name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
  }, [name])

  const nameErrors = useMemo(() => {
    if (!name) return [] as string[]
    const errors: string[] = []
    if (normalized.length < 3) errors.push('channel name must be at least 3 characters')
    if (normalized.length > 64) errors.push('channel name must be 64 characters or fewer')
    if (!NAME_REGEX.test(normalized)) errors.push('must start/end with alphanumeric, hyphens allowed in middle only')
    if (RESERVED_NAMES.includes(normalized)) errors.push(`${normalized} is reserved and cannot be used`)
    if (channels.some((ch) => ch.name === normalized && !ch.deleted)) errors.push(`#${normalized} already exists in this workspace`)
    return errors
  }, [name, normalized, channels])

  const descErrors = useMemo(() => {
    if (description.length > 280) return ['description must be 280 characters or fewer']
    return []
  }, [description])

  const isValid = nameErrors.length === 0 && descErrors.length === 0 && normalized.length >= 3

  useEffect(() => {
    if (!membersQuery || membersQuery.length < 1) { setMembersSuggestions([]); return }
    setMembersSuggestions([])
  }, [membersQuery, selectedMembers])

  const addMember = useCallback((username: string) => {
    setSelectedMembers((prev) => [...prev, username])
    setMembersQuery('')
    setMembersSuggestions([])
  }, [])

  const removeMember = useCallback((username: string) => {
    setSelectedMembers((prev) => prev.filter((u) => u !== username))
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!isValid) {
      if (nameErrors.length > 0) inputRef.current?.focus()
      else if (descErrors.length > 0) descRef.current?.focus()
      return
    }

    const ch = await createChannel({
      name: normalized,
      description: description.trim(),
      visibility,
    })

    if (ch) {
      setActiveChannel(ch)
      setFlashMessage(`#${normalized} created`)
    }

    setCreateChannelOpen(false)
  }, [normalized, description, visibility, isValid, nameErrors.length, descErrors.length, createChannel, setActiveChannel, setCreateChannelOpen, setFlashMessage])

  if (!createChannelOpen) return null
  if (!canCreate) {
    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: 'rgba(0,6,0,0.88)' }}
        onClick={() => setCreateChannelOpen(false)}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="w-[420px] bg-bg2 border border-border3 rounded p-6 text-center"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-amber text-[10px] mb-2">access denied</div>
          <div className="text-p4 text-[10px]">guests cannot create channels — contact an admin</div>
          <button onClick={() => setCreateChannelOpen(false)} className="mt-4 text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 transition-colors">dismiss</button>
        </motion.div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,6,0,0.88)' }}
      onClick={() => setCreateChannelOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="w-[520px] bg-bg2 border border-border3 rounded max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border sticky top-0 bg-bg2 z-10">
          <span className="text-p1 text-[11px] font-bold">create a channel</span>
          <button onClick={() => setCreateChannelOpen(false)} className="text-p5 hover:text-p2 text-[10px]">esc</button>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <label className="text-p4 text-[9px] block mb-1">name</label>
            <div className="flex items-center gap-1 border border-border2 rounded px-2 bg-bg3">
              <span className="text-p5 text-[10px]">{visibility === 'private' ? '§' : '#'}</span>
              <input
                ref={inputRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 bg-transparent text-white text-[11px] p-1.5 outline-none placeholder-dimmer"
                placeholder="e.g. plz-proposals"
              />
            </div>
            {name && name !== normalized && (
              <div className="text-p5 text-[8px] mt-0.5">will be: {visibility === 'private' ? '§' : '#'}{normalized}</div>
            )}
            {nameErrors.map((err, i) => (
              <div key={i} className="text-red text-[8px] mt-0.5">{err}</div>
            ))}
          </div>

          <div>
            <label className="text-p4 text-[9px] block mb-1">description · {description.length}/280</label>
            <input
              ref={descRef}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-bg3 text-white text-[11px] p-1.5 outline-none border border-border2 rounded placeholder-dimmer"
              placeholder="what's this channel about?"
            />
            {descErrors.map((err, i) => (
              <div key={i} className="text-red text-[8px] mt-0.5">{err}</div>
            ))}
          </div>

          <div>
            <label className="text-p4 text-[9px] block mb-1">purpose (optional)</label>
            <input
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full bg-bg3 text-white text-[11px] p-1.5 outline-none border border-border2 rounded placeholder-dimmer"
              placeholder="what is this channel for?"
            />
          </div>

          <div>
            <label className="text-p4 text-[9px] block mb-1">visibility</label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setVisibility('public')}
                className={`text-[9px] px-2 py-1 rounded border transition-colors ${visibility === 'public' ? 'bg-faint border-p3 text-p1' : 'border-border2 text-p5 hover:text-p4'}`}
              >
                [# public]
              </button>
              <button
                onClick={() => setVisibility('private')}
                className={`text-[9px] px-2 py-1 rounded border transition-colors ${visibility === 'private' ? 'bg-faint border-p3 text-p1' : 'border-border2 text-p5 hover:text-p4'}`}
              >
                [§ private]
              </button>
              <span className="text-p5 text-[8px]">
                {visibility === 'private' ? 'invite only — not discoverable' : 'anyone in workspace can join'}
              </span>
            </div>
            {visibility === 'private' && (
              <div className="text-p5 text-[8px] mt-1">private channels are not visible in search or the channel browser. members must be explicitly invited.</div>
            )}
          </div>

          <div>
            <label className="text-p4 text-[9px] block mb-1">initial members (optional)</label>
            <div className="flex flex-wrap gap-1 mb-1">
              {selectedMembers.map((u) => (
                <span key={u} className="text-[8px] bg-p6 text-p1 px-1 rounded flex items-center gap-1">
                  {u}
                  <button onClick={() => removeMember(u)} className="text-p5 hover:text-p2">x</button>
                </span>
              ))}
            </div>
            <div className="relative">
              <input
                value={membersQuery}
                onChange={(e) => setMembersQuery(e.target.value)}
                onFocus={() => setMembersFocused(true)}
                onBlur={() => setTimeout(() => setMembersFocused(false), 150)}
                disabled={!canCreate}
                className="w-full bg-bg3 text-white text-[11px] p-1.5 outline-none border border-border2 rounded placeholder-dimmer"
                placeholder="search members to add..."
              />
              {membersFocused && membersSuggestions.length > 0 && (
                <div className="absolute z-10 bottom-full left-0 right-0 bg-bg2 border border-border3 rounded mb-1 max-h-[120px] overflow-y-auto">
                  {membersSuggestions.map((m) => (
                    <div
                      key={m.id}
                      onMouseDown={() => addMember(m.username)}
                      className="flex items-center gap-2 px-2 py-1 text-[9px] text-p4 hover:bg-bg3 cursor-pointer"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${m.status === 'online' ? 'bg-green' : m.status === 'away' ? 'bg-amber' : 'bg-p5'}`} />
                      {m.username}
                      <span className="text-p5 ml-auto">{m.role}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-border pt-2 space-y-1.5">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} className="accent-p2" />
              <span className="text-p4 text-[9px]">require membership approval</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={membersCanInvite} onChange={(e) => setMembersCanInvite(e.target.checked)} className="accent-p2" />
              <span className="text-p4 text-[9px]">allow members to invite others</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={readOnly} onChange={(e) => setReadOnly(e.target.checked)} className="accent-p2" />
              <span className="text-p4 text-[9px]">read-only (only admins can post)</span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-p5 text-[8px]">↵ create · esc cancel</span>
          <button
            onClick={handleSubmit}
            disabled={!isValid}
            className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 hover:text-p1 transition-colors disabled:opacity-30"
          >
            create channel
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
