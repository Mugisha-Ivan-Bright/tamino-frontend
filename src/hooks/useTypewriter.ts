import { useState, useEffect, useCallback } from 'react'

export function useTypewriter(text: string, speed: number = 15, onComplete?: () => void) {
  const [displayed, setDisplayed] = useState('')
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    if (idx < text.length) {
      const timer = setTimeout(() => {
        setDisplayed(text.slice(0, idx + 1))
        setIdx(idx + 1)
      }, speed)
      return () => clearTimeout(timer)
    } else if (onComplete) {
      onComplete()
    }
  }, [idx, text, speed, onComplete])

  const reset = useCallback(() => {
    setDisplayed('')
    setIdx(0)
  }, [])

  return { displayed, isComplete: idx >= text.length, reset }
}
