import type { AuthStage, User } from '../types'

export interface AuthSlice {
  authStage: AuthStage
  currentUser: User | null
  setAuthStage: (stage: AuthStage) => void
  setCurrentUser: (user: User) => void
}
