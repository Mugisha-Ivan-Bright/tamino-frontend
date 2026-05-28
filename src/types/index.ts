export type Role = 'owner' | 'admin' | 'member' | 'guest' | 'bot'

export type ChannelRole = 'channel_owner' | 'channel_admin' | 'channel_member'

export type Permission =
  | 'create_public_channel'
  | 'create_private_channel'
  | 'delete_any_channel'
  | 'delete_own_channel'
  | 'archive_channel'
  | 'rename_channel'
  | 'invite_to_workspace'
  | 'invite_to_channel'
  | 'remove_member_from_channel'
  | 'kick_member_from_workspace'
  | 'deactivate_member'
  | 'change_member_role'
  | 'view_admin_panel'
  | 'view_audit_log'
  | 'manage_webhooks'
  | 'manage_integrations'
  | 'manage_workspace_settings'
  | 'rotate_any_key'
  | 'rotate_own_key'
  | 'set_channel_topic'
  | 'pin_message'
  | 'delete_any_message'
  | 'delete_own_message'
  | 'edit_own_message'
  | 'transfer_ownership'
  | 'view_billing'

export interface User {
  id: string
  username: string
  role: Role
  status: 'online' | 'away' | 'offline'
  fingerprint: string | null
  sshKey?: string
  channelRoles?: Record<string, ChannelRole>
  allowedChannels?: string[]
  deactivated?: boolean
  keyRevoked?: boolean
  email?: string
  faceEnrolled?: boolean
  webauthnEnrolled?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ChannelMembership {
  userId: string
  channelId: string
  role: ChannelRole
  joinedAt: number
}

export interface Workspace {
  id: string
  name: string
  slug: string
  plan: 'starter' | 'pro' | 'enterprise'
  memberCount: number
  createdAt: string
  allowMemberInvites: boolean
}

export interface Channel {
  id: string
  name: string
  memberCount: number
  description: string
  purpose?: string
  unread: number
  mentions: number
  muted: boolean
  active?: boolean
  visibility?: 'public' | 'private'
  createdBy?: string
  createdAt?: number
  archived?: boolean
  archivedAt?: number
  archivedBy?: string
  deleted?: boolean
  deletedAt?: number
  requireMembershipApproval?: boolean
  membersCanInvite?: boolean
  readOnly?: boolean
  archiveAfterDays?: number
}

export interface DirectMessage {
  id: string
  with: string
  status: 'online' | 'away' | 'offline'
  unread: number
}

export type ThemeKey = 'green' | 'amber' | 'cyan' | 'red'

export type AuthStage = 'boot' | 'fingerprint' | 'eye-scan' | 'biometric-gate' | 'challenge' | 'authenticated'

export type Mode = 'NORMAL' | 'INSERT' | 'COMMAND' | 'VISUAL'

export type View = 'chat' | 'activity' | 'dms' | 'admin' | 'settings'

export type RightPanelView = null | 'members' | 'thread' | 'canvas' | 'files' | 'pinned' | 'profile'

export interface Author {
  id: string
  username: string
  role: Role
  status: string
}

export interface MessageReaction {
  code: string
  count: number
  mine: boolean
}

export interface Message {
  id: string
  channelId: string
  body: string
  author: Author
  createdAt: string
  editedAt: string | null
  deleted: boolean
  replyCount: number
  lastReplyAt: string | null
  reactions: MessageReaction[]
  isMine: boolean

  _tempId?: string
  _status?: 'sending' | 'sent' | 'failed'
  thread?: MessageThread
  system?: boolean
}

export interface MessageThread {
  replyCount: number
  lastReplyAt: number
  lastReplyBy: string
  replies: Message[]
  participants: string[]
}

export interface Notification {
  id: string
  type: 'mention' | 'thread' | 'reaction' | 'dm' | 'webhook' | 'channel_invite' | 'key_revoked' | 'member_joined'
  channelId?: string
  messageId?: string
  fromUser: string
  preview: string
  ts: number
  read: boolean
  urgent: boolean
}

export interface ActivityItem {
  id: string
  type: 'mention' | 'thread' | 'reaction' | 'dm'
  channelId: string
  channelName: string
  messageId: string
  preview: string
  timestamp: string
  read: boolean
}

export interface Member {
  id: string
  username: string
  email: string
  role: Role
  joined: string
  status: 'online' | 'away' | 'offline'
}

export interface AuditLogEntry {
  id: string
  timestamp: string
  actor: string
  event: string
  target: string
  ip: string
  severity: 'safe' | 'change' | 'danger' | 'system'
  meta?: Record<string, unknown>
}

export interface KeyEntry {
  id: string
  username: string
  fingerprint: string
  added: string
  lastUsed: string
  revoked?: boolean
}

export interface WebhookEntry {
  id: string
  channel: string
  url: string
  createdAt: string
  lastTriggered: string | null
  active?: boolean
}

export interface ScheduledMessage {
  id: string
  channel: string
  preview: string
  cron: string
  nextRun: string
  createdBy: string
}

export interface Invite {
  id: string
  email: string
  role: Role
  invitedBy: string
  createdAt: number
  expiresAt: number
  status: 'pending' | 'accepted' | 'expired' | 'revoked'
  token: string
  channelScope?: string[]
  requireAdminApproval?: boolean
}

export interface SessionToken {
  uid: string
  wid: string
  fp: string
  role: string
  jti?: string
  sub?: string
  iat: number
  exp: number
}

export interface ChallengeType {
  id: string
  prompt: string
  code: string
}
