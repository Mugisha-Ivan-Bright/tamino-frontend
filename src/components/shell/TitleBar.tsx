import { useStore } from '../../store'

export function TitleBar() {
  const workspace = useStore((s) => s.workspace)
  const currentUser = useStore((s) => s.currentUser)
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen)
  const notificationsOpen = useStore((s) => s.notificationsOpen)
  const setNotificationsOpen = useStore((s) => s.setNotificationsOpen)
  const setHelpOpen = useStore((s) => s.setHelpOpen)
  const setActiveView = useStore((s) => s.setActiveView)

  const initials = currentUser?.username.slice(0, 2).toUpperCase() || '??'

  return (
    <div className="flex items-center h-[26px] bg-bg border-b border-border px-2 gap-3 shrink-0">
      <div className="flex items-center gap-1 min-w-0">
        <span className="text-p0 text-[10px]">▶</span>
        <span className="text-p1 text-[10px] font-bold">{workspace?.name ?? '...'}</span>
        <span className="text-p4 text-[8px] border border-p5 rounded px-1">pro</span>
      </div>
      <div className="flex items-center gap-1 text-dim">
        <span className="cursor-pointer hover:text-p2 text-[10px]">←</span>
        <span className="cursor-pointer hover:text-p2 text-[10px]">→</span>
      </div>
      <div
        className="flex-1 mx-2 max-w-[300px]"
        onClick={() => setCommandPaletteOpen(true)}
      >
        <div className="flex items-center bg-bg3 border border-border2 rounded px-2 py-0.5 cursor-pointer hover:border-p5">
          <span className="text-p5 text-[9px]">/ jump  [ctrl+k]</span>
        </div>
      </div>
      <div className="flex items-center gap-2 ml-auto">
        <button
          onClick={() => setNotificationsOpen(!notificationsOpen)}
          className="text-dim hover:text-p2 text-[10px] relative"
          aria-label="Toggle notifications"
        >
          [~]
          <span className="absolute -top-1 -right-2 w-1.5 h-1.5 rounded-full bg-amber animate-pulse" />
        </button>
        <button onClick={() => setHelpOpen(true)} className="text-dim hover:text-p2 text-[10px]" aria-label="Help">
          [?]
        </button>
        <button onClick={() => setActiveView('admin')} className="text-dim hover:text-p2 text-[10px]" aria-label="Admin">
          [#]
        </button>
        <div className="w-[18px] h-[18px] rounded bg-p5 border border-p4 flex items-center justify-center text-[8px] text-dim font-bold">
          {initials}
        </div>
      </div>
    </div>
  )
}
