import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'
import api from '../../lib/api'
import { BiometricAuthModal } from '../biometric/BiometricAuthModal'
import { BiometricEnrollment } from '../biometric/BiometricEnrollment'
import { useBiometricStore } from '../../store/biometricStore'
import type { FaceTemplateResponse } from '../../types/biometric'
import type { WebAuthnCredentialInfo } from '../../lib/biometrics/WebAuthnClient'

export function BiometricAuthGate() {
  const setAuthStage = useStore((s) => s.setAuthStage)
  const currentUser = useStore((s) => s.currentUser)
  const openEnrollment = useBiometricStore((s) => s.openEnrollment)
  const [checking, setChecking] = useState(true)
  const [hasBiometric, setHasBiometric] = useState(false)
  const [biometricSkipped, setBiometricSkipped] = useState(false)

  useEffect(() => {
    const check = async () => {
      try {
        const [faceRes, credRes] = await Promise.allSettled([
          api.get<FaceTemplateResponse[]>('/auth/biometric/face/templates'),
          api.get<WebAuthnCredentialInfo[]>('/auth/biometric/webauthn/credentials'),
        ])
        const faceEnrolled = faceRes.status === 'fulfilled' && faceRes.value.data.some((t) => !t.revoked)
        const credEnrolled = credRes.status === 'fulfilled' && credRes.value.data.length > 0
        setHasBiometric(faceEnrolled || credEnrolled)
      } catch {
        setHasBiometric(false)
      } finally {
        setChecking(false)
      }
    }
    check()
  }, [])

  const handleBiometricSuccess = useCallback((token: string) => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('tamino_session', token)
    }
    setAuthStage('authenticated')
  }, [setAuthStage])

  const handleSkipBiometric = useCallback(() => {
    setBiometricSkipped(true)
    setAuthStage('authenticated')
  }, [setAuthStage])

  const handleProceedToChallenge = useCallback(() => {
    setAuthStage('authenticated')
  }, [setAuthStage])

  const handleEnrollNow = useCallback(() => {
    openEnrollment()
  }, [openEnrollment])

  if (checking) {
    return (
      <div className="flex items-center justify-center h-full px-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-p5 text-[10px]"
        >
          checking biometric availability<span className="animate-pulse">...</span>
        </motion.div>
      </div>
    )
  }

  if (hasBiometric && !biometricSkipped) {
    return (
      <div className="flex items-center justify-center h-full px-4">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
        >
          <BiometricAuthModal
            username={currentUser?.username || ''}
            onSuccess={handleBiometricSuccess}
            onSkip={handleSkipBiometric}
          />
        </motion.div>
      </div>
    )
  }

  return (
    <>
      <BiometricEnrollment />
      <PostAuthEnrollmentPrompt
        onEnrollNow={handleEnrollNow}
        onMaybeLater={handleProceedToChallenge}
      />
    </>
  )
}

function PostAuthEnrollmentPrompt({
  onEnrollNow,
  onMaybeLater,
}: {
  onEnrollNow: () => void
  onMaybeLater: () => void
}) {
  return (
    <div className="flex items-center justify-center h-full px-4">
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="w-full max-w-md"
      >
        <div className="border border-border2 rounded p-5 bg-bg2">
          <div className="text-p1 text-[11px] font-bold mb-4">tamino · security setup</div>
          <div className="border-t border-border mb-4" />
          <div className="text-dim text-[10px] mb-4 leading-5">
            Set up biometric sign-in for faster access next time?
          </div>
          <div className="flex gap-2">
            <button
              onClick={onEnrollNow}
              className="flex-1 py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
            >
              SET UP NOW →
            </button>
            <button
              onClick={onMaybeLater}
              className="flex-1 py-1.5 border border-p5 text-p4 text-[10px] hover:border-p4 transition-colors bg-transparent cursor-pointer"
            >
              MAYBE LATER
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
