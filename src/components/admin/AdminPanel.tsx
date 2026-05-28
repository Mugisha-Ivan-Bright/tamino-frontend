import { useState } from 'react'
import { useStore } from '../../store'
import { usePermission } from '../../hooks/usePermission'
const MEMBERS: { id: string; username: string; email: string; role: string; joined: string; status: string }[] = []
const KEY_REGISTRY: { id: string; username: string; fingerprint: string; added: string; lastUsed: string }[] = []
const WEBHOOKS: { id: string; channel: string; url: string; createdAt: string; lastTriggered: string }[] = []
const SCHEDULED_MESSAGES: { id: string; channel: string; preview: string; cron: string; nextRun: string; createdBy: string }[] = []

type AdminView = 'dashboard' | 'audit-log' | 'members' | 'invites' | 'key-registry' | 'channels' | 'webhooks' | 'scheduler' | 'billing'

const NAV_ITEMS: { section: string; items: { id: AdminView; label: string }[] }[] = [
  {
    section: 'OVERVIEW',
    items: [
      { id: 'dashboard', label: 'dashboard' },
      { id: 'audit-log', label: 'audit log' },
    ],
  },
  {
    section: 'MEMBERS',
    items: [
      { id: 'members', label: 'all members' },
      { id: 'invites', label: 'pending invites' },
      { id: 'key-registry', label: 'key registry' },
    ],
  },
  {
    section: 'CHANNELS',
    items: [
      { id: 'channels', label: 'all channels' },
    ],
  },
  {
    section: 'WORKSPACE',
    items: [
      { id: 'webhooks', label: 'webhooks' },
      { id: 'scheduler', label: 'scheduler' },
    ],
  },
  {
    section: 'BILLING',
    items: [
      { id: 'billing', label: 'billing & plans' },
    ],
  },
]

function NoAccessView() {
  return (
    <div className="p-3">
      <div className="border border-border2 rounded p-6 text-center">
        <p className="text-p4 text-[10px]">You do not have permission to view this section.</p>
      </div>
    </div>
  )
}

