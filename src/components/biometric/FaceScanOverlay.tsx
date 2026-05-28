import { useEffect, useCallback, type KeyboardEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useFaceScanner } from '../../hooks/useFaceScanner'
import { FaceGuideFrame } from './FaceGuideFrame'
import { LivenessChallengeUI } from './LivenessChallengeUI'
import { QualityIndicator } from './QualityIndicator'

interface FaceScanOverlayProps {
  mode: 'enroll' | 'authenticate'
  username?: string
  onSuccess: (result: { token?: string; templateId?: string }) => void
  onCancel: () => void
  onError: (message: string) => void
}

export function FaceScanOverlay({ mode, username, onSuccess, onCancel, onError }: FaceScanOverlayProps) {
  const { videoRef, canvasRef, state, initialize, beginEnroll, beginAuthenticate, dispose } = useFaceScanner(mode)

  useEffect(() => {
    initialize().catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Failed to initialize camera'
      onError(message)
    })
  }, [initialize, onError])

  useEffect(() => {
    if (state.status === 'complete') {
      if (mode === 'enroll') {
        const timer = setTimeout(() => onSuccess({}), 800)
        return () => clearTimeout(timer)
      } else {
        const timer = setTimeout(() => onSuccess({ token: 'pending' }), 800)
        return () => clearTimeout(timer)
      }
    }
  }, [state.status, mode, onSuccess])

  const handleStart = useCallback(async () => {
    if (mode === 'enroll') {
      const result = await beginEnroll()
      if (result) {
        onSuccess({ templateId: result.templateId })
      } else if (state.status === 'error') {
        onError(state.errorMessage || 'Enrollment failed')
      }
    } else if (username) {
      const result = await beginAuthenticate(username)
      if (result) {
        onSuccess({ token: result.token })
      } else if (state.status === 'error') {
        onError(state.errorMessage || 'Authentication failed')
      }
    }
  }, [mode, username, beginEnroll, beginAuthenticate, onSuccess, onError, state.status, state.errorMessage])

  const handleCancel = useCallback(() => {
    dispose()
    onCancel()
  }, [dispose, onCancel])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel()
    }
    window.addEventListener('keydown', handler as unknown as EventListener)
    return () => window.removeEventListener('keydown', handler as unknown as EventListener)
  }, [handleCancel])

  const activeChallenge = state.status === 'liveness-challenge' && state.challenge ? state.challenge : null
  const challengeCompleted = activeChallenge?.completed || false

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ backgroundColor: 'rgba(5,9,5,0.95)' }}
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-border2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-p0 text-[11px] font-bold uppercase">Face Scan</span>
          <span className="text-p4 text-[9px]">[{mode === 'enroll' ? 'enrollment' : 'verification'}]</span>
        </div>
        <button
          onClick={handleCancel}
          className="text-p4 text-[14px] hover:text-p0 transition-colors bg-transparent border-0 cursor-pointer"
        >
          ×
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="relative" style={{ width: 480, height: 480 }}>
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover rounded"
            style={{ transform: 'scaleX(-1)' }}
            playsInline
            muted
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full"
            style={{ display: 'none' }}
          />
          <FaceGuideFrame
            quality={state.quality}
            status={state.status}
            framesCollected={state.framesCollected}
            framesNeeded={state.framesNeeded}
          />

          <AnimatePresence>
            {activeChallenge && (
              <LivenessChallengeUI
                challenge={activeChallenge}
                completed={challengeCompleted}
                timeoutMs={activeChallenge.timeoutMs}
                startedAt={activeChallenge.startedAt}
              />
            )}
          </AnimatePresence>

          <QualityIndicator quality={state.quality} />

          {state.status === 'processing' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-bg/70">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="text-p0 text-[24px]"
              >
                ▶
              </motion.div>
              <span className="text-p0 text-[11px] ml-3">verifying identity...</span>
            </div>
          )}

          {state.status === 'complete' && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 z-20 flex items-center justify-center bg-bg/70"
            >
              <span className="text-p0 text-[24px] font-bold">✓ verified</span>
            </motion.div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 px-4 py-3 border-t border-border2 shrink-0">
        {state.status === 'loading-models' && (
          <span className="text-p5 text-[10px]">
            loading biometric models<span className="animate-pulse">...</span>
          </span>
        )}
        {state.status === 'starting-camera' && (
          <span className="text-p5 text-[10px]">
            starting camera<span className="animate-pulse">...</span>
          </span>
        )}
        {state.status === 'idle' && (
          <button
            onClick={handleStart}
            className="px-4 py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
          >
            {mode === 'enroll' ? 'START ENROLLMENT' : 'START VERIFICATION'}
          </button>
        )}
        {state.status === 'error' && (
          <div className="flex items-center gap-3">
            <span className="text-red text-[10px]">{state.errorMessage || 'An error occurred'}</span>
            <button
              onClick={handleCancel}
              className="px-3 py-1 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
            >
              TRY AGAIN
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
}
