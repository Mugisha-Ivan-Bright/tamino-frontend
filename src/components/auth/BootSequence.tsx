import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../../store'

const BOOT_LINES = [
  'tamino v2.1.0 · initializing...',
  '▶ loading crypto module.............. ok',
  '▶ connecting to mesh network......... ok',
  '▶ resolving workspace nodes.......... ok [47 peers]',
  '▶ checking invite registry........... ok',
  '▶ preparing auth challenge........... ok',
  '────────────────────────────────────────',
  'identity verification required.',
]

export function BootSequence() {
  const [visibleLines, setVisibleLines] = useState(0)
  const [showCursor, setShowCursor] = useState(false)
  const setAuthStage = useStore((s) => s.setAuthStage)

  useEffect(() => {
    if (visibleLines < BOOT_LINES.length) {
      const timer = setTimeout(() => setVisibleLines((v) => v + 1), 250 + Math.random() * 200)
      return () => clearTimeout(timer)
    } else {
      const timer = setTimeout(() => setShowCursor(true), 400)
      return () => clearTimeout(timer)
    }
  }, [visibleLines])

  useEffect(() => {
    if (!showCursor) return
    const autoAdvance = setTimeout(() => {
      setAuthStage('fingerprint')
    }, 1000)
    const handleKey = () => {
      setAuthStage('fingerprint')
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      clearTimeout(autoAdvance)
      window.removeEventListener('keydown', handleKey)
    }
  }, [showCursor, setAuthStage])

  return (
    <div className="flex items-center justify-center h-full">
      <div className="font-mono text-sm leading-7">
        <AnimatePresence>
          {BOOT_LINES.slice(0, visibleLines).map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.15 }}
              className={`whitespace-nowrap ${
                i >= BOOT_LINES.length - 2
                  ? 'text-p3'
                  : line.startsWith('tamino')
                    ? 'text-p0'
                    : line.includes('ok')
                      ? 'text-p2'
                      : 'text-white'
              }`}
            >
              {line}
            </motion.div>
          ))}
        </AnimatePresence>
        {showCursor && (
          <span className="text-p0 animate-blink">▋</span>
        )}
      </div>
    </div>
  )
}
