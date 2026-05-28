import { useState, useCallback } from 'react'
import {
  checkWebAuthnSupport,
  enrollFingerprint,
  authenticateWithFingerprint,
  listCredentials,
  revokeCredential,
} from '../lib/biometrics/WebAuthnClient'
import type { WebAuthnCredentialInfo } from '../lib/biometrics/WebAuthnClient'

export function useWebAuthn() {
  const [supported, setSupported] = useState<boolean | null>(null)
  const [platformAvailable, setPlatformAvailable] = useState(false)
  const [credentials, setCredentials] = useState<WebAuthnCredentialInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const checkSupport = useCallback(async () => {
    const result = await checkWebAuthnSupport()
    setSupported(result.supported)
    setPlatformAvailable(result.platformAvailable)
    return result
  }, [])

  const enroll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await enrollFingerprint()
      await fetchCredentials()
      return result
    } catch (err: unknown) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          setError('Biometric prompt was cancelled or timed out.')
        } else if (err.name === 'InvalidStateError') {
          setError('This device is already enrolled.')
        } else {
          setError(err.message || 'Enrollment failed. Please try again.')
        }
      } else if (err instanceof Error) {
        setError(err.message || 'Enrollment failed. Please try again.')
      } else {
        setError('Enrollment failed. Please try again.')
      }
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const authenticate = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await authenticateWithFingerprint()
      return result
    } catch (err: unknown) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          setError('Authentication cancelled.')
        } else {
          setError(err.message || 'Authentication failed.')
        }
      } else if (err instanceof Error) {
        setError(err.message || 'Authentication failed.')
      } else {
        setError('Authentication failed.')
      }
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchCredentials = useCallback(async () => {
    try {
      const list = await listCredentials()
      setCredentials(list)
    } catch {
      // silently fail if credentials can't be fetched
    }
  }, [])

  const revoke = useCallback(async (credentialId: string) => {
    setLoading(true)
    try {
      await revokeCredential(credentialId)
      setCredentials((prev) => prev.filter((c) => c.id !== credentialId))
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    supported,
    platformAvailable,
    credentials,
    loading,
    error,
    checkSupport,
    enroll,
    authenticate,
    fetchCredentials,
    revoke,
  }
}
