import { openDB, type IDBPDatabase } from 'idb'

interface TaminoBiometricDB {
  templates: {
    key: string
    value: {
      id: string
      userId: string
      descriptor: number[]
      qualityScore: number
      enrolledAt: number
      lastUsedAt: number
    }
    indexes: { 'by-user': string }
  }
}

export class TemplateStore {
  private db: IDBPDatabase<TaminoBiometricDB> | null = null

  async open(): Promise<void> {
    this.db = await openDB<TaminoBiometricDB>('tamino-biometric', 1, {
      upgrade(db) {
        const store = db.createObjectStore('templates', { keyPath: 'id' })
        store.createIndex('by-user', 'userId')
      },
    })
  }

  async save(template: { id: string; userId: string; descriptor: number[]; qualityScore: number }): Promise<void> {
    const db = this.db
    if (!db) throw new Error('TemplateStore not opened')
    await db.put('templates', {
      ...template,
      enrolledAt: Date.now(),
      lastUsedAt: Date.now(),
    })
  }

  async getByUser(userId: string): Promise<{ id: string; descriptor: Float32Array } | null> {
    const db = this.db
    if (!db) throw new Error('TemplateStore not opened')
    const results = await db.getAllFromIndex('templates', 'by-user', userId)
    if (results.length === 0) return null
    const latest = results.sort((a, b) => b.enrolledAt - a.enrolledAt)[0]
    return { id: latest.id, descriptor: new Float32Array(latest.descriptor) }
  }

  async delete(templateId: string): Promise<void> {
    const db = this.db
    if (!db) throw new Error('TemplateStore not opened')
    await db.delete('templates', templateId)
  }

  async clear(): Promise<void> {
    const db = this.db
    if (!db) throw new Error('TemplateStore not opened')
    await db.clear('templates')
  }
}

export const templateStore = new TemplateStore()
