import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'
import type { Workspace, Invite } from '../../types'

const TAKEN_SLUGS = ['tamino', 'slack', 'discord', 'general', 'admin']
const SUGGESTED_CHANNELS = ['engineering', 'frontend', 'backend', 'releases', 'incidents', 'random']

export function CreateWorkspace() {
  const step = useStore((s) => s.createWorkspaceStep)
  const setStep = useStore((s) => s.setCreateWorkspaceStep)
  const setWorkspace = useStore((s) => s.setWorkspace)
  const createChannel = useStore((s) => s.createChannel)
  const addInvite = useStore((s) => s.addInvite)
  const setActiveChannel = useStore((s) => s.setActiveChannel)
  // channels unused here — addChannel updates store directly

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [plan, setPlan] = useState<'starter' | 'pro'>('starter')
  const [additionalChannels, setAdditionalChannels] = useState<string[]>([])
  const [newChannelName, setNewChannelName] = useState('')
  const [invites, setInvites] = useState<{ email: string; role: 'member' | 'admin' | 'guest' }[]>([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'member' | 'admin' | 'guest'>('member')
  const [slugError, setSlugError] = useState('')
  const [copySuccess, setCopySuccess] = useState(false)

  const nameRef = useRef<HTMLInputElement>(null)
  const generateInviteToken = () => `tamino_inv_${Array.from({ length: 8 }, () => Math.random().toString(36)[2]).join('')}`
  const shareLink = `https://tamino.dev/join/${generateInviteToken()}`

  useEffect(() => { if (step === 1) setTimeout(() => nameRef.current?.focus(), 50) }, [step])
  useEffect(() => { if (name) setSlug(name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')) }, [name])

  useEffect(() => {
    if (!slug) { setSlugError(''); return }
    const slugRegex = /^[a-z0-9][a-z0-9\-]{1,30}[a-z0-9]$/
    if (!slugRegex.test(slug)) { setSlugError('slug: 2-30 chars, start/end alphanumeric, hyphens only'); return }
    if (TAKEN_SLUGS.includes(slug)) { setSlugError('this slug is taken'); return }
    setSlugError('')
  }, [slug])

  const handleAddChannel = () => {
    if (!newChannelName.trim()) return
    const n = newChannelName.trim().toLowerCase().replace(/\s+/g, '-')
    if (!additionalChannels.includes(n)) setAdditionalChannels((p) => [...p, n])
    setNewChannelName('')
  }

  const handleAddInvite = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(inviteEmail)) return
    if (invites.some((i) => i.email === inviteEmail)) return
    setInvites((p) => [...p, { email: inviteEmail, role: inviteRole }])
    setInviteEmail('')
  }

  const handleLaunch = async () => {
    const ws: Workspace = {
      id: `ws_${slug}`,
      name,
      slug,
      plan: plan === 'starter' ? 'starter' : 'pro',
      memberCount: 1,
      createdAt: new Date().toISOString(),
      allowMemberInvites: true,
    }
    setWorkspace(ws)

    // create general (required)
    await createChannel({ name: 'general', description: 'workspace-wide announcements', visibility: 'public' })

    // create additional channels
    for (const chName of additionalChannels) {
      await createChannel({ name: chName, description: '', visibility: 'public' })
    }

    // queue invites
    invites.forEach((inv) => {
      const invObj: Invite = {
        id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        email: inv.email, role: inv.role, invitedBy: useStore.getState().currentUser?.username || '',
        createdAt: Date.now(), expiresAt: Date.now() + 7 * 86400000,
        status: 'pending', token: generateInviteToken(),
      }
      addInvite(invObj)
    })

    const general = useStore.getState().channels.find((c) => c.id === 'ch_general')
    if (general) setActiveChannel(general)
    setStep(null)
  }

  const advance = useCallback(() => {
    const s = step
    if (s === null) return
    if (s < 3) setStep(s + 1)
    else handleLaunch()
  }, [step, setStep, handleLaunch])

  const retreat = useCallback(() => {
    const s = step
    if (s === null) return
    if (s > 1) setStep(s - 1)
    else setStep(null)
  }, [step, setStep])

  useEffect(() => {
    if (step === null) return
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable

      if (e.key === 'Escape') {
        e.preventDefault()
        retreat()
        return
      }

      if (e.key === 'Enter' && !isInput) {
        e.preventDefault()
        const canAdvance = step !== 1 || (name && !slugError)
        if (canAdvance) advance()
        return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [step, name, slugError, advance, retreat])

  if (step === null) return null
  const st = step

  return (
    <div className="flex items-center justify-center min-h-screen bg-bg px-4">
      <motion.div
        key={st}
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <div className="border border-border2 rounded p-6 bg-bg2">
          <div className="text-p1 text-[11px] font-bold mb-1">create workspace</div>
          <div className="text-p5 text-[8px] mb-4">step {st} of 3</div>
          <div className="h-1 bg-bg3 rounded mb-4 overflow-hidden">
            <motion.div className="h-full bg-p2" initial={{ width: '0%' }} animate={{ width: `${(st / 3) * 100}%` }} />
          </div>

          {st === 1 && (
            <div className="space-y-3">
              <div>
                <label className="text-p4 text-[9px] block mb-1">workspace name</label>
                <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)}
                  className="w-full bg-bg3 text-white text-[11px] p-2 outline-none border border-border2 rounded placeholder-dimmer"
                  placeholder="e.g. Acme Corp" />
              </div>
              <div>
                <label className="text-p4 text-[9px] block mb-1">workspace URL · tamino.dev/{slug || '...'}</label>
                <div className="flex items-center gap-1 border border-border2 rounded px-2 bg-bg3">
                  <span className="text-p5 text-[10px]">tamino.dev/</span>
                  <input value={slug} onChange={(e) => setSlug(e.target.value)}
                    className="flex-1 bg-transparent text-white text-[11px] p-1.5 outline-none" />
                </div>
                {slugError && <div className="text-red text-[8px] mt-0.5">{slugError}</div>}
              </div>
              <div>
                <label className="text-p4 text-[9px] block mb-1">plan</label>
                <div className="flex gap-2">
                  {(['starter', 'pro'] as const).map((p) => (
                    <button key={p} onClick={() => setPlan(p)}
                      className={`text-[9px] px-3 py-1.5 rounded border transition-colors ${plan === p ? 'bg-faint border-p3 text-p1' : 'border-border2 text-p5 hover:text-p4'}`}>
                      {p === 'starter' ? '[starter] free — up to 10 members' : '[pro] unlimited members'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-p5 text-[8px]">you will be set as workspace owner</div>
            </div>
          )}

          {st === 2 && (
            <div className="space-y-3">
              <div className="text-p4 text-[9px]">#general is required and cannot be removed</div>
              <div>
                <label className="text-p4 text-[9px] block mb-1">additional channels</label>
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-p5 text-[10px]">#</span>
                  <input value={newChannelName} onChange={(e) => setNewChannelName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddChannel() } }}
                    className="flex-1 bg-bg3 text-white text-[11px] p-1.5 outline-none border border-border2 rounded placeholder-dimmer"
                    placeholder="channel name" />
                  <button onClick={handleAddChannel} className="text-[9px] px-2 py-1 border border-border2 text-p4 hover:text-p1">+ add</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {SUGGESTED_CHANNELS.filter((c) => !additionalChannels.includes(c)).map((c) => (
                    <button key={c} onClick={() => setAdditionalChannels((p) => [...p, c])}
                      className="text-[8px] px-1.5 py-0.5 border border-border2 text-p5 hover:text-p4 rounded">+ {c}</button>
                  ))}
                </div>
                {additionalChannels.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {additionalChannels.map((c) => (
                      <span key={c} className="text-[8px] bg-p6 text-p1 px-1.5 py-0.5 rounded flex items-center gap-1">
                        #{c}
                        <button onClick={() => setAdditionalChannels((p) => p.filter((x) => x !== c))} className="text-p5 hover:text-p2">x</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {st === 3 && (
            <div className="space-y-3">
              <div>
                <label className="text-p4 text-[9px] block mb-1">invite your team</label>
                <div className="flex items-center gap-1 mb-2">
                  <input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddInvite() } }}
                    className="flex-1 bg-bg3 text-white text-[11px] p-1.5 outline-none border border-border2 rounded placeholder-dimmer"
                    placeholder="colleague@company.com" />
                  <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as any)}
                    className="bg-bg3 text-p4 text-[9px] p-1.5 border border-border2 rounded outline-none">
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                    <option value="guest">guest</option>
                  </select>
                  <button onClick={handleAddInvite} className="text-[9px] px-2 py-1 border border-border2 text-p4 hover:text-p1">+ add</button>
                </div>
                {invites.length > 0 && (
                  <div className="space-y-0.5 mb-2">
                    {invites.map((inv, i) => (
                      <div key={i} className="flex items-center gap-2 text-[9px] text-p4 bg-bg3 px-2 py-1 rounded">
                        <span>{inv.email}</span>
                        <span className="text-p5">({inv.role})</span>
                        <button onClick={() => setInvites((p) => p.filter((_, j) => j !== i))} className="ml-auto text-p5 hover:text-p2">remove</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-t border-border pt-2">
                <div className="text-p4 text-[9px] mb-1">shareable invite link</div>
                <div className="flex items-center gap-1">
                  <div className="flex-1 bg-bg3 text-p3 text-[9px] p-1.5 border border-border2 rounded truncate">{shareLink}</div>
                  <button onClick={() => { navigator.clipboard.writeText(shareLink); setCopySuccess(true); setTimeout(() => setCopySuccess(false), 2000) }}
                    className="text-[9px] px-2 py-1 border border-border2 text-p4 hover:text-p1">{copySuccess ? 'copied' : 'copy'}</button>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
            <button onClick={() => st > 1 ? setStep(st - 1) : setStep(null)}
              className="text-[9px] px-2 py-1 text-p5 hover:text-p2">
              {st > 1 ? '← back' : 'cancel'}
            </button>
            <button
              onClick={() => {
                if (st < 3) setStep(st + 1)
                else handleLaunch()
              }}
              disabled={st === 1 && (!name || !!slugError)}
              className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 hover:text-p1 transition-colors disabled:opacity-30"
            >
              {st < 3 ? 'next →' : 'launch workspace'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
