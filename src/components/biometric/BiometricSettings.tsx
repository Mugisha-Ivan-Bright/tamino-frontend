import { useEffect, useState, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import api from '../../lib/api'
import { useBiometricStore } from '../../store/biometricStore'
import { FaceScanOverlay } from './FaceScanOverlay'
import { FingerprintPrompt } from './FingerprintPrompt'
import type { FaceTemplateResponse } from '../../types/biometric'
import type { WebAuthnCredentialInfo } from '../../lib/biometrics/WebAuthnClient'

export function BiometricSettings() {
  const {
    faceEnrolled, faceTemplateId, faceQualityScore, faceEnrolledAt,
    setFaceEnrollment, setWebAuthnCredentials,
  } = useBiometricStore()

  const [faceTemplates, setFaceTemplates] = useState<FaceTemplateResponse[]>([])
  const [credList, setCredList] = useState<WebAuthnCredentialInfo[]>([])
  const [showFaceScan, setShowFaceScan] = useState(false)
  const [showFingerprint, setShowFingerprint] = useState(false)
  const [loadingFace, setLoadingFace] = useState(false)
  const [loadingCreds, setLoadingCreds] = useState(false)

  const fetchData = useCallback(async () => {
    setLoadingFace(true)
    try {
      const res = await api.get<FaceTemplateResponse[]>('/auth/biometric/face/templates')
      const active = res.data.filter((t) => !t.revoked)
      setFaceTemplates(active)
      if (active.length > 0) {
        const latest = active.sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())[0]
        setFaceEnrollment(true, latest.id, latest.qualityScore, latest.enrolledAt)
      } else {
        setFaceEnrollment(false)
      }
    } catch {
      setFaceEnrollment(false)
    } finally {
      setLoadingFace(false)
    }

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
  }, [setFaceEnrollment, setWebAuthnCredentials])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleFaceSuccess = useCallback(async () => {
    setShowFaceScan(false)
    await fetchData()
  }, [fetchData])

  const handleFingerprintSuccess = useCallback(async () => {
    setShowFingerprint(false)
    await fetchData()
  }, [fetchData])

  const handleRevokeFace = useCallback(async () => {
    if (!faceTemplateId) return
    const confirmed = window.confirm('Revoke face template? You will need to re-enroll to use this method.')
    if (!confirmed) return
    try {
      await api.delete(`/auth/biometric/face/templates/${faceTemplateId}`)
      setFaceEnrollment(false)
      setFaceTemplates([])
    } catch {}
  }, [faceTemplateId, setFaceEnrollment])

  const handleRevokeCred = useCallback(async (id: string) => {
    const confirmed = window.confirm('Revoke this device? You will need to re-enroll to use this method.')
    if (!confirmed) return
    try {
      await api.delete(`/auth/biometric/webauthn/credentials/${id}`)
      setCredList((prev) => prev.filter((c) => c.id !== id))
    } catch {}
  }, [])

  const daysSince = (dateStr: string): string => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    if (days === 0) return 'today'
    if (days === 1) return '1 day ago'
    return `${days} days ago`
  }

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

      <section>
        <h2 className="text-p1 text-[10px] font-bold mb-2 uppercase tracking-wider">Biometrics</h2>

        <div className="bg-bg2 border border-border2 rounded p-3 space-y-3">
          <div>
            <div className="text-p4 text-[9px] font-bold mb-1">FACE RECOGNITION</div>
            {loadingFace ? (
              <div className="text-p5 text-[9px]">loading...</div>
            ) : faceEnrolled && faceTemplates.length > 0 ? (
              <div className="text-[9px]">
                <span className="text-p0">●</span>
                <span className="text-dim ml-1">
                  enrolled · quality: {faceQualityScore?.toFixed(2) || 'N/A'} · enrolled {faceEnrolledAt ? daysSince(faceEnrolledAt) : 'N/A'}
                </span>
                <div className="flex gap-2 mt-1">
                  <button
                    onClick={() => setShowFaceScan(true)}
                    className="text-p5 text-[8px] border border-p5 px-1 py-0.5 hover:border-p4 bg-transparent cursor-pointer"
                  >
                    [ re-enroll ]
                  </button>
                  <button
                    onClick={handleRevokeFace}
                    className="text-red-dim text-[8px] border border-red-dim px-1 py-0.5 hover:border-red bg-transparent cursor-pointer"
                  >
                    [ revoke ]
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-[9px]">
                <span className="text-p4">○</span>
                <span className="text-dim ml-1">not enrolled</span>
                <div className="mt-1">
                  <button
                    onClick={() => setShowFaceScan(true)}
                    className="text-p5 text-[8px] border border-p5 px-1 py-0.5 hover:border-p4 bg-transparent cursor-pointer"
                  >
                    [ enroll face ]
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-border" />

          <div>
            <div className="text-p4 text-[9px] font-bold mb-1">DEVICE FINGERPRINT</div>
            {loadingCreds ? (
              <div className="text-p5 text-[9px]">loading...</div>
            ) : credList.length > 0 ? (
              <div className="space-y-1">
                {credList.map((cred) => (
                  <div key={cred.id} className="border border-border2 rounded p-1.5 text-[8px] flex items-center justify-between">
                    <div>
                      <span className="text-p2">{cred.deviceName || 'Unknown'}</span>
                      <span className="text-p5 ml-1">· enrolled {new Date(cred.enrolledAt).toLocaleDateString()}</span>
                      {cred.lastUsedAt && (
                        <span className="text-p5 ml-1">· last used {daysSince(cred.lastUsedAt)}</span>
                      )}
                    </div>
                    <button
                      onClick={() => handleRevokeCred(cred.id)}
                      className="text-red-dim text-[10px] hover:text-red transition-colors bg-transparent border-0 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setShowFingerprint(true)}
                  className="text-p5 text-[8px] border border-p5 px-1 py-0.5 hover:border-p4 bg-transparent cursor-pointer"
                >
                  [ enroll this device ]
                </button>
              </div>
            ) : (
              <div className="text-[9px]">
                <span className="text-p4">○</span>
                <span className="text-dim ml-1">no devices enrolled</span>
                <div className="mt-1">
                  <button
                    onClick={() => setShowFingerprint(true)}
                    className="text-p5 text-[8px] border border-p5 px-1 py-0.5 hover:border-p4 bg-transparent cursor-pointer"
                  >
                    [ enroll this device ]
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-border pt-2">
            <div className="text-p5 text-[7px] leading-3">
              SECURITY NOTE — Biometric data never leaves your device. Face templates are encrypted with AES-256-GCM and cannot be reversed to reconstruct your face.
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
