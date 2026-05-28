import { create } from 'zustand'
import api from '../lib/api'
import { nanoid } from 'nanoid'
import type {
  AuthStage, User, Workspace, Channel, DirectMessage, View, Mode,
  RightPanelView, ThemeKey, Notification, Invite, AuditLogEntry,
  ChannelMembership, Message,
} from '../types'

let audLogCounter = 100
let notifCounter = 100

interface AppState {
  authStage: AuthStage
  currentUser: User | null
  workspace: Workspace | null
  channels: Channel[]
  channelMemberships: ChannelMembership[]
  dms: DirectMessage[]
  activeView: View
  activeChannel: Channel | null
  activeDM: DirectMessage | null
  messages: Record<string, Message[]>
  notifications: Notification[]
  pendingInvites: Invite[]
  auditLog: AuditLogEntry[]
  mode: Mode
  rightPanel: RightPanelView
  activeThread: Message | null
  commandPaletteOpen: boolean
  helpOpen: boolean
  notificationsOpen: boolean
  notificationsOpenPanel: boolean
  focusedMessageIdx: number
  sidebarCollapsed: boolean
  theme: ThemeKey
  reactionPickerOpen: boolean
  profilePopoverUser: string | null
  grepOpen: boolean
  whichKeyVisible: boolean
  whichKeyPending: string
  fileUploadOpen: boolean
  createChannelOpen: boolean
  createWorkspaceStep: number | null
  workspaceCreationOpen: boolean
  browseChannelsOpen: boolean
  confirmDialog: { message: string; onConfirm: () => void } | null
  flashMessage: string | null
  notificationDelivery: 'all' | 'mentions' | 'nothing'
  notificationPrefsOpen: boolean
  dataLoading: Record<string, boolean>
  dataError: Record<string, string | null>

  setAuthStage: (stage: AuthStage) => void
  setCurrentUser: (user: User | null) => void
  setActiveView: (view: View) => void
  setActiveChannel: (channel: Channel | null) => void
  setActiveDM: (dm: DirectMessage | null) => void

  setMessages: (channelId: string, messages: Message[]) => void
  addMessage: (channelId: string, message: Message) => void

  fetchChannels: (workspaceId: string) => Promise<void>
  createChannel: (data: { name: string; description?: string; visibility?: string }) => Promise<Channel | null>
  removeChannel: (channelId: string) => Promise<void>
  archiveChannel: (channelId: string) => Promise<void>
  unarchiveChannel: (channelId: string) => Promise<void>
  joinChannel: (channelId: string) => Promise<void>
  leaveChannel: (channelId: string) => Promise<void>
  markChannelRead: (channelId: string) => void
  updateChannel: (channelId: string, updates: Partial<Channel>) => void

  fetchMessages: (channelId: string) => Promise<void>
  fetchDMMessages: (dmId: string) => Promise<void>
  sendMessage: (channelId: string, body: string) => Promise<void>
  sendDMMessage: (dmId: string, body: string) => Promise<void>
  editMessage: (channelId: string, messageId: string, body: string) => Promise<void>
  editDMMessage: (dmId: string, messageId: string, body: string) => Promise<void>
  deleteMessage: (channelId: string, messageId: string) => Promise<void>
  deleteDMMessage: (dmId: string, messageId: string) => Promise<void>
  addReaction: (channelId: string, messageId: string, code: string) => Promise<void>
  removeReaction: (channelId: string, messageId: string, code: string) => Promise<void>
  addReply: (channelId: string, parentId: string, reply: Message) => void

  fetchDMs: (workspaceId: string) => Promise<void>
  setDMs: (dms: DirectMessage[]) => void
  markDMRead: (dmId: string) => void

  fetchWorkspace: (workspaceId: string) => Promise<void>
  setWorkspace: (ws: Workspace) => void

  addAuditLog: (actor: string, event: string, target: string, meta?: Record<string, unknown>) => void
  addNotification: (n: Omit<Notification, 'id' | 'read'>) => void
  markNotificationRead: (id: string) => void
  addInvite: (invite: Invite) => void
  revokeInvite: (id: string) => void
  acceptInvite: (token: string) => Promise<void>

