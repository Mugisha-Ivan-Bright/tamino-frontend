import { create } from 'zustand'
import type { WebAuthnCredentialInfo } from '../lib/biometrics/WebAuthnClient'

interface BiometricState {
  faceEnrolled: boolean
  faceTemplateId: string | null
  faceQualityScore: number | null
  faceEnrolledAt: string | null
  webAuthnCredentials: WebAuthnCredentialInfo[]
  enrollmentOpen: boolean
  authModalOpen: boolean
  activeTab: 'face' | 'fingerprint'

  setFaceEnrollment: (enrolled: boolean, templateId?: string, quality?: number, enrolledAt?: string) => void
  setWebAuthnCredentials: (creds: WebAuthnCredentialInfo[]) => void
  openEnrollment: (tab?: 'face' | 'fingerprint') => void
  closeEnrollment: () => void
  openAuthModal: () => void
  closeAuthModal: () => void
  setActiveTab: (tab: 'face' | 'fingerprint') => void
}

export const useBiometricStore = create<BiometricState>((set) => ({
  faceEnrolled: false,
  faceTemplateId: null,
  faceQualityScore: null,
  faceEnrolledAt: null,
  webAuthnCredentials: [],
  enrollmentOpen: false,
  authModalOpen: false,
  activeTab: 'face',

  setFaceEnrollment: (enrolled, templateId, quality, enrolledAt) =>
    set({
      faceEnrolled: enrolled,
      faceTemplateId: templateId ?? null,
      faceQualityScore: quality ?? null,
      faceEnrolledAt: enrolledAt ?? null,
    }),

  setWebAuthnCredentials: (creds) => set({ webAuthnCredentials: creds }),

  openEnrollment: (tab) =>
    set({ enrollmentOpen: true, activeTab: tab ?? 'face' }),

  closeEnrollment: () =>
    set({ enrollmentOpen: false }),

  openAuthModal: () =>
    set({ authModalOpen: true }),

  closeAuthModal: () =>
    set({ authModalOpen: false }),

  setActiveTab: (tab) =>
    set({ activeTab: tab }),
}))
