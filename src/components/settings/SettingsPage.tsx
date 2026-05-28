import { useState } from 'react'
import { useStore } from '../../store'
import { ThemeSwitcher } from './ThemeSwitcher'

const STATUS_OPTIONS = ['[coding]', '[afk]', '[reviewing]', '[deploying]', '[in-meeting]', '[focus]', '[off]']

export function SettingsPage() {
  const currentUser = useStore((s) => s.currentUser)
  const [statusPrefix, setStatusPrefix] = useState('[focus]')
  const [statusText, setStatusText] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [ghostMode, setGhostMode] = useState(false)

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="h-[34px] flex items-center px-3 border-b border-border shrink-0">
          <span className="text-p0 text-[10px] font-bold uppercase">Settings</span>
        </div>

        <div className="p-4 space-y-6 max-w-2xl">
          <section>
            <h2 className="text-p1 text-[10px] font-bold mb-2 uppercase tracking-wider">Profile</h2>
            <div className="bg-bg2 border border-border2 rounded p-3 space-y-1 text-[9px]">
              <div><span className="text-p4">username:    </span><span className="text-dim">{currentUser?.username}</span></div>
              <div><span className="text-p4">fingerprint: </span><span className="text-p3 text-[8px]">{currentUser?.fingerprint}</span></div>
              <button className="text-p5 text-[8px] border border-p5 px-1 py-0.5 hover:border-p4">[ regenerate key ]</button>
              <div><span className="text-p4">status:      </span><span className="text-p2">● active</span></div>
              <button className="text-p5 text-[8px] border border-p5 px-1 py-0.5 hover:border-p4">[ set custom status ]</button>
            </div>
          </section>

          <section>
            <h2 className="text-p1 text-[10px] font-bold mb-2 uppercase tracking-wider">Theme</h2>
            <ThemeSwitcher />
          </section>

          <section>
            <h2 className="text-p1 text-[10px] font-bold mb-2 uppercase tracking-wider">Keybindings</h2>
            <div className="bg-bg2 border border-border2 rounded p-3">
              <div className="text-p5 text-[9px]">Click a binding to reassign. All default keybindings are active.</div>
              <div className="mt-2 space-y-1">
                {[
                  { action: 'focus down', key: 'j' },
                  { action: 'focus up', key: 'k' },
                  { action: 'compose', key: 'i' },
                  { action: 'command palette', key: 'ctrl+k' },
                  { action: 'help', key: '?' },
                  { action: 'thread', key: 't' },
                  { action: 'react', key: 'r' },
                ].map((kb) => (
                  <div key={kb.action} className="flex items-center justify-between text-[9px] py-0.5 cursor-pointer hover:bg-faint px-1">
                    <span className="text-dim">{kb.action}</span>
                    <span className="text-p2 bg-bg4 border border-border2 px-1">{kb.key}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-p1 text-[10px] font-bold mb-2 uppercase tracking-wider">Notifications</h2>
            <div className="bg-bg2 border border-border2 rounded p-3 space-y-1.5 text-[9px]">
              {['mentions', 'threads', 'all messages', 'DMs', 'webhook events'].map((n) => (
                <label key={n} className="flex items-center gap-2 cursor-pointer">
                  <span className="text-p4">[x]</span>
                  <span className="text-dim">{n}</span>
                </label>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-p1 text-[10px] font-bold mb-2 uppercase tracking-wider">Presence</h2>
            <div className="bg-bg2 border border-border2 rounded p-3 space-y-2 text-[9px]">
              <label className="flex items-center gap-2 cursor-pointer">
                <span onClick={() => setGhostMode(!ghostMode)} className="text-p4 cursor-pointer">
                  {ghostMode ? '[x]' : '[ ]'}
                </span>
                <span className="text-dim">ghost mode (appear offline)</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-p4">status:</span>
                <select
                  value={statusPrefix}
                  onChange={(e) => setStatusPrefix(e.target.value)}
                  className="bg-bg3 text-white text-[9px] border border-border2 rounded p-0.5 outline-none"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                <input
                  value={statusText}
                  onChange={(e) => setStatusText(e.target.value.slice(0, 30))}
                  placeholder="custom status..."
                  className="flex-1 bg-bg3 text-white text-[9px] border border-border2 rounded p-0.5 outline-none placeholder-dimmer"
                />
              </div>
              {statusText && (
                <div className="text-p5 text-[8px]">
                  Preview: {statusPrefix} {statusText}
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-red text-[10px] font-bold mb-2 uppercase tracking-wider">Danger zone</h2>
            <div className="bg-bg2 border border-red-dim rounded p-3 space-y-2">
              <div className="text-[9px] text-dim">Deactivating your account is irreversible.</div>
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder='type CONFIRM to proceed'
                className="w-full bg-bg3 text-white text-[9px] border border-border2 rounded p-1 outline-none placeholder-dimmer"
              />
              <button
                disabled={confirmText !== 'CONFIRM'}
                className="text-[9px] border border-red text-red px-2 py-0.5 hover:bg-red-dim disabled:opacity-30"
              >
                [ deactivate account ]
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