  setMode: (mode: Mode) => void
  setRightPanel: (panel: RightPanelView) => void
  setActiveThread: (message: Message | null) => void
  setCommandPaletteOpen: (open: boolean) => void
  setHelpOpen: (open: boolean) => void
  setNotificationsOpen: (open: boolean) => void
  setFocusedMessageIdx: (idx: number) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setTheme: (theme: ThemeKey) => void
  setReactionPickerOpen: (open: boolean) => void
  setProfilePopoverUser: (user: string | null) => void
  setGrepOpen: (open: boolean) => void
  setWhichKeyVisible: (visible: boolean) => void
  setWhichKeyPending: (key: string) => void
  setFileUploadOpen: (open: boolean) => void
  setCreateChannelOpen: (open: boolean) => void
  setCreateWorkspaceStep: (step: number | null) => void
  setWorkspaceCreationOpen: (open: boolean) => void
  setBrowseChannelsOpen: (open: boolean) => void
  setConfirmDialog: (d: { message: string; onConfirm: () => void } | null) => void
  setFlashMessage: (msg: string | null) => void
  setNotificationDelivery: (d: 'all' | 'mentions' | 'nothing') => void
  setNotificationPrefsOpen: (open: boolean) => void
  resetAuth: () => void
  resetAll: () => void
}

const savedTheme = (typeof localStorage !== 'undefined' ? localStorage.getItem('tamino-theme') : null) as ThemeKey | null
const savedNotifDelivery = (typeof localStorage !== 'undefined' ? localStorage.getItem('tamino-notif-delivery') : null) as 'all' | 'mentions' | 'nothing' | null

const initialState = {
  authStage: 'boot' as AuthStage,
  currentUser: null as User | null,
  workspace: null as Workspace | null,
  channels: [] as Channel[],
  channelMemberships: [] as ChannelMembership[],
  dms: [] as DirectMessage[],
  activeView: 'chat' as View,
  activeChannel: null as Channel | null,
  activeDM: null as DirectMessage | null,
  messages: {} as Record<string, Message[]>,
  notifications: [] as Notification[],
  pendingInvites: [] as Invite[],
  auditLog: [] as AuditLogEntry[],
  mode: 'NORMAL' as Mode,
  rightPanel: null as RightPanelView,
  activeThread: null as Message | null,
  commandPaletteOpen: false,
  helpOpen: false,
  notificationsOpen: false,
  notificationsOpenPanel: false,
  focusedMessageIdx: -1,
  sidebarCollapsed: false,
  theme: (savedTheme || 'green') as ThemeKey,
  reactionPickerOpen: false,
  profilePopoverUser: null as string | null,
  grepOpen: false,
  whichKeyVisible: false,
  whichKeyPending: '',
  fileUploadOpen: false,
  createChannelOpen: false,
  createWorkspaceStep: null as number | null,
  workspaceCreationOpen: false,
  browseChannelsOpen: false,
  confirmDialog: null as { message: string; onConfirm: () => void } | null,
  flashMessage: null as string | null,
  notificationDelivery: (savedNotifDelivery || 'all') as 'all' | 'mentions' | 'nothing',
  notificationPrefsOpen: false,
  dataLoading: {} as Record<string, boolean>,
  dataError: {} as Record<string, string | null>,
}

