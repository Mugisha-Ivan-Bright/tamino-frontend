import { useRef, useCallback, useEffect, useState } from 'react'
import {
  FaceScanner,
  type ScannerState,
  type ScannerStatus,
  AUTH_FRAMES,
  ENROLL_FRAMES,
  MIN_LIVENESS,
} from '../lib/biometrics/FaceScanner'
import {
  selectChallenges,
  buildLivenessPayload,
  type Challenge,
} from '../lib/biometrics/LivenessChallenge'
import { biometricSession } from '../lib/biometrics/BiometricSession'
import api from '../lib/api'
import type { EnrollFaceResponse, FaceAuthResponse } from '../types/biometric'

const INITIAL_STATE: ScannerState = {
  status: 'idle' as ScannerStatus,
  quality: null,
  challenge: null,
  framesCollected: 0,
  framesNeeded: ENROLL_FRAMES,
  errorMessage: null,
  livenessScore: 0,
}

export function useFaceScanner(mode: 'enroll' | 'authenticate') {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scannerRef = useRef<FaceScanner | null>(null)
  const [state, setState] = useState<ScannerState>({ ...INITIAL_STATE, framesNeeded: mode === 'enroll' ? ENROLL_FRAMES : AUTH_FRAMES })
  const [challenges, setChallenges] = useState<Challenge[]>([])

  const initialize = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return
    const scanner = new FaceScanner(videoRef.current, canvasRef.current)
    scanner.onUpdate(setState)
    scannerRef.current = scanner
    await scanner.initialize()
  }, [])

  const beginEnroll = useCallback(async () => {
    const scanner = scannerRef.current
    if (!scanner) return null

    try {
      const res = await api.post<{
        challenges: ('blink' | 'turn-left' | 'turn-right' | 'smile' | 'look-up')[]
        sessionToken: string
        hmacSecret: string
      }>('/auth/biometric/face/enroll/begin')
      const { challenges: challengeTypes, sessionToken, hmacSecret } = res.data
      biometricSession.setSession(sessionToken, hmacSecret, 120)

      const chs = selectChallenges(challengeTypes)
      setChallenges(chs)

      const startTime = Date.now()
      const livenessScore = await scanner.runLivenessWithChallenges(chs)
      if (livenessScore < MIN_LIVENESS) {
        setState((s) => ({
          ...s,
          status: 'error',
          errorMessage: 'Liveness check failed. Try again in better lighting.',
        }))
        return null
      }

      const frames = await scanner.captureFrames(ENROLL_FRAMES)
      const descriptors = scanner.generateDescriptors(frames)

      const livenessPayload = await buildLivenessPayload(chs, startTime, biometricSession.getHmacSecret()!)
      const qualityScore = frames.reduce((sum, f) => sum + f.quality.score, 0) / frames.length

      setState((s) => ({ ...s, status: 'processing' }))

      const token = biometricSession.getToken()
      if (!token) {
        setState((s) => ({
          ...s,
          status: 'error',
          errorMessage: 'Session expired. Please start over.',
        }))
        return null
      }

      const enrollRes = await api.post<EnrollFaceResponse>('/auth/biometric/face/enroll/finish', {
        sessionToken: token,
        descriptors: descriptors.map((d) => Array.from(d)),
        livenessPayload,
        qualityScore,
        deviceInfo: navigator.userAgent,
      })

      biometricSession.clear()
      setState((s) => ({ ...s, status: 'complete' }))
      return enrollRes.data
    } catch (err: unknown) {
      biometricSession.clear()
      const message = err instanceof Error ? err.message : 'Enrollment failed'
      setState((s) => ({ ...s, status: 'error', errorMessage: message }))
      return null
    }
  }, [])

  const beginAuthenticate = useCallback(async (username: string) => {
    const scanner = scannerRef.current
    if (!scanner) return null

    try {
      const res = await api.post<{
        challenges: ('blink' | 'turn-left' | 'turn-right' | 'smile' | 'look-up')[]
        sessionToken: string
        hmacSecret: string
      }>('/auth/biometric/face/authenticate/begin', { username })
      const { challenges: challengeTypes, sessionToken, hmacSecret } = res.data
      biometricSession.setSession(sessionToken, hmacSecret, 120)

      const chs = selectChallenges(challengeTypes)
      setChallenges(chs)

      const startTime = Date.now()
      const livenessScore = await scanner.runLivenessWithChallenges(chs)
      if (livenessScore < MIN_LIVENESS) {
        setState((s) => ({
          ...s,
          status: 'error',
          errorMessage: 'Liveness check failed.',
        }))
        return null
      }

      const frames = await scanner.captureFrames(AUTH_FRAMES)
      const descriptors = scanner.generateDescriptors(frames)
      const livenessPayload = await buildLivenessPayload(chs, startTime, biometricSession.getHmacSecret()!)
      const qualityScore = frames.reduce((sum, f) => sum + f.quality.score, 0) / frames.length

      setState((s) => ({ ...s, status: 'processing' }))

      const token = biometricSession.getToken()
      if (!token) {
        setState((s) => ({
          ...s,
          status: 'error',
          errorMessage: 'Session expired. Please start over.',
        }))
        return null
      }

      const authRes = await api.post<FaceAuthResponse>('/auth/biometric/face/authenticate/finish', {
        sessionToken: token,
        username,
        descriptors: descriptors.map((d) => Array.from(d)),
        livenessPayload,
        qualityScore,
      })

      biometricSession.clear()
      setState((s) => ({ ...s, status: 'complete' }))
      return authRes.data
    } catch (err: unknown) {
      biometricSession.clear()
      const message = err instanceof Error ? err.message : 'Authentication failed'
      setState((s) => ({ ...s, status: 'error', errorMessage: message }))
      return null
    }
  }, [])

  const dispose = useCallback(() => {
    scannerRef.current?.dispose()
    scannerRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      dispose()
    }
  }, [dispose])

  return {
    videoRef,
    canvasRef,
    state,
    challenges,
    initialize,
    beginEnroll,
    beginAuthenticate,
    dispose,
  }
}
