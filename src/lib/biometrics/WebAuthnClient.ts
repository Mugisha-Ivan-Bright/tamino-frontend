import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
} from '@simplewebauthn/browser'
import type {
  WebAuthnEnrollResponse,
  WebAuthnAuthResponse,
} from '../../types/biometric'
import api from '../api'

export interface WebAuthnCredentialInfo {
  id: string
  deviceName: string
  enrolledAt: string
  lastUsedAt: string | null
  authenticatorAttachment: string
}

export async function checkWebAuthnSupport(): Promise<{
  supported: boolean
  platformAvailable: boolean
  reason?: string
}> {
  if (!window.PublicKeyCredential) {
    return { supported: false, platformAvailable: false, reason: 'WebAuthn not supported in this browser' }
  }
  if (!browserSupportsWebAuthn()) {
    return { supported: false, platformAvailable: false, reason: 'Browser does not support WebAuthn' }
  }
  const platformAvailable = await platformAuthenticatorIsAvailable()
  return { supported: true, platformAvailable }
}

export async function enrollFingerprint(): Promise<{ credentialId: string; deviceName: string }> {
  const beginRes = await api.post<{ options: PublicKeyCredentialCreationOptionsJSON }>(
    '/auth/biometric/webauthn/enroll/begin',
  )
  const attResp = await startRegistration({ optionsJSON: beginRes.data.options as Parameters<typeof startRegistration>[0]['optionsJSON'] })
  const finishRes = await api.post<WebAuthnEnrollResponse>(
    '/auth/biometric/webauthn/enroll/finish',
    attResp,
  )
  return { credentialId: finishRes.data.credentialId, deviceName: finishRes.data.deviceName }
}

export async function authenticateWithFingerprint(): Promise<{ token: string; user: unknown }> {
  const username = localStorage.getItem('tamino_username') || ''
  const beginRes = await api.post<{ options: PublicKeyCredentialRequestOptionsJSON }>(
    '/auth/biometric/webauthn/authenticate/begin',
    { username },
  )
  const authResp = await startAuthentication({ optionsJSON: beginRes.data.options as Parameters<typeof startAuthentication>[0]['optionsJSON'] })
  const finishRes = await api.post<WebAuthnAuthResponse>(
    '/auth/biometric/webauthn/authenticate/finish',
    authResp,
  )
  return { token: finishRes.data.token, user: finishRes.data.user }
}

export async function listCredentials(): Promise<WebAuthnCredentialInfo[]> {
  const res = await api.get<WebAuthnCredentialInfo[]>('/auth/biometric/webauthn/credentials')
  return res.data
}

export async function revokeCredential(credentialId: string): Promise<void> {
  await api.delete(`/auth/biometric/webauthn/credentials/${credentialId}`)
}
