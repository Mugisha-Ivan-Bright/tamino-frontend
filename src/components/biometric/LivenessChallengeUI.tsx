import { motion, AnimatePresence } from 'framer-motion'
import type { Challenge } from '../../lib/biometrics/LivenessChallenge'

interface LivenessChallengeUIProps {
  challenge: Challenge | null
  completed: boolean
  timeoutMs: number
  startedAt: number
}

function ChallengeIndicator({ type }: { type: string }) {
  switch (type) {
    case 'blink':
      return (
        <motion.svg width="80" height="40" viewBox="0 0 80 40" className="mx-auto">
          <motion.ellipse cx="25" cy="20" rx="15" ry="10" fill="none" stroke="var(--p0)" strokeWidth="1.5"
            animate={{ ry: [10, 1, 10] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.ellipse cx="55" cy="20" rx="15" ry="10" fill="none" stroke="var(--p0)" strokeWidth="1.5"
            animate={{ ry: [10, 1, 10] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.1 }}
          />
        </motion.svg>
      )
    case 'turn-left':
      return (
        <motion.svg width="60" height="40" viewBox="0 0 60 40" className="mx-auto">
          <motion.path
            d="M40 20 L10 20 L18 12 M10 20 L18 28"
            fill="none" stroke="var(--p0)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            animate={{ x: [-5, 0, -5] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.svg>
      )
    case 'turn-right':
      return (
        <motion.svg width="60" height="40" viewBox="0 0 60 40" className="mx-auto">
          <motion.path
            d="M20 20 L50 20 L42 12 M50 20 L42 28"
            fill="none" stroke="var(--p0)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            animate={{ x: [5, 0, 5] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.svg>
      )
    case 'smile':
      return (
        <motion.svg width="60" height="30" viewBox="0 0 60 30" className="mx-auto">
          <motion.path
            d="M10 15 Q30 28 50 15"
            fill="none" stroke="var(--p0)" strokeWidth="2" strokeLinecap="round"
            animate={{ d: ['M10 15 Q30 28 50 15', 'M10 15 Q30 20 50 15'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.svg>
      )
    case 'look-up':
      return (
        <motion.svg width="40" height="50" viewBox="0 0 40 50" className="mx-auto">
          <motion.path
            d="M20 40 L20 10 L12 18 M20 10 L28 18"
            fill="none" stroke="var(--p0)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            animate={{ y: [3, 0, 3] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.svg>
      )
    default:
      return null
  }
}

function CountdownRing({ elapsed, timeout }: { elapsed: number; timeout: number }) {
  const remaining = Math.max(0, timeout - elapsed)
  const pct = remaining / timeout
  const circumference = 2 * Math.PI * 14
  const dashOffset = circumference * (1 - pct)

  let color = 'var(--p1)'
  if (pct < 0.25) color = 'var(--red)'
  else if (pct < 0.5) color = 'var(--amber)'

  return (
    <svg width="36" height="36" viewBox="0 0 36 36">
      <circle cx="18" cy="18" r="14" fill="none" stroke="var(--p5)" strokeWidth="3" />
      <circle
        cx="18" cy="18" r="14"
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        transform="rotate(-90 18 18)"
        style={{ transition: 'stroke-dashoffset 0.3s linear' }}
      />
      <text x="18" y="21" textAnchor="middle" fill="var(--p0)" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {Math.ceil(remaining / 1000)}
      </text>
    </svg>
  )
}

export function LivenessChallengeUI({ challenge, completed, timeoutMs, startedAt }: LivenessChallengeUIProps) {
  if (!challenge) return null

  const elapsed = Date.now() - startedAt

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-bg/60"
      >
        <div className="flex items-center gap-3 mb-4">
          <span className="text-2xl text-p0">{challenge.icon}</span>
          <span className="text-[14px] text-p0 font-bold">{challenge.instruction}</span>
        </div>

        <ChallengeIndicator type={challenge.type} />

        <div className="mt-4">
          {completed ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 15 }}
              className="text-p0 text-[20px]"
            >
              ✓
            </motion.div>
          ) : (
            <CountdownRing elapsed={elapsed} timeout={timeoutMs} />
          )}
        </div>

        {completed && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-p0 text-[11px] mt-2"
          >
            done ✓
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  )
}