function DashboardView() {
  const auditLog = useStore((s) => s.auditLog)
  const online = MEMBERS.filter((m) => m.status === 'online').length
  return (
    <div className="p-3 space-y-4">
      <div className="grid grid-cols-4 gap-3">
        {[
          { value: '47', label: 'members' },
          { value: String(online), label: 'online now' },
          { value: '14ms', label: 'avg latency' },
          { value: '847', label: 'msg/hr' },
        ].map((stat) => (
          <div key={stat.label} className="bg-bg2 border border-border2 rounded p-3 border-l-2 border-l-p4">
            <div className="text-p0 text-[16px] font-bold">{stat.value}</div>
            <div className="text-p4 text-[9px]">{stat.label}</div>
          </div>
        ))}
      </div>
      <div className="border border-border2 rounded overflow-hidden">
        <div className="text-p4 text-[9px] font-medium px-3 py-1.5 bg-bg2 border-b border-border">MEMBERS</div>
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Username', 'Email', 'Role', 'Joined', 'Status', ''].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {MEMBERS.map((m) => (
              <tr key={m.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1 text-dim">{m.username}</td>
                <td className="px-2 py-1 text-dim">{m.email}</td>
                <td className="px-2 py-1">
                  <span className={m.role === 'admin' ? 'text-amber' : m.role === 'bot' ? 'text-cyan' : 'text-dim'}>{m.role}</span>
                </td>
                <td className="px-2 py-1 text-dim">{m.joined}</td>
                <td className="px-2 py-1">
                  <span className={`w-1.5 h-1.5 rounded-full inline-block ${
                    m.status === 'online' ? 'bg-p2' : m.status === 'away' ? 'bg-amber' : 'bg-bg5 border border-border3'
                  }`} />
                  <span className="text-dim ml-1">{m.status}</span>
                </td>
                <td className="px-2 py-1 text-p5 cursor-pointer hover:text-p4">deactivate</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border border-border2 rounded overflow-hidden">
        <div className="text-p4 text-[9px] font-medium px-3 py-1.5 bg-bg2 border-b border-border">AUDIT LOG</div>
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Timestamp', 'Actor', 'Event', 'Target', 'IP'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {auditLog.slice(0, 5).map((entry) => {
              const eventColors: Record<string, string> = {
                safe: 'border-p5 text-p3',
                change: 'border-amber-dim text-amber',
                danger: 'border-red-dim text-red',
                system: 'border-cyan-dim text-cyan',
              }
              return (
                <tr key={entry.id} className="border-b border-border hover:bg-faint">
                  <td className="px-2 py-1 text-dim">{new Date(entry.timestamp).toLocaleString()}</td>
                  <td className="px-2 py-1 text-dim">{entry.actor}</td>
                  <td className="px-2 py-1">
                    <span className={`border px-1 py-0.5 text-[8px] ${eventColors[entry.severity]}`}>{entry.event}</span>
                  </td>
                  <td className="px-2 py-1 text-dim">{entry.target}</td>
                  <td className="px-2 py-1 text-p5">{entry.ip}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function AuditLogView() {
  const auditLog = useStore((s) => s.auditLog)
  const eventColors: Record<string, string> = {
    safe: 'border-p5 text-p3',
    change: 'border-amber-dim text-amber',
    danger: 'border-red-dim text-red',
    system: 'border-cyan-dim text-cyan',
  }
  return (
    <div className="p-3">
      <div className="border border-border2 rounded overflow-hidden">
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Timestamp', 'Actor', 'Event', 'Target', 'IP'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {auditLog.map((entry) => (
              <tr key={entry.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1 text-dim">{new Date(entry.timestamp).toLocaleString()}</td>
                <td className="px-2 py-1 text-dim">{entry.actor}</td>
                <td className="px-2 py-1">
                  <span className={`border px-1 py-0.5 text-[8px] ${eventColors[entry.severity]}`}>{entry.event}</span>
                </td>
                <td className="px-2 py-1 text-dim">{entry.target}</td>
                <td className="px-2 py-1 text-p5">{entry.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function MembersView() {
  return (
    <div className="p-3">
      <div className="border border-border2 rounded overflow-hidden">
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Username', 'Email', 'Role', 'Joined', 'Status', 'Actions'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {MEMBERS.map((m) => (
              <tr key={m.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1 text-dim">{m.username}</td>
                <td className="px-2 py-1 text-dim">{m.email}</td>
                <td className="px-2 py-1">
                  <span className={m.role === 'admin' ? 'text-amber' : m.role === 'bot' ? 'text-cyan' : 'text-dim'}>{m.role}</span>
                </td>
                <td className="px-2 py-1 text-dim">{m.joined}</td>
                <td className="px-2 py-1">
                  <span className={`w-1.5 h-1.5 rounded-full inline-block ${
                    m.status === 'online' ? 'bg-p2' : m.status === 'away' ? 'bg-amber' : 'bg-bg5 border border-border3'
                  }`} />
                  <span className="text-dim ml-1">{m.status}</span>
                </td>
                <td className="px-2 py-1 text-p5 cursor-pointer hover:text-amber flex gap-2">
                  <span>deactivate</span>
                  <span>rotate key</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function InvitesView() {
  const pendingInvites = useStore((s) => s.pendingInvites)
  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-p4 text-[9px] font-medium">PENDING INVITES</span>
        <button className="text-[8px] text-p1 border border-p5 px-1.5 py-0.5 hover:border-p2">[ generate invite ]</button>
      </div>
      <div className="border border-border2 rounded overflow-hidden">
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Email', 'Role', 'Invited By', 'Expires', 'Token'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {pendingInvites.map((inv) => (
              <tr key={inv.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1 text-dim">{inv.email}</td>
                <td className="px-2 py-1 text-dim">{inv.role}</td>
                <td className="px-2 py-1 text-dim">{inv.invitedBy}</td>
                <td className="px-2 py-1 text-dim">{new Date(inv.expiresAt).toLocaleDateString()}</td>
                <td className="px-2 py-1">
                  <span className={inv.status === 'pending' ? 'text-p2' : inv.status === 'expired' ? 'text-red' : inv.status === 'revoked' ? 'text-amber' : 'text-dim'}>
                    {inv.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function KeyRegistryView() {
  return (
    <div className="p-3">
      <div className="border border-border2 rounded overflow-hidden">
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Username', 'Fingerprint', 'Added', 'Last Used', 'Actions'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {KEY_REGISTRY.map((k) => (
              <tr key={k.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1 text-dim">{k.username}</td>
                <td className="px-2 py-1 text-p3 text-[8px]">{k.fingerprint}</td>
                <td className="px-2 py-1 text-dim">{k.added}</td>
                <td className="px-2 py-1 text-dim">{k.lastUsed}</td>
                <td className="px-2 py-1 text-red-dim cursor-pointer hover:text-red">revoke</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ChannelsView() {
  const channels = useStore((s) => s.channels)
  const removeChannel = useStore((s) => s.removeChannel)
  const setCreateChannelOpen = useStore((s) => s.setCreateChannelOpen)
  const setActiveChannel = useStore((s) => s.setActiveChannel)
  const setFlashMessage = useStore((s) => s.setFlashMessage)

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-p4 text-[9px] font-medium">{channels.length} channels</span>
        <button
          onClick={() => setCreateChannelOpen(true)}
          className="text-[9px] px-2 py-0.5 border border-p5 text-p3 hover:border-p3 hover:text-p1 transition-colors"
        >
          + new channel
        </button>
      </div>
      <div className="border border-border2 rounded overflow-hidden">
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Name', 'Members', 'Description', 'Unread', 'Actions'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {channels.map((ch) => (
              <tr key={ch.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1">
                  <span className="text-p1 cursor-pointer hover:underline" onClick={() => { setActiveChannel(ch); useStore.getState().setActiveView('chat') }}># {ch.name}</span>
                </td>
                <td className="px-2 py-1 text-dim">{ch.memberCount}</td>
                <td className="px-2 py-1 text-dim">{ch.description}</td>
                <td className="px-2 py-1">{ch.unread > 0 ? <span className="text-amber">{ch.unread}</span> : <span className="text-p5">0</span>}</td>
                <td className="px-2 py-1 text-p5">
                  <button
                    onClick={() => { removeChannel(ch.id); setFlashMessage(`#${ch.name} deleted`) }}
                    className="hover:text-red text-[9px]"
                    title="Delete channel"
                  >
                    delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function WebhooksView() {
  return (
    <div className="p-3">
      <div className="border border-border2 rounded overflow-hidden">
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Channel', 'URL', 'Created', 'Last Triggered', 'Actions'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {WEBHOOKS.map((w) => (
              <tr key={w.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1 text-p1">{w.channel}</td>
                <td className="px-2 py-1 text-p5 text-[8px]">{w.url}</td>
                <td className="px-2 py-1 text-dim">{w.createdAt}</td>
                <td className="px-2 py-1 text-dim">{w.lastTriggered || '-'}</td>
                <td className="px-2 py-1 text-p5 flex gap-2 cursor-pointer">
                  <span className="hover:text-p4">reveal</span>
                  <span className="hover:text-amber">regenerate</span>
                  <span className="hover:text-red">delete</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SchedulerView() {
  return (
    <div className="p-3">
      <div className="border border-border2 rounded overflow-hidden">
        <table className="w-full text-[9px]">
          <thead><tr className="text-p5 border-b border-border">{['Channel', 'Message', 'Cron', 'Next Run', 'Created By', 'Actions'].map((h) => <th key={h} className="text-left px-2 py-1 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {SCHEDULED_MESSAGES.map((s) => (
              <tr key={s.id} className="border-b border-border hover:bg-faint">
                <td className="px-2 py-1 text-p1">{s.channel}</td>
                <td className="px-2 py-1 text-dim truncate max-w-[150px]">{s.preview}</td>
                <td className="px-2 py-1 text-amber text-[8px]">{s.cron}</td>
                <td className="px-2 py-1 text-dim">{s.nextRun}</td>
                <td className="px-2 py-1 text-dim">{s.createdBy}</td>
                <td className="px-2 py-1 text-red-dim cursor-pointer hover:text-red">delete</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BillingView({ isOwner }: { isOwner: boolean }) {
  if (!isOwner) {
    return (
      <div className="p-3">
        <div className="border border-amber-dim/30 bg-amber-dim/10 rounded p-4 text-center">
          <p className="text-amber text-[10px]">this section requires workspace owner access</p>
        </div>
      </div>
    )
  }
  return (
    <div className="p-3">
      <div className="border border-border2 rounded p-4 text-center">
        <p className="text-p4 text-[9px]">billing overview and payment management</p>
      </div>
    </div>
  )
}

export function AdminPanel() {
  const [activeNav, setActiveNav] = useState<AdminView>('dashboard')
  const canViewAdmin = usePermission('view_admin_panel')
  const currentUser = useStore((s) => s.currentUser)
  const isOwner = currentUser?.role === 'owner'

  const renderView = () => {
    switch (activeNav) {
      case 'dashboard': return <DashboardView />
      case 'audit-log': return canViewAdmin ? <AuditLogView /> : <NoAccessView />
      case 'members': return canViewAdmin ? <MembersView /> : <NoAccessView />
      case 'invites': return canViewAdmin ? <InvitesView /> : <NoAccessView />
      case 'key-registry': return canViewAdmin ? <KeyRegistryView /> : <NoAccessView />
      case 'channels': return <ChannelsView />
      case 'webhooks': return canViewAdmin ? <WebhooksView /> : <NoAccessView />
      case 'scheduler': return canViewAdmin ? <SchedulerView /> : <NoAccessView />
      case 'billing': return <BillingView isOwner={isOwner} />
    }
  }

  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-[190px] bg-bg border-r border-border shrink-0 overflow-y-auto p-2">
        {NAV_ITEMS.map((section) => (
          <div key={section.section} className="mb-2">
            <div className="text-p5 text-[8px] font-medium tracking-wider px-2 mb-1">{section.section}</div>
            {section.items.map((item) => (
              <div
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveNav(item.id) }}
                tabIndex={0}
                role="button"
                aria-label={item.label}
                className={`text-[9px] px-2 py-0.5 cursor-pointer ${
                  activeNav === item.id ? 'text-p0 bg-faint border-l-2 border-p1 pl-[6px]' : 'text-dim hover:bg-bg4 hover:text-p2'
                }`}
              >
                ▸ {item.label}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="h-[34px] flex items-center px-3 border-b border-border">
          <span className="text-p0 text-[10px] font-bold uppercase">{activeNav.replace('-', ' ')}</span>
        </div>
        {renderView()}
      </div>
    </div>
  )
}
