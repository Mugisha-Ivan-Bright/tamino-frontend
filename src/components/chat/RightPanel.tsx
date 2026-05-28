import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../../store'
import { ThreadPanel } from './ThreadPanel'

function MembersPanel() {
  const channels = useStore((s) => s.channels)
  return (
    <div className="p-2 space-y-1">
      {channels.filter((ch) => !ch.deleted).map((ch) => (
        <div key={ch.id} className="flex items-center gap-2 text-[10px] py-1">
          <span className="w-2 h-2 rounded-full bg-bg5 border border-border3" />
          <span className="flex-1 truncate"># {ch.name}</span>
          <span className="text-dim text-[8px]">{ch.memberCount} members</span>
        </div>
      ))}
    </div>
  )
}

function generateRandomart(fp: string): string {
  if (!fp) return ''
  const match = fp.match(/^SHA256:(.+)$/)
  const hash = match ? match[1] : fp
  let seed = 0
  for (let i = 0; i < hash.length; i++) seed = (seed * 31 + hash.charCodeAt(i)) | 0
  const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }

  const w = 17, h = 9
  const grid: string[][] = Array.from({ length: h }, () => Array(w).fill(' '))
  let x = (Math.abs(seed) % 7) + 5
  let y = 4
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  const chars = ['.', 'o', '=', '+', '*', 'B', 'O', 'X', '@', '%', '&', '#', '/', '^', 'S', 'E']

  grid[y][x] = 'S'

  for (let step = 0; step < 64; step++) {
    const dir = dirs[Math.floor(rng() * 4)]
    const nx = x + dir[0]
    const ny = y + dir[1]
    if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
      x = nx; y = ny
    }
    if (grid[y][x] === ' ') {
      grid[y][x] = chars[Math.floor(rng() * (chars.length - 2))]
    }
  }
  grid[y][x] = 'E'

  return grid.map((row) => row.join('')).join('\n')
}

function ProfilePanel() {
  const activeDM = useStore((s) => s.activeDM)
  const setFlashMessage = useStore((s) => s.setFlashMessage)

  if (!activeDM) return null

  const currentUser = useStore((s) => s.currentUser)
  const channels = useStore((s) => s.channels)
  if (!activeDM) return null

  const fingerprint = ''
  const randomart = generateRandomart(fingerprint)
  const sharedChannels = channels.filter((ch) => ch.memberCount > 0 && !ch.deleted)

  const copyFingerprint = () => {
    if (!fingerprint) return
    navigator.clipboard.writeText(fingerprint).then(() => {
      setFlashMessage('fingerprint copied')
    })
  }

  return (
    <div className="p-2 text-[10px] space-y-2">
      <div className="flex items-center gap-2">
        <span className={`w-2.5 h-2.5 rounded-full ${
          activeDM.status === 'online' ? 'bg-p2' : activeDM.status === 'away' ? 'bg-amber' : 'bg-bg5 border border-border3'
        }`} />
        <span className="text-p0 text-[11px] font-bold">● {activeDM.with}</span>
      </div>

      <div className="border-b border-border pb-2 space-y-0.5">
        <div className="flex justify-between"><span className="text-p4">role</span><span className="text-dim">{currentUser?.role ?? 'member'}</span></div>
        <div className="flex justify-between"><span className="text-p4">status</span><span className="text-dim">{activeDM.status}</span></div>
      </div>

      <div className="border-b border-border pb-2">
        <div className="text-p4 mb-1 font-medium">SSH KEY</div>
        <div className="text-p5 text-[9px]">fingerprint</div>
        <div className="text-dim text-[9px] font-mono break-all">{fingerprint}</div>
        {randomart && (
          <pre className="mt-1 bg-bg3 text-p4 text-[8px] border border-border2 rounded p-1 font-mono leading-[1.2]">
            ┌─────────────┐
{randomart.split('\n').map((line) => (
  `│${line.padEnd(17, ' ')}│\n`
)).join('')}            └─────────────┘
          </pre>
        )}
        <button
          onClick={copyFingerprint}
          className="mt-1 text-p5 text-[8px] border border-border2 px-1 py-0.5 hover:border-p4"
        >
          [ copy fingerprint ]
        </button>
      </div>

      <div>
        <div className="text-p4 mb-1 font-medium">SHARED CHANNELS</div>
        {sharedChannels.slice(0, 3).map((ch) => (
          <div key={ch.id} className="flex justify-between text-[9px] py-0.5">
            <span className="text-dim"># {ch.name}</span>
            <span className="text-p5">{ch.memberCount} members</span>
          </div>
        ))}
      </div>

      <div className="border-t border-border pt-2">
        <button className="text-p5 text-[8px] border border-border2 px-1 py-0.5 cursor-default dimmer w-full">
          [ open dm ] (already in dm)
        </button>
      </div>
    </div>
  )
}

const panels: Record<string, { title: string; component: React.FC }> = {
  members: { title: 'Members', component: MembersPanel },
  canvas: { title: 'Canvas', component: () => <div className="p-3 text-p5 text-[10px] text-center">Canvas — runbook markdown editor</div> },
  files: { title: 'Files', component: () => <div className="p-3 text-p5 text-[10px] text-center">Files</div> },
  pinned: { title: 'Pinned', component: () => <div className="p-3 text-p5 text-[10px] text-center">Pinned</div> },
  profile: { title: 'Profile', component: ProfilePanel },
}

export function RightPanel() {
  const rightPanel = useStore((s) => s.rightPanel)
  const setRightPanel = useStore((s) => s.setRightPanel)

  if (rightPanel === 'thread') {
    return <ThreadPanel />
  }

  const panel = rightPanel ? panels[rightPanel] : null

  return (
    <AnimatePresence>
      {panel && (
        <motion.div
          initial={{ x: 240, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 240, opacity: 0 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="w-[240px] bg-bg border-l border-border shrink-0 overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
            <span className="text-dim text-[10px] font-medium">{panel.title}</span>
            <button
              onClick={() => setRightPanel(null)}
              className="text-p4 hover:text-p2 text-[10px]"
              aria-label="Close panel"
            >
              ×
            </button>
          </div>
          <div className="flex gap-2 px-3 py-1 border-b border-border">
            {['info', 'pinned', 'files'].map((tab) => (
              <span key={tab} className="text-p5 text-[8px] cursor-pointer hover:text-p4 uppercase">{tab}</span>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            <panel.component />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
