import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../store'

function LatencySparkline() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [latency, setLatency] = useState(14)
  const pointsRef = useRef<number[]>([])

  useEffect(() => {
    const interval = setInterval(() => {
      const spike = Math.random() < 0.08
      const val = spike ? 50 + Math.random() * 100 : 8 + Math.random() * 27
      setLatency(Math.round(val))
      pointsRef.current = [...pointsRef.current.slice(-19), val]
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const pts = pointsRef.current
    ctx.clearRect(0, 0, 40, 14)
    if (pts.length < 2) return
    const max = Math.max(...pts, 50)
    const min = Math.min(...pts, 0)
    const range = max - min || 1

    ctx.strokeStyle = latency < 50 ? 'var(--p2)' : latency < 200 ? 'var(--amber)' : 'var(--red)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < pts.length; i++) {
      const x = (i / (pts.length - 1)) * 38
      const y = 12 - ((pts[i] - min) / range) * 10
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()
  }, [latency])

  const color = latency < 50 ? 'text-p2' : latency < 200 ? 'text-amber' : 'text-red'

  return (
    <span className="flex items-center gap-1">
      <canvas ref={canvasRef} width={40} height={14} className="inline-block" />
      <span className={`text-[10px] ${color}`}>{latency}ms</span>
    </span>
  )
}

export function StatusBar() {
  const mode = useStore((s) => s.mode)
  const activeChannel = useStore((s) => s.activeChannel)
  const activeDM = useStore((s) => s.activeDM)
  const workspace = useStore((s) => s.workspace)
  const setHelpOpen = useStore((s) => s.setHelpOpen)
  const whichKeyPending = useStore((s) => s.whichKeyPending)

  const modeColors: Record<string, string> = {
    NORMAL: 'bg-p6 text-p2 border-p5',
    INSERT: 'bg-faint text-p0 border-p3',
    COMMAND: 'bg-[#1a1400] text-amber border-amber-dim',
    VISUAL: 'bg-cyan-dim text-cyan border-cyan-dim',
  }

  const activeThread = useStore((s) => s.activeThread)

  const channelName = activeChannel ? `# ${activeChannel.name}` : activeDM ? `@ ${activeDM.with}` : ''
  const threadSuffix = activeThread ? '  [thread open]' : ''

  return (
    <div className="flex items-center h-[20px] bg-bg2 border-t border-border px-1 gap-0 shrink-0">
      <div className={`flex items-center gap-1 px-1.5 py-0.5 border-r border-border ${modeColors[mode]}`}>
        <span className="text-[9px] font-medium">{mode}</span>
      </div>
      {whichKeyPending && (
        <div className="flex items-center gap-1 px-1.5 border-r border-border">
          <span className="text-amber text-[9px]">g·{whichKeyPending}_</span>
        </div>
      )}
      {channelName && (
        <div className="flex items-center gap-1 px-1.5 border-r border-border">
          <span className="text-dim text-[9px]">{channelName}{threadSuffix}</span>
        </div>
      )}
      <div className="flex-1 px-1.5 border-r border-border">
        <span className="text-p5 text-[8px]">
          j/k navigate  i compose  t thread  r react
        </span>
      </div>
      <div className="px-1.5 border-r border-border">
        <span className="text-p5 text-[8px]">
          g·c channels  g·d dms  g·a activity  g·p admin
        </span>
      </div>
      <div className="flex items-center gap-2 px-2 ml-auto">
        <span className="w-1.5 h-1.5 rounded-full bg-p1 animate-pulse" />
        <LatencySparkline />
        <span className="text-p5 text-[9px] cursor-pointer" onClick={() => setHelpOpen(true)}>? help</span>
        <span className="text-p5 text-[9px]">{workspace?.name ?? ''}</span>
      </div>
    </div>
  )
}
