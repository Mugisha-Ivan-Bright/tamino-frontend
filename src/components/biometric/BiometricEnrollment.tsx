import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../../lib/api'
import { useBiometricStore } from '../../store/biometricStore'
import { FaceScanOverlay } from './FaceScanOverlay'
import { FingerprintPrompt } from './FingerprintPrompt'
import { useWebAuthn } from '../../hooks/useWebAuthn'
import type { FaceTemplateResponse } from '../../types/biometric'
import type { WebAuthnCredentialInfo } from '../../lib/biometrics/WebAuthnClient'

export function BiometricEnrollment() {
  const {
    faceEnrolled, faceTemplateId,
    enrollmentOpen, activeTab,
    setFaceEnrollment, setWebAuthnCredentials,
    closeEnrollment, setActiveTab,
  } = useBiometricStore()

  const [faceTemplates, setFaceTemplates] = useState<FaceTemplateResponse[]>([])
  const [faceLoading, setFaceLoading] = useState(false)
  const [credList, setCredList] = useState<WebAuthnCredentialInfo[]>([])
  const [showFaceScan, setShowFaceScan] = useState(false)
  const [showFingerprint, setShowFingerprint] = useState(false)
  const [loadingCreds, setLoadingCreds] = useState(false)
  const { revoke } = useWebAuthn()

  const fetchFaceStatus = useCallback(async () => {
    setFaceLoading(true)
    try {
      const res = await api.get<FaceTemplateResponse[]>('/auth/biometric/face/templates')
      const templates = res.data.filter((t) => !t.revoked)
      setFaceTemplates(templates)
      if (templates.length > 0) {
        const latest = templates.sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())[0]
        setFaceEnrollment(true, latest.id, latest.qualityScore, latest.enrolledAt)
      } else {
        setFaceEnrollment(false)
      }
    } catch {
      setFaceEnrollment(false)
    } finally {
      setFaceLoading(false)
    }
  }, [setFaceEnrollment])

  const fetchCredentials = useCallback(async () => {
    setLoadingCreds(true)
    try {
      const res = await api.get<WebAuthnCredentialInfo[]>('/auth/biometric/webauthn/credentials')
      setCredList(res.data)
      setWebAuthnCredentials(res.data)
    } catch {
      setCredList([])
      setWebAuthnCredentials([])
    } finally {
      setLoadingCreds(false)
    }
  }, [setWebAuthnCredentials])

  useEffect(() => {
    if (enrollmentOpen) {
      fetchFaceStatus()
      fetchCredentials()
    }
  }, [enrollmentOpen, fetchFaceStatus, fetchCredentials])

  const handleRevokeFace = useCallback(async () => {
    if (!faceTemplateId) return
    try {
      await api.delete(`/auth/biometric/face/templates/${faceTemplateId}`)
      setFaceEnrollment(false)
      setFaceTemplates([])
    } catch {}
  }, [faceTemplateId, setFaceEnrollment])

  const handleFaceSuccess = useCallback(async () => {
    setShowFaceScan(false)
    await fetchFaceStatus()
  }, [fetchFaceStatus])

  const handleFingerprintSuccess = useCallback(async () => {
    setShowFingerprint(false)
    await fetchCredentials()
  }, [fetchCredentials])

  const handleRevokeCred = useCallback(async (id: string) => {
    await revoke(id)
    setCredList((prev) => prev.filter((c) => c.id !== id))
  }, [revoke])

  const confirmRevokeFace = useCallback(() => {
    const confirmed = window.confirm('Revoke face template? You will need to re-enroll to use this method.')
    if (confirmed) handleRevokeFace()
  }, [handleRevokeFace])

  const confirmRevokeCred = useCallback((id: string) => {
    const confirmed = window.confirm('Revoke this device? You will need to re-enroll to use this method.')
    if (confirmed) handleRevokeCred(id)
  }, [handleRevokeCred])

  if (!enrollmentOpen) return null

  return (
    <>
      <AnimatePresence>
        {showFaceScan && (
          <FaceScanOverlay
            mode="enroll"
            onSuccess={handleFaceSuccess}
            onCancel={() => setShowFaceScan(false)}
            onError={() => {}}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFingerprint && (
          <FingerprintPrompt
            mode="enroll"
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
        <div className="w-[500px] max-h-[80vh] border border-border2 rounded bg-bg2 flex flex-col">
          <div className="flex items-center justify-between px-4 py-2 border-b border-border2 shrink-0">
            <span className="text-p0 text-[11px] font-bold uppercase">Biometric Enrollment</span>
            <button
              onClick={closeEnrollment}
              className="text-p4 text-[14px] hover:text-p0 transition-colors bg-transparent border-0 cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="flex border-b border-border2 shrink-0">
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

          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'face' && (
              <div>
                {faceLoading ? (
                  <div className="text-p5 text-[10px]">loading...</div>
                ) : faceEnrolled && faceTemplates.length > 0 ? (
                  <div className="space-y-2">
                    <div className="text-p0 text-[10px]">● Enrolled</div>
                    {faceTemplates.map((t) => (
                      <div key={t.id} className="bg-bg3 border border-border2 rounded p-2 text-[9px]">
                        <div className="text-p4">quality: <span className="text-p2">{t.qualityScore.toFixed(2)}</span></div>
                        <div className="text-p4">enrolled: <span className="text-dim">{new Date(t.enrolledAt).toLocaleDateString()}</span></div>
                        <div className="text-p4">device: <span className="text-dim">{t.deviceInfo?.slice(0, 40) || 'unknown'}</span></div>
                      </div>
                    ))}
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => setShowFaceScan(true)}
                        className="px-2 py-1 border border-p4 text-p1 text-[9px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
                      >
                        RE-ENROLL
                      </button>
                      <button
                        onClick={confirmRevokeFace}
                        className="px-2 py-1 border border-red-dim text-red text-[9px] hover:bg-red-dim transition-colors bg-transparent cursor-pointer"
                      >
                        REVOKE
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-p4 text-[10px] mb-3">○ Not enrolled</div>
                    <button
                      onClick={() => setShowFaceScan(true)}
                      className="px-3 py-1 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
                    >
                      START FACE ENROLLMENT
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'fingerprint' && (
              <div>
                {loadingCreds ? (
                  <div className="text-p5 text-[10px]">loading...</div>
                ) : credList.length > 0 ? (
                  <div className="space-y-2">
                    {credList.map((cred) => (
                      <div key={cred.id} className="bg-bg3 border border-border2 rounded p-2 text-[9px] flex items-center justify-between">
                        <div>
                          <div className="text-p2">{cred.deviceName || 'Unknown device'}</div>
                          <div className="text-p4">enrolled: {new Date(cred.enrolledAt).toLocaleDateString()}</div>
                          {cred.lastUsedAt && (
                            <div className="text-p5">last used: {new Date(cred.lastUsedAt).toLocaleDateString()}</div>
                          )}
                        </div>
                        <button
                          onClick={() => confirmRevokeCred(cred.id)}
                          className="text-red text-[10px] hover:text-red-dim transition-colors bg-transparent border-0 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => setShowFingerprint(true)}
                      className="mt-2 px-3 py-1 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
                    >
                      ENROLL THIS DEVICE
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="text-p4 text-[10px] mb-3">No devices enrolled</div>
                    <button
                      onClick={() => setShowFingerprint(true)}
                      className="px-3 py-1 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors bg-transparent cursor-pointer"
                    >
                      ENROLL THIS DEVICE
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-border2 px-4 py-2 shrink-0">
            <button
              onClick={closeEnrollment}
              className="text-p5 text-[9px] hover:text-p3 transition-colors bg-transparent border-0 cursor-pointer"
            >
              [ close ]
            </button>
          </div>
        </div>
      </motion.div>
    </>
  )
}
