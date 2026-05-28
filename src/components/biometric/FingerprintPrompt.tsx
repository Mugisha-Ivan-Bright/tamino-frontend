import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useWebAuthn } from '../../hooks/useWebAuthn'

interface FingerprintPromptProps {
  mode: 'enroll' | 'authenticate'
  onSuccess: (result: { token?: string; credentialId?: string }) => void
  onCancel: () => void
}

export function FingerprintPrompt({ mode, onSuccess, onCancel }: FingerprintPromptProps) {
  const { supported, platformAvailable, loading, error, checkSupport, enroll, authenticate } = useWebAuthn()
  const [supportChecked, setSupportChecked] = useState(false)

  useEffect(() => {
    checkSupport().then(() => setSupportChecked(true))
  }, [checkSupport])

  const handleAction = useCallback(async () => {
    if (mode === 'enroll') {
      const result = await enroll()
      if (result) {
        onSuccess({ credentialId: result.credentialId })
      }
    } else {
      const result = await authenticate()
      if (result) {
        onSuccess({ token: result.token })
      }
    }
  }, [mode, enroll, authenticate, onSuccess])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onCancel])

  const notSupported = supportChecked && supported === false
  const noPlatform = supportChecked && supported === true && !platformAvailable

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(5,9,5,0.95)' }}
    >
      <div className="w-[400px] border border-border2 rounded bg-bg2 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="text-p0 text-[11px] font-bold uppercase">Device Fingerprint</div>
          <button
            onClick={onCancel}
            className="text-p4 text-[14px] hover:text-p0 transition-colors bg-transparent border-0 cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="border-t border-border mb-4" />

        {!supportChecked ? (
          <div className="text-p5 text-[10px] text-center py-4">
            checking system support<span className="animate-pulse">...</span>
          </div>
        ) : notSupported ? (
          <div className="text-center py-4">
            <div className="text-amber text-[10px] mb-3">
              Your browser does not support biometric authentication.
            </div>
            <div className="text-p4 text-[9px] mb-4">
              Use a modern browser with Touch ID, Windows Hello, or Face ID support.
            </div>
            <button
              onClick={onCancel}
              className="px-3 py-1 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
            >
              GO BACK
            </button>
          </div>
        ) : noPlatform ? (
          <div className="text-center py-4">
            <div className="text-amber text-[10px] mb-3">
              No biometric sensor detected.
            </div>
            <div className="text-p4 text-[9px] mb-4">
              Ensure your device has a fingerprint sensor or Face ID, and that it is configured in your system settings.
            </div>
            <button
              onClick={onCancel}
              className="px-3 py-1 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
            >
              GO BACK
            </button>
          </div>
        ) : mode === 'enroll' ? (
          <>
            <div className="text-dim text-[10px] mb-4 leading-5">
              Register your device&apos;s biometric sensor as a sign-in method. Supported sensors include Touch ID, Windows Hello, and Android fingerprint.
            </div>
            <div className="text-p5 text-[9px] mb-4 leading-4">
              Your fingerprint never leaves your device. We only store a cryptographic key.
            </div>
            <button
              onClick={handleAction}
              disabled={loading}
              className="w-full py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors disabled:opacity-50 bg-transparent cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? 'waiting for biometric prompt...' : 'ENROLL FINGERPRINT'}
            </button>
          </>
        ) : (
          <>
            <div className="text-dim text-[10px] mb-4 leading-5">
              Use your device&apos;s biometric sensor to sign in to tamino.dev.
            </div>
            <button
              onClick={handleAction}
              disabled={loading}
              className="w-full py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors disabled:opacity-50 bg-transparent cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? 'waiting for biometric prompt...' : 'AUTHENTICATE WITH FINGERPRINT'}
            </button>
          </>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red text-[9px] mt-3 text-center"
          >
            {error}
          </motion.div>
        )}

        <div className="border-t border-border mt-4 pt-3">
          <button
            onClick={onCancel}
            className="text-p5 text-[9px] hover:text-p3 transition-colors bg-transparent border-0 cursor-pointer"
          >
            [ cancel ]
          </button>
        </div>
      </div>
    </motion.div>
  )
}
