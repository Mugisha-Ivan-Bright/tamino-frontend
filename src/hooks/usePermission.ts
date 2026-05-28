import { useStore } from '../store'
import type { Permission, Role } from '../types'

const PERMISSION_MATRIX: Record<Permission, Role[]> = {
  create_public_channel: ['owner', 'admin', 'member'],
  create_private_channel: ['owner', 'admin', 'member'],
  delete_any_channel: ['owner', 'admin'],
  delete_own_channel: ['owner', 'admin', 'member'],
  archive_channel: ['owner', 'admin'],
  rename_channel: ['owner', 'admin'],
  invite_to_workspace: ['owner', 'admin'],
  invite_to_channel: ['owner', 'admin', 'member'],
  remove_member_from_channel: ['owner', 'admin', 'member'],
  kick_member_from_workspace: ['owner', 'admin'],
  deactivate_member: ['owner', 'admin'],
  change_member_role: ['owner', 'admin'],
  view_admin_panel: ['owner', 'admin'],
  view_audit_log: ['owner', 'admin'],
  manage_webhooks: ['owner', 'admin'],
  manage_integrations: ['owner', 'admin'],
  manage_workspace_settings: ['owner', 'admin'],
  rotate_any_key: ['owner', 'admin'],
  rotate_own_key: ['owner', 'admin', 'member', 'guest'],
  set_channel_topic: ['owner', 'admin', 'member'],
  pin_message: ['owner', 'admin', 'member'],
  delete_any_message: ['owner', 'admin'],
  delete_own_message: ['owner', 'admin', 'member', 'guest'],
  edit_own_message: ['owner', 'admin', 'member', 'guest'],
  transfer_ownership: ['owner'],
  view_billing: ['owner'],
}

export function usePermission(action: Permission): boolean {
  const user = useStore((s) => s.currentUser)
  if (!user) return false
  if (user.deactivated) return false
  const allowed = PERMISSION_MATRIX[action]
  if (!allowed) return false
  return allowed.includes(user.role)
}

export function canPerform(role: Role | undefined | null, action: Permission): boolean {
  if (!role) return false
  const allowed = PERMISSION_MATRIX[action]
  if (!allowed) return false
  return allowed.includes(role)
}

export function useRole(): Role | null {
  return useStore((s) => s.currentUser?.role ?? null)
}
