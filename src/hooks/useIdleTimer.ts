import { useState, useEffect, useRef } from 'react'

export function useIdleTimer(timeoutMs: number = 300000) {
  const [idle, setIdle] = useState(false)
  const timerRef = useRef<number>(0)

  useEffect(() => {
    const reset = () => {
      setIdle(false)
      clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setIdle(true), timeoutMs)
    }

    const events = ['mousedown', 'keydown', 'mousemove', 'touchstart', 'wheel']
    events.forEach((e) => window.addEventListener(e, reset))
    reset()

    return () => {
      clearTimeout(timerRef.current)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [timeoutMs])

  return idle
}
