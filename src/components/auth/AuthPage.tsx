import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useStore } from '../../store'
import { BootSequence } from './BootSequence'
import { FingerprintAuth } from './FingerprintAuth'
import { EyeScan } from './EyeScan'
import { BiometricAuthGate } from './BiometricAuthGate'
import { InitiationChallenge } from './InitiationChallenge'
import { EncryptedLogFeed } from './EncryptedLogFeed'

export function AuthPage() {
  const navigate = useNavigate()
  const authStage = useStore((s) => s.authStage)

  useEffect(() => {
    if (authStage === 'authenticated') {
      navigate('/app', { replace: true })
    }
  }, [authStage, navigate])

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <div className="w-[45%] min-w-0 flex flex-col border-r border-border">
        <AnimatePresence mode="wait">
          {authStage === 'boot' && <BootSequence key="boot" />}
          {authStage === 'fingerprint' && <FingerprintAuth key="fingerprint" />}
          {authStage === 'eye-scan' && <EyeScan key="eye-scan" />}
          {authStage === 'biometric-gate' && <BiometricAuthGate key="biometric-gate" />}
          {authStage === 'challenge' && <InitiationChallenge key="challenge" />}
          {authStage === 'authenticated' && (
            <div className="flex items-center justify-center h-full">
              <div className="text-p0 text-sm font-bold">
                AUTHENTICATED · REDIRECTING...
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
      <div className="w-[55%] min-w-0">
        <EncryptedLogFeed />
      </div>
    </div>
  )
}
