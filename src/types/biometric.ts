export interface FaceTemplateResponse {
  id: string
  enrolledAt: string
  lastUsedAt: string | null
  qualityScore: number
  livenessScore: number
  deviceInfo: string
  revoked: boolean
}

export interface EnrollFaceResponse {
  enrolled: boolean
  templateId: string
  qualityScore: number
}

export interface FaceAuthResponse {
  token: string
  user: unknown
  workspace: string
}

export interface WebAuthnEnrollResponse {
  enrolled: boolean
  deviceName: string
  credentialId: string
}

export interface WebAuthnAuthResponse {
  token: string
  user: unknown
  workspace: string
}

export interface UserMappingResponse {
  username: string
}
