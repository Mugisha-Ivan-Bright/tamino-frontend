class BiometricSessionManager {
  private token: string | null = null
  private expiresAt: number = 0
  private hmacSecret: string | null = null

  setSession(token: string, hmacSecret: string, ttlSeconds: number): void {
    this.token = token
    this.hmacSecret = hmacSecret
    this.expiresAt = Date.now() + ttlSeconds * 1000
  }

  getToken(): string | null {
    if (Date.now() > this.expiresAt) {
      this.clear()
      return null
    }
    return this.token
  }

  getHmacSecret(): string | null {
    return this.hmacSecret
  }

  isValid(): boolean {
    return this.token !== null && Date.now() < this.expiresAt
  }

  clear(): void {
    this.token = null
    this.hmacSecret = null
    this.expiresAt = 0
  }

  getRemainingSeconds(): number {
    return Math.max(0, Math.floor((this.expiresAt - Date.now()) / 1000))
  }
}

export const biometricSession = new BiometricSessionManager()
