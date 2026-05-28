import type { FaceQuality, ScannerStatus } from '../../lib/biometrics/FaceScanner'

interface FaceGuideFrameProps {
  quality: FaceQuality | null
  status: ScannerStatus
  framesCollected: number
  framesNeeded: number
}

function getOvalColor(status: ScannerStatus, quality: FaceQuality | null): string {
  if (status === 'idle' || status === 'waiting-for-face') return 'var(--p3)'
  if (status === 'quality-check' || status === 'capturing') {
    if (quality && quality.score >= 0.65) return 'var(--p1)'
    if (quality && quality.score >= 0.4) return 'var(--amber)'
    return 'var(--red)'
  }
  if (status === 'liveness-challenge') return 'var(--cyan)'
  if (status === 'complete') return 'var(--p0)'
  return 'var(--p3)'
}

function getStatusText(status: ScannerStatus, quality: FaceQuality | null, framesCollected: number, framesNeeded: number): string {
  switch (status) {
    case 'waiting-for-face':
      return 'position your face in the frame'
    case 'quality-check':
      return quality?.feedback || 'adjust position'
    case 'capturing':
      return `capturing ${framesCollected}/${framesNeeded}`
    case 'processing':
      return 'processing biometric...'
    case 'complete':
      return 'capture complete'
    default:
      return ''
  }
}

export function FaceGuideFrame({ quality, status, framesCollected, framesNeeded }: FaceGuideFrameProps) {
  const ovalColor = getOvalColor(status, quality)
  const isActive = status === 'liveness-challenge'
  const isCapturing = status === 'capturing'
  const progress = framesNeeded > 0 ? framesCollected / framesNeeded : 0
  const circumference = 2 * Math.PI * 148
  const dashOffset = circumference * (1 - progress)

  const showQualityBar = status === 'quality-check' || status === 'capturing'
  const qualityScore = quality?.score || 0
  const qualityPct = Math.round(qualityScore * 100)

  let barFillColor = 'var(--red)'
  if (qualityScore >= 0.65) barFillColor = 'var(--p1)'
  else if (qualityScore >= 0.4) barFillColor = 'var(--amber)'

  const statusText = getStatusText(status, quality, framesCollected, framesNeeded)
  const showOval = status !== 'idle' && status !== 'loading-models' && status !== 'starting-camera' && status !== 'error'

  if (!showOval) return null

  return (
    <svg
      className="absolute inset-0 w-full h-full z-10"
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <style>{`
          @keyframes dash-rotate {
            to { stroke-dashoffset: -24; }
          }
          @keyframes pulse-cyan {
            0%, 100% { stroke-width: 1.5; }
            50% { stroke-width: 3; }
          }
          @keyframes glow-green {
            0%, 100% { filter: drop-shadow(0 0 2px var(--p0)); }
            50% { filter: drop-shadow(0 0 6px var(--p0)); }
          }
        `}</style>
      </defs>

      <ellipse
        cx="200" cy="180"
        rx="112" ry="144"
        fill="none"
        stroke={ovalColor}
        strokeWidth={isActive ? undefined : 1.5}
        style={
          isActive
            ? { stroke: ovalColor, strokeWidth: 1.5, animation: 'pulse-cyan 1.5s ease-in-out infinite' }
            : status === 'waiting-for-face'
              ? { strokeDasharray: '8 4', animation: 'dash-rotate 1s linear infinite' }
              : isCapturing
                ? { animation: 'glow-green 1s ease-in-out infinite' }
                : {}
        }
      />

      {isCapturing && (
        <circle
          cx="200" cy="180"
          r="148"
          fill="none"
          stroke="var(--p0)"
          strokeWidth="2"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90 200 180)"
          style={{ transition: 'stroke-dashoffset 0.15s linear' }}
        />
      )}

      <line x1="88" y1="36" x2="88" y2="56" stroke="var(--p4)" strokeWidth="1.5" />
      <line x1="88" y1="36" x2="108" y2="36" stroke="var(--p4)" strokeWidth="1.5" />
      <line x1="312" y1="36" x2="312" y2="56" stroke="var(--p4)" strokeWidth="1.5" />
      <line x1="312" y1="36" x2="292" y2="36" stroke="var(--p4)" strokeWidth="1.5" />
      <line x1="88" y1="324" x2="88" y2="304" stroke="var(--p4)" strokeWidth="1.5" />
      <line x1="88" y1="324" x2="108" y2="324" stroke="var(--p4)" strokeWidth="1.5" />
      <line x1="312" y1="324" x2="312" y2="304" stroke="var(--p4)" strokeWidth="1.5" />
      <line x1="312" y1="324" x2="292" y2="324" stroke="var(--p4)" strokeWidth="1.5" />

      {statusText && (
        <text
          x="200" y="60"
          textAnchor="middle"
          fill="var(--p0)"
          fontSize="11"
          fontFamily="JetBrains Mono, monospace"
        >
          {statusText}
        </text>
      )}

      {showQualityBar && (
        <g>
          <rect x="140" y="352" width="120" height="4" rx="2" fill="var(--p5)" />
          <rect
            x="140" y="352"
            width={Math.min(qualityPct * 1.2, 120)}
            height="4"
            rx="2"
            fill={barFillColor}
            style={{ transition: 'width 0.1s linear' }}
          />
        </g>
      )}
    </svg>
  )
}
