import type { FaceQuality } from '../../lib/biometrics/FaceScanner'

function Bar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100)
  let barColor = 'var(--red)'
  if (value >= 0.65) barColor = 'var(--p1)'
  else if (value >= 0.4) barColor = 'var(--amber)'

  return (
    <div className="flex items-center gap-1">
      <span className="text-p4 w-[52px] shrink-0 text-[9px] leading-4">{label}</span>
      <div className="flex-1 h-[6px] bg-p5 rounded-sm overflow-hidden" style={{ minWidth: 60 }}>
        <div
          className="h-full rounded-sm transition-all duration-150"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
      <span className="text-p2 text-[9px] w-[30px] text-right leading-4">{value.toFixed(2)}</span>
    </div>
  )
}

export function QualityIndicator({ quality }: { quality: FaceQuality | null }) {
  if (!quality) return null

  return (
    <div className="absolute bottom-2 right-2 bg-bg/90 border border-border2 rounded p-2 w-[160px] z-20">
      <div className="text-p4 text-[9px] font-bold mb-1 leading-4">QUALITY</div>
      <div className="border-t border-border mb-1" />
      <Bar value={quality.faceSize} label="size" />
      <Bar value={quality.isCentered ? 1 : 0.5} label="center" />
      <Bar value={quality.isFrontal ? 1 : 0.5} label="frontal" />
      <Bar value={quality.brightness} label="bright" />
      <Bar value={quality.sharpness} label="sharp" />
      <div className="border-t border-border mt-1 mb-1" />
      <Bar value={quality.score} label="overall" />
    </div>
  )
}
