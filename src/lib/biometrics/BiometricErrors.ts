import { ApiError } from '../api'

export class BiometricError extends Error {
  code: string
  retryable: boolean

  constructor(message: string, code: string, retryable = false) {
    super(message)
    this.name = 'BiometricError'
    this.code = code
    this.retryable = retryable
  }
}

export function parseBiometricError(err: unknown): BiometricError {
  if (err instanceof BiometricError) return err

  if (err instanceof ApiError) {
    switch (err.status) {
      case 400:
        return new BiometricError('Invalid biometric data — try again', 'INVALID_DATA', true)
      case 409:
        return new BiometricError('A conflicting enrollment exists', 'CONFLICT', false)
      case 429:
        return new BiometricError('Too many attempts — please wait', 'RATE_LIMITED', true)
      case 401:
        return new BiometricError('Biometric authentication failed', 'AUTH_FAILED', true)
      case 403:
        return new BiometricError('Biometric access denied', 'FORBIDDEN', false)
      default:
        break
    }
  }

  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError') {
      return new BiometricError('Camera or sensor access denied', 'PERMISSION_DENIED', false)
    }
    if (err.name === 'AbortError') {
      return new BiometricError('Operation was cancelled', 'ABORTED', true)
    }
    if (err.name === 'NotReadableError') {
      return new BiometricError('Camera or sensor is unavailable', 'UNAVAILABLE', true)
    }
    if (err.name === 'SecurityError') {
      return new BiometricError('Camera access blocked by browser security policy', 'SECURITY', false)
    }
  }

  if (err instanceof Error) {
    const msg = err.message.toLowerCase()
    if (msg.includes('network') || msg.includes('timeout') || msg.includes('fetch')) {
      return new BiometricError('Network error — check your connection', 'NETWORK', true)
    }
    if (msg.includes('camera') || msg.includes('webcam')) {
      return new BiometricError('Camera not found or inaccessible', 'CAMERA_UNAVAILABLE', true)
    }
  }

  return new BiometricError('An unexpected error occurred', 'UNKNOWN', true)
}
