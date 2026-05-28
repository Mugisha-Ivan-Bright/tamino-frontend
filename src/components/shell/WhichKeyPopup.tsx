import { useStore } from '../../store'

export function WhichKeyPopup() {
  const whichKeyPending = useStore((s) => s.whichKeyPending)
  const whichKeyVisible = useStore((s) => s.whichKeyVisible)

  if (!whichKeyVisible) return null

  const items = [
    { key: 'b', label: 'sidebar focus' },
    { key: 'c', label: 'channels' },
    { key: 'd', label: 'direct messages' },
    { key: 'a', label: 'activity' },
    { key: 'p', label: 'admin panel' },
    { key: 's', label: 'settings' },
  ]

  return (
    <div className="absolute bottom-[20px] left-0 z-50 bg-bg2 border border-border3 rounded shadow-lg p-2 ml-1 mb-1">
      <div className="text-amber text-[9px] mb-1">g · {whichKeyPending}_</div>
      <div className="border-t border-border mb-1" />
      {items.map((item) => (
        <div key={item.key} className="flex items-center gap-3 text-[9px] py-0.5">
          <span className="text-dim w-4 text-right">{item.key}</span>
          <span className="text-p4">{item.label}</span>
        </div>
      ))}
    </div>
  )
}
