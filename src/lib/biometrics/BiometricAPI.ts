import api from '../api'
import type { FaceTemplateResponse, WebAuthnEnrollResponse, FaceAuthResponse, WebAuthnAuthResponse, UserMappingResponse } from '../../types/biometric'

export interface EnrollBeginResponse {
  sessionId: string
  challenge: string
  capabilities: string[]
}

export interface EnrollFinishResponse {
  enrolled: boolean
  templateId: string
  qualityScore: number
  livenessScore: number
}

export interface AuthBeginResponse {
  sessionId: string
  challenge: string
  transactionId: string
}

export interface AuthFinishResponse {
  token: string
  user: unknown
  workspace: string
}

export const BiometricAPI = {
  face: {
    enrollBegin: () =>
      api.post<EnrollBeginResponse>('/auth/biometric/face/enroll/begin'),

    enrollFinish: (data: { sessionId: string; descriptor: number[]; livenessScore: number; imageData?: string }) =>
      api.post<EnrollFinishResponse>('/auth/biometric/face/enroll/finish', data),

    authBegin: () =>
      api.post<AuthBeginResponse>('/auth/biometric/face/authenticate/begin'),

    authFinish: (data: { sessionId: string; descriptor: number[]; livenessScore: number }) =>
      api.post<FaceAuthResponse>('/auth/biometric/face/authenticate/finish', data),

    listTemplates: () =>
      api.get<FaceTemplateResponse[]>('/auth/biometric/face/templates'),

    revokeTemplate: (id: string) =>
      api.delete(`/auth/biometric/face/templates/${id}`),
  },

  webauthn: {
    enrollBegin: () =>
      api.post<PublicKeyCredentialCreationOptions>('/auth/biometric/webauthn/enroll/begin'),

    enrollFinish: (data: { credential: unknown; deviceName: string }) =>
      api.post<WebAuthnEnrollResponse>('/auth/biometric/webauthn/enroll/finish', data),

    authBegin: () =>
      api.post<PublicKeyCredentialRequestOptions>('/auth/biometric/webauthn/authenticate/begin'),

    authFinish: (data: { credential: unknown }) =>
      api.post<WebAuthnAuthResponse>('/auth/biometric/webauthn/authenticate/finish', data),

    listCredentials: () =>
      api.get<{ id: string; deviceName: string; enrolledAt: string }[]>('/auth/biometric/webauthn/credentials'),

    revokeCredential: (id: string) =>
      api.delete(`/auth/biometric/webauthn/credentials/${id}`),
  },

  userMapping: {
    check: (username: string) =>
      api.get<UserMappingResponse>(`/auth/biometric/user-mapping/${username}`),
  },
}