export const useStore = create<AppState>((set, get) => ({
  ...initialState,

  setAuthStage: (stage) => set({ authStage: stage }),
  setCurrentUser: (user) => set({ currentUser: user }),

  setActiveView: (view) => set({ activeView: view, activeThread: null, rightPanel: null }),

  setActiveChannel: (channel) => set({ activeChannel: channel, activeDM: null, activeThread: null, rightPanel: null, focusedMessageIdx: -1 }),
  setActiveDM: (dm) => set({ activeDM: dm, activeChannel: null, activeThread: null, rightPanel: null, focusedMessageIdx: -1, activeView: 'dms' }),

  setMessages: (channelId, messages) => set((s) => ({ messages: { ...s.messages, [channelId]: messages } })),

  addMessage: (channelId, message) => set((s) => ({
    messages: {
      ...s.messages,
      [channelId]: [...(s.messages[channelId] || []), message],
    },
  })),

  fetchChannels: async (workspaceId) => {
    set((s) => ({ dataLoading: { ...s.dataLoading, channels: true }, dataError: { ...s.dataError, channels: null } }))
    try {
      const res = await api.get<{ channels?: Channel[] }>(`/workspaces/${workspaceId}/channels`)
      set((s) => ({ channels: res.data.channels ?? [], dataLoading: { ...s.dataLoading, channels: false } }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load channels'
      set((s) => ({ dataError: { ...s.dataError, channels: message }, dataLoading: { ...s.dataLoading, channels: false } }))
    }
  },

  createChannel: async (data) => {
    const workspaceId = get().workspace?.id
    if (!workspaceId) return null
    try {
      const res = await api.post<Channel>(`/workspaces/${workspaceId}/channels`, data)
      set((s) => ({ channels: [...s.channels, res.data] }))
      return res.data
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create channel'
      set((s) => ({ dataError: { ...s.dataError, createChannel: message } }))
      return null
    }
  },

  removeChannel: async (channelId) => {
    const prev = get().channels
    set((s) => ({ channels: s.channels.map((ch) => ch.id === channelId ? { ...ch, deleted: true } : ch) }))
    try {
      await api.delete(`/channels/${channelId}`)
    } catch {
      set({ channels: prev })
    }
  },

  archiveChannel: async (channelId) => {
    try {
      await api.post(`/channels/${channelId}/archive`)
      set((s) => ({
        channels: s.channels.map((ch) => ch.id === channelId ? { ...ch, archived: true, archivedAt: Date.now() } : ch),
      }))
    } catch { /* noop */ }
  },

  unarchiveChannel: async (channelId) => {
    try {
      await api.post(`/channels/${channelId}/unarchive`)
      set((s) => ({
        channels: s.channels.map((ch) => ch.id === channelId ? { ...ch, archived: false, archivedAt: undefined, archivedBy: undefined } : ch),
      }))
    } catch { /* noop */ }
  },

  joinChannel: async (channelId) => {
    try {
      await api.post(`/channels/${channelId}/members`)
      set((s) => ({
        channels: s.channels.map((c) => c.id === channelId ? { ...c, memberCount: c.memberCount + 1 } : c),
      }))
    } catch { /* noop */ }
  },

  leaveChannel: async (channelId) => {
    const currentUser = get().currentUser
    if (!currentUser) return
    try {
      await api.delete(`/channels/${channelId}/members/${currentUser.id}`)
      set((s) => ({
        channels: s.channels.filter((c) => c.id !== channelId),
      }))
    } catch { /* noop */ }
  },

  markChannelRead: (channelId) => {
    set((s) => ({
      channels: s.channels.map((ch) =>
        ch.id === channelId ? { ...ch, unread: 0, mentions: 0 } : ch,
      ),
    }))
  },

  updateChannel: (channelId, updates) => set((s) => ({
    channels: s.channels.map((ch) => ch.id === channelId ? { ...ch, ...updates } : ch),
  })),

  fetchMessages: async (channelId) => {
    set((s) => ({ dataLoading: { ...s.dataLoading, [`msgs_${channelId}`]: true }, dataError: { ...s.dataError, [`msgs_${channelId}`]: null } }))
    try {
      const res = await api.get<{ messages?: Message[] }>(`/channels/${channelId}/messages`)
      set((s) => ({
        messages: { ...s.messages, [channelId]: res.data.messages ?? [] },
        dataLoading: { ...s.dataLoading, [`msgs_${channelId}`]: false },
      }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load messages'
      set((s) => ({
        dataError: { ...s.dataError, [`msgs_${channelId}`]: message },
        dataLoading: { ...s.dataLoading, [`msgs_${channelId}`]: false },
      }))
    }
  },

  fetchDMMessages: async (dmId) => {
    set((s) => ({ dataLoading: { ...s.dataLoading, [`msgs_dm_${dmId}`]: true }, dataError: { ...s.dataError, [`msgs_dm_${dmId}`]: null } }))
    try {
      const res = await api.get<{ messages?: Message[] }>(`/dms/${dmId}/messages`)
      set((s) => ({
        messages: { ...s.messages, [dmId]: res.data.messages ?? [] },
        dataLoading: { ...s.dataLoading, [`msgs_dm_${dmId}`]: false },
      }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load messages'
      set((s) => ({
        dataError: { ...s.dataError, [`msgs_dm_${dmId}`]: message },
        dataLoading: { ...s.dataLoading, [`msgs_dm_${dmId}`]: false },
      }))
    }
  },

  sendMessage: async (channelId, body) => {
    const tempId = `temp_${nanoid(12)}`
    const now = new Date().toISOString()
    const optimistic: Message = {
      id: tempId, channelId, body,
      author: { id: '', username: '', role: 'member', status: '' },
      createdAt: now, editedAt: null, deleted: false,
      replyCount: 0, lastReplyAt: null,
      reactions: [], isMine: true,
      _tempId: tempId, _status: 'sending',
    }
    set((s) => ({
      messages: { ...s.messages, [channelId]: [...(s.messages[channelId] ?? []), optimistic] },
    }))
    try {
      const res = await api.post<Message>(`/channels/${channelId}/messages`, { body })
      set((s) => ({
        messages: {
          ...s.messages,
          [channelId]: (s.messages[channelId] ?? []).map((m) => m.id === tempId ? { ...res.data, _status: 'sent' as const } : m),
        },
      }))
    } catch {
      set((s) => ({
        messages: {
          ...s.messages,
          [channelId]: (s.messages[channelId] ?? []).map((m) => m.id === tempId ? { ...m, _status: 'failed' as const } : m),
        },
      }))
    }
  },

  sendDMMessage: async (dmId, body) => {
    const tempId = `temp_${nanoid(12)}`
    const now = new Date().toISOString()
    const optimistic: Message = {
      id: tempId, channelId: dmId, body,
      author: { id: '', username: '', role: 'member', status: '' },
      createdAt: now, editedAt: null, deleted: false,
      replyCount: 0, lastReplyAt: null,
      reactions: [], isMine: true,
      _tempId: tempId, _status: 'sending',
    }
    set((s) => ({
      messages: { ...s.messages, [dmId]: [...(s.messages[dmId] ?? []), optimistic] },
    }))
    try {
      const res = await api.post<Message>(`/dms/${dmId}/messages`, { body })
      set((s) => ({
        messages: {
          ...s.messages,
          [dmId]: (s.messages[dmId] ?? []).map((m) => m.id === tempId ? { ...res.data, _status: 'sent' as const } : m),
        },
      }))
    } catch {
      set((s) => ({
        messages: {
          ...s.messages,
          [dmId]: (s.messages[dmId] ?? []).map((m) => m.id === tempId ? { ...m, _status: 'failed' as const } : m),
        },
      }))
    }
  },

  editMessage: async (channelId, messageId, body) => {
    set((s) => ({
      messages: {
        ...s.messages,
        [channelId]: (s.messages[channelId] ?? []).map((m) =>
          m.id === messageId ? { ...m, body, editedAt: new Date().toISOString() } : m,
        ),
      },
    }))
    try { await api.patch(`/messages/${messageId}`, { body }) } catch { /* ws reverts */ }
  },

  editDMMessage: async (dmId, messageId, body) => {
    set((s) => ({
      messages: {
        ...s.messages,
        [dmId]: (s.messages[dmId] ?? []).map((m) =>
          m.id === messageId ? { ...m, body, editedAt: new Date().toISOString() } : m,
        ),
      },
    }))
    try { await api.patch(`/dm-messages/${messageId}`, { body }) } catch { /* ws reverts */ }
  },

  deleteMessage: async (channelId, messageId) => {
    const prev = get().messages[channelId]
    set((s) => ({
      messages: { ...s.messages, [channelId]: (s.messages[channelId] ?? []).filter((m) => m.id !== messageId) },
    }))
    try { await api.delete(`/messages/${messageId}`) } catch { if (prev) set((s) => ({ messages: { ...s.messages, [channelId]: prev } })) }
  },

  deleteDMMessage: async (dmId, messageId) => {
    const prev = get().messages[dmId]
    set((s) => ({
      messages: { ...s.messages, [dmId]: (s.messages[dmId] ?? []).filter((m) => m.id !== messageId) },
    }))
    try { await api.delete(`/dm-messages/${messageId}`) } catch { if (prev) set((s) => ({ messages: { ...s.messages, [dmId]: prev } })) }
  },

  addReaction: async (channelId, messageId, code) => {
    set((s) => {
      const update = (msgs: Message[]) => msgs.map((m) => {
        if (m.id !== messageId) return m
        const existing = m.reactions ?? []
        const found = existing.find((r) => r.code === code)
        if (found) return { ...m, reactions: existing.map((r) => r.code === code ? { ...r, count: r.count + 1, mine: true } : r) }
        return { ...m, reactions: [...existing, { code, count: 1, mine: true }] }
      })
      return { messages: { ...s.messages, [channelId]: update(s.messages[channelId] ?? []) } }
    })
    try { await api.post(`/messages/${messageId}/reactions`, { code }) } catch { /* ws reverts */ }
  },

  removeReaction: async (channelId, messageId, code) => {
    set((s) => {
      const update = (msgs: Message[]) => msgs.map((m) => {
        if (m.id !== messageId) return m
        const existing = m.reactions ?? []
        const found = existing.find((r) => r.code === code)
        if (!found) return m
        if (found.count <= 1) return { ...m, reactions: existing.filter((r) => r.code !== code) }
        return { ...m, reactions: existing.map((r) => r.code === code ? { ...r, count: r.count - 1, mine: false } : r) }
      })
      return { messages: { ...s.messages, [channelId]: update(s.messages[channelId] ?? []) } }
    })
    try { await api.delete(`/messages/${messageId}/reactions/${code}`) } catch { /* ws reverts */ }
  },

  addReply: (channelId, parentId, reply) => set((s) => {
    const msgs = s.messages[channelId]
    if (!msgs) return s
    const updated = msgs.map((m) => {
      if (m.id !== parentId) return m
      const existingThread = m.thread || { replyCount: 0, lastReplyAt: 0, lastReplyBy: '', replies: [], participants: [] }
      const thread = {
        replyCount: existingThread.replyCount + 1,
        lastReplyAt: new Date(reply.createdAt).getTime(),
        lastReplyBy: reply.author.username,
        replies: [...existingThread.replies, reply],
        participants: existingThread.participants.includes(reply.author.username)
          ? existingThread.participants
          : [...existingThread.participants, reply.author.username],
      }
      return { ...m, thread }
    })
    return { messages: { ...s.messages, [channelId]: updated } }
  }),

  fetchDMs: async (workspaceId) => {
    set((s) => ({ dataLoading: { ...s.dataLoading, dms: true }, dataError: { ...s.dataError, dms: null } }))
    try {
      const res = await api.get<{ dms?: DirectMessage[] }>(`/workspaces/${workspaceId}/dms`)
      set((s) => ({ dms: res.data.dms ?? [], dataLoading: { ...s.dataLoading, dms: false } }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load DMs'
      set((s) => ({ dataError: { ...s.dataError, dms: message }, dataLoading: { ...s.dataLoading, dms: false } }))
    }
  },

  setDMs: (dms) => set({ dms }),

  markDMRead: (dmId) => set((s) => ({
    dms: s.dms.map((d) => d.id === dmId ? { ...d, unread: 0 } : d),
  })),

  fetchWorkspace: async (workspaceId) => {
    set((s) => ({ dataLoading: { ...s.dataLoading, workspace: true }, dataError: { ...s.dataError, workspace: null } }))
    try {
      const res = await api.get<Workspace>(`/workspaces/${workspaceId}`)
      set((s) => ({ workspace: res.data, dataLoading: { ...s.dataLoading, workspace: false } }))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load workspace'
      set((s) => ({ dataError: { ...s.dataError, workspace: message }, dataLoading: { ...s.dataLoading, workspace: false } }))
    }
  },

  setWorkspace: (ws) => set({ workspace: ws }),

  addAuditLog: (actor, event, target, meta) => {
    audLogCounter++
    const entry: AuditLogEntry = {
      id: `al_${audLogCounter}`, timestamp: new Date().toISOString(), actor, event, target,
      ip: '10.0.1.1',
      severity: event.includes('delete') || event.includes('kick') || event.includes('deactivate') ? 'danger'
        : event.includes('create') || event.includes('change') ? 'change' : 'safe',
      meta,
    }
    set((s) => ({ auditLog: [...s.auditLog, entry] }))
  },

  addNotification: (n) => set((s) => {
    notifCounter++
    return { notifications: [...s.notifications, { ...n, id: `notif_${notifCounter}`, read: false }] }
  }),

  markNotificationRead: (id) => set((s) => ({
    notifications: s.notifications.map((n) => n.id === id ? { ...n, read: true } : n),
  })),

  addInvite: (invite) => set((s) => ({ pendingInvites: [...s.pendingInvites, invite] })),

  revokeInvite: (id) => set((s) => ({
    pendingInvites: s.pendingInvites.map((i) => i.id === id ? { ...i, status: 'revoked' } : i),
  })),

  acceptInvite: async (token) => {
    try {
      await api.post<{ workspaceId: string }>(`/invites/${token}/accept`)
      set((s) => ({
        pendingInvites: s.pendingInvites.filter((i) => i.token !== token),
        workspace: s.workspace ? { ...s.workspace, memberCount: s.workspace.memberCount + 1 } : s.workspace,
      }))
    } catch { /* noop */ }
  },

  setMode: (mode) => set({ mode }),
  setRightPanel: (panel) => set({ rightPanel: panel }),
  setActiveThread: (message) => set({ activeThread: message }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setHelpOpen: (open) => set({ helpOpen: open }),
  setNotificationsOpen: (open) => set({ notificationsOpen: open }),
  setFocusedMessageIdx: (idx) => set({ focusedMessageIdx: idx }),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setTheme: (theme) => {
    if (typeof localStorage !== 'undefined') localStorage.setItem('tamino-theme', theme)
    set({ theme })
  },
  setReactionPickerOpen: (open) => set({ reactionPickerOpen: open }),
  setProfilePopoverUser: (user) => set({ profilePopoverUser: user }),
  setGrepOpen: (open) => set({ grepOpen: open }),
  setWhichKeyVisible: (visible) => set({ whichKeyVisible: visible }),
  setWhichKeyPending: (key) => set({ whichKeyPending: key }),
  setFileUploadOpen: (open) => set({ fileUploadOpen: open }),
  setCreateChannelOpen: (open) => set({ createChannelOpen: open }),
  setCreateWorkspaceStep: (step) => set({ createWorkspaceStep: step }),
  setWorkspaceCreationOpen: (open) => set({ workspaceCreationOpen: open }),
  setBrowseChannelsOpen: (open) => set({ browseChannelsOpen: open }),
  setConfirmDialog: (d) => set({ confirmDialog: d }),
  setFlashMessage: (msg) => {
    set({ flashMessage: msg })
    if (msg) setTimeout(() => set({ flashMessage: null }), 3000)
  },
  setNotificationDelivery: (d) => {
    if (typeof localStorage !== 'undefined') localStorage.setItem('tamino-notif-delivery', d)
    set({ notificationDelivery: d })
  },
  setNotificationPrefsOpen: (open) => set({ notificationPrefsOpen: open }),

  resetAuth: () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('tamino_session')
      localStorage.removeItem('tamino_pubkey')
    }
    set({
      authStage: 'boot',
      currentUser: null,
      mode: 'NORMAL',
    })
  },

  resetAll: () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('tamino_session')
      localStorage.removeItem('tamino_pubkey')
      localStorage.removeItem('tamino-theme')
    }
    set({ ...initialState, theme: 'green' })
  },
}))
