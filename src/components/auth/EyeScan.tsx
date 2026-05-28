import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '../../store/authStore'

export function EyeScan() {
  const [confirmed, setConfirmed] = useState(false)
  const beginAuth = useAuthStore((s) => s.beginAuth)
  const verifiedUser = useAuthStore((s) => s.verifiedUser)

  useEffect(() => {
    const timer = setTimeout(() => {
      setConfirmed(true)
      setTimeout(() => beginAuth('challenge'), 1200)
    }, 2500)
    return () => clearTimeout(timer)
  }, [beginAuth])

  return (
    <div className="flex items-center justify-center h-full px-4">
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="text-center"
      >
        <div className="text-p3 text-[10px] font-bold tracking-widest mb-6 uppercase">
          BIOMETRIC CONFIRMATION
        </div>

        <div className="relative inline-block mb-6">
          <svg width="140" height="140" viewBox="0 0 140 140">
            <motion.ellipse
              cx="70" cy="70" rx="50" ry="45"
              fill="none"
              stroke="var(--p2)"
              strokeWidth="2"
              initial={{ scale: 1 }}
              animate={confirmed ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 0.4 }}
            />
            <motion.circle
              cx="70" cy="70" r="22"
              fill="var(--p5)"
              stroke={confirmed ? 'var(--p0)' : 'var(--p3)'}
              strokeWidth="1"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
            {confirmed ? (
              <circle cx="70" cy="70" r="8" fill="var(--p0)" />
            ) : (
              <motion.circle
                cx="70" cy="70"
                fill="var(--p2)"
                animate={{ r: [7, 9, 7] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            )}
            <motion.line
              x1="20" y1="0" x2="120" y2="0"
              stroke="var(--cyan)"
              strokeWidth="1"
              opacity={0.4}
              animate={{ y: confirmed ? 140 : [0, 120, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            />
          </svg>
        </div>

        <div className="text-left inline-block">
          <div className="text-dimmer text-[10px] mb-1">
            IDENTITY: <span className="text-white">{verifiedUser?.username}</span>
          </div>
          <div className="text-dimmer text-[10px] mb-1">
            KEY: <span className="text-p3 text-[9px]">{verifiedUser?.fingerprint}</span>
          </div>
          <div className="text-dimmer text-[10px]">
            STATUS:{' '}
            {confirmed ? (
              <span className="text-p0">CONFIRMED ✓</span>
            ) : (
              <motion.span
                className="text-p5 inline-block"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                [ ANALYZING... ]
              </motion.span>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
