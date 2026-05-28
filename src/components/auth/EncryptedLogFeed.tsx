import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const NAMES = ['kai.morgan', 'zara.osei', 'luca.ferrari', 'nova.patel', 'rex.tanaka', 'mira.santos', 'deploybot', 'system']
const NODES = ['node:us-east-1a', 'node:us-west-2b', 'node:eu-west-1a', 'node:ap-southeast-1a']
const HEX_CHARS = '0123456789abcdef'

function randHex(len: number) {
  let s = ''
  for (let i = 0; i < len; i++) s += HEX_CHARS[Math.floor(Math.random() * 16)]
  return s
}

function randomLine() {
  const r = Math.random()
  const t = new Date().toLocaleTimeString('en-US', { hour12: false })
  if (r < 0.15) {
    const name = NAMES[Math.floor(Math.random() * NAMES.length)]
    const len = 8 + Math.floor(Math.random() * 20)
    return `[${t}] ${name} · ${'█'.repeat(len)}`
  }
  if (r < 0.25) {
    const n1 = randHex(8)
    const n2 = randHex(10)
    const n3 = randHex(7)
    return `[${t}] ${n1} · ${n2} → ${n3} · ${'█'.repeat(16)} [ENC:AES-256-GCM]`
  }
  if (r < 0.35) {
    return `[${t}] 0x${randHex(6)} · HMAC:verified · payload:${randHex(3)}b · nonce:${randHex(4)}`
  }
  if (r < 0.45) {
    const name = NAMES[Math.floor(Math.random() * NAMES.length)]
    const len = 8 + Math.floor(Math.random() * 15)
    return `[${t}] ${name} · ${'█'.repeat(len)}`
  }
  if (r < 0.6) {
    const node = NODES[Math.floor(Math.random() * NODES.length)]
    const rtt = 8 + Math.floor(Math.random() * 30)
    const up = 400 + Math.floor(Math.random() * 600)
    const down = (0.8 + Math.random() * 1.5).toFixed(1)
    return `[${t}] ${node} · RTT:${rtt}ms · frames:↑${up} ↓${down}k`
  }
  if (r < 0.7) {
    return `[${t}] ${randHex(10)} → encrypted payload · AES-256 · iv:${randHex(4)}`
  }
  if (r < 0.8) {
    const name = NAMES[Math.floor(Math.random() * NAMES.length)]
    return `[${t}] ${name} · decrypting · ${randHex(8)} · [ok]`
  }
  return `[${t}] ${randHex(4)} · sequence:${randHex(6)} · ack:${randHex(4)} · ${'█'.repeat(6)}`
}

export function EncryptedLogFeed() {
  const [lines, setLines] = useState<{ text: string; flash: string | null }[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const initial = Array.from({ length: 30 }, () => ({
      text: randomLine(),
      flash: null as string | null,
    }))
    setLines(initial)

    const interval = setInterval(() => {
      const flashColors: (string | null)[] = ['cyan', 'amber', null, null, null]
      const flash = flashColors[Math.floor(Math.random() * flashColors.length)]
      setLines((prev) => [...prev.slice(-200), { text: randomLine(), flash }])
    }, 400 + Math.random() * 400)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines])

  return (
    <div className="flex flex-col h-full bg-bg1 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-1 border-b border-border shrink-0">
        <span className="text-p1 text-[10px]">tamino.dev</span>
        <span className="text-dimmer text-[10px]">·</span>
        <span className="text-dimmer text-[10px]">mesh:live</span>
        <span className="text-dimmer text-[10px]">·</span>
        <span className="text-p1 text-[10px]">47 nodes</span>
        <span className="text-dimmer text-[10px]">·</span>
        <span className="text-amber text-[10px]">[ENCRYPTED]</span>
        <span className="w-1.5 h-1.5 rounded-full bg-p1 ml-auto animate-pulse" />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <AnimatePresence>
          {lines.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                color: line.flash === 'cyan' ? 'var(--cyan)' : line.flash === 'amber' ? 'var(--amber)' : 'var(--dim)',
              }}
              transition={{ duration: 0.2 }}
              className="text-[10px] leading-[18px] whitespace-nowrap"
            >
              {line.text}
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
