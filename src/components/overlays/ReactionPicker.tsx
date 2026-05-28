import { useStore } from '../../store'

const REACTIONS = ['+1', '-1', 'ship', 'check', 'fail', 'fire', 'rip', 'party', 'zap', 'bug']

export function ReactionPicker() {
  const reactionPickerOpen = useStore((s) => s.reactionPickerOpen)
  const setReactionPickerOpen = useStore((s) => s.setReactionPickerOpen)

  if (!reactionPickerOpen) return null

  return (
    <div className="absolute z-50 bg-bg2 border border-border3 rounded shadow-lg p-2" style={{ bottom: '200px', left: '20px' }}>
      <div className="grid grid-cols-5 gap-1">
        {REACTIONS.map((r) => (
          <button
            key={r}
            onClick={() => setReactionPickerOpen(false)}
            className="text-[9px] px-2 py-1 border border-border2 text-p4 hover:border-p4 hover:text-p1 hover:bg-bg4 transition-colors"
          >
            [{r}]
          </button>
        ))}
      </div>
      <div className="mt-1 border-t border-border pt-1">
        <input
          placeholder="search reactions..."
          className="w-full bg-bg3 text-white text-[9px] p-1 outline-none placeholder-dimmer border border-border2 rounded"
        />
      </div>
    </div>
  )
}
