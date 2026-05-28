import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../../lib/api'
import { FaceScanOverlay } from './FaceScanOverlay'
import { FingerprintPrompt } from './FingerprintPrompt'
import type { FaceTemplateResponse } from '../../types/biometric'
import type { WebAuthnCredentialInfo } from '../../lib/biometrics/WebAuthnClient'

interface BiometricAuthModalProps {
  username: string
  onSuccess: (token: string) => void
  onSkip?: () => void
}

export function BiometricAuthModal({ username, onSuccess, onSkip }: BiometricAuthModalProps) {
  const [activeTab, setActiveTab] = useState<'face' | 'fingerprint'>('face')
  const [faceEnrolled, setFaceEnrolled] = useState<boolean | null>(null)
  const [fingerprintEnrolled, setFingerprintEnrolled] = useState<boolean | null>(null)
  const [showFaceScan, setShowFaceScan] = useState(false)
  const [showFingerprint, setShowFingerprint] = useState(false)

  const checkStatus = useCallback(async () => {
    try {
      const faceRes = await api.get<FaceTemplateResponse[]>('/auth/biometric/face/templates')
      setFaceEnrolled(faceRes.data.some((t) => !t.revoked))
    } catch {
      setFaceEnrolled(false)
    }
    try {
      const credRes = await api.get<WebAuthnCredentialInfo[]>('/auth/biometric/webauthn/credentials')
      setFingerprintEnrolled(credRes.data.length > 0)
    } catch {
      setFingerprintEnrolled(false)
    }
  }, [])

  useEffect(() => {
    checkStatus()
  }, [checkStatus])

  const handleFaceSuccess = useCallback(async (result: { token?: string }) => {
    setShowFaceScan(false)
    if (result.token) onSuccess(result.token)
  }, [onSuccess])

  const handleFingerprintSuccess = useCallback(async (result: { token?: string }) => {
    setShowFingerprint(false)
    if (result.token) onSuccess(result.token)
  }, [onSuccess])

  return (
    <>
      <AnimatePresence>
        {showFaceScan && (
          <FaceScanOverlay
            mode="authenticate"
            username={username}
            onSuccess={handleFaceSuccess}
            onCancel={() => setShowFaceScan(false)}
            onError={() => {}}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFingerprint && (
          <FingerprintPrompt
            mode="authenticate"
            onSuccess={handleFingerprintSuccess}
            onCancel={() => setShowFingerprint(false)}
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ backgroundColor: 'rgba(5,9,5,0.95)' }}
      >
        <div className="w-[450px] border border-border2 rounded bg-bg2">
          <div className="px-4 py-2 border-b border-border2">
            <span className="text-p0 text-[11px] font-bold uppercase">Biometric Authentication</span>
          </div>

          <div className="flex border-b border-border2">
            <button
              onClick={() => setActiveTab('face')}
              className={`flex-1 py-2 text-[10px] border-b-2 transition-colors bg-transparent cursor-pointer ${
                activeTab === 'face'
                  ? 'text-p0 border-p0'
                  : 'text-p4 border-transparent hover:text-p2'
              }`}
            >
              FACE SCAN
            </button>
            <button
              onClick={() => setActiveTab('fingerprint')}
              className={`flex-1 py-2 text-[10px] border-b-2 transition-colors bg-transparent cursor-pointer ${
                activeTab === 'fingerprint'
                  ? 'text-p0 border-p0'
                  : 'text-p4 border-transparent hover:text-p2'
              }`}
            >
              FINGERPRINT
            </button>
          </div>

          <div className="p-4 min-h-[120px] flex flex-col items-center justify-center">
            {activeTab === 'face' && (
              <>
                {faceEnrolled === null ? (
                  <div className="text-p5 text-[10px]">checking enrollment...</div>
                ) : faceEnrolled ? (
                  <button
                    onClick={() => setShowFaceScan(true)}
                    className="px-4 py-2 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
                  >
                    SCAN FACE
                  </button>
                ) : (
                  <div className="text-center">
                    <div className="text-p4 text-[10px] mb-2">
                      You have not enrolled face recognition.
                    </div>
                    <div className="text-p5 text-[9px]">
                      Use another method or set up biometrics in settings.
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'fingerprint' && (
              <>
                {fingerprintEnrolled === null ? (
                  <div className="text-p5 text-[10px]">checking enrollment...</div>
                ) : fingerprintEnrolled ? (
                  <button
                    onClick={() => setShowFingerprint(true)}
                    className="px-4 py-2 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
                  >
                    AUTHENTICATE WITH FINGERPRINT
                  </button>
                ) : (
                  <div className="text-center">
                    <div className="text-p4 text-[10px] mb-2">
                      You have not enrolled a fingerprint device.
                    </div>
                    <div className="text-p5 text-[9px]">
                      Use another method or set up biometrics in settings.
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="border-t border-border2 px-4 py-2 flex items-center justify-between">
            {onSkip ? (
              <button
                onClick={onSkip}
                className="text-p5 text-[9px] hover:text-p3 transition-colors bg-transparent border-0 cursor-pointer"
              >
                [ skip — use challenge instead ]
              </button>
            ) : (
              <div />
            )}
          </div>
        </div>
      </motion.div>
    </>
  )
}
