import { computeHMAC } from './utils'

export type ChallengeType = 'blink' | 'turn-left' | 'turn-right' | 'smile' | 'look-up'

export interface Challenge {
  type: ChallengeType
  instruction: string
  icon: string
  completed: boolean
  startedAt: number
  completedAt?: number
  timeoutMs: number
}

export interface LivenessPayload {
  score: number
  challengesTotal: number
  challengesPassed: number
  durationMs: number
  timestamp: number
  hmac: string
}

export const CHALLENGE_DEFINITIONS: Record<ChallengeType, Omit<Challenge, 'completed' | 'startedAt' | 'timeoutMs'>> = {
  blink: { type: 'blink', instruction: 'Blink your eyes slowly', icon: '◡◡' },
  'turn-left': { type: 'turn-left', instruction: 'Turn your head to the left', icon: '◄' },
  'turn-right': { type: 'turn-right', instruction: 'Turn your head to the right', icon: '►' },
  smile: { type: 'smile', instruction: 'Give a natural smile', icon: '◡' },
  'look-up': { type: 'look-up', instruction: 'Look slightly upward', icon: '▲' },
}

export function selectChallenges(serverChallenges: ChallengeType[]): Challenge[] {
  return serverChallenges.map((type) => {
    const def = CHALLENGE_DEFINITIONS[type]
    return {
      type: def.type,
      instruction: def.instruction,
      icon: def.icon,
      completed: false,
      startedAt: 0,
      timeoutMs: 6000,
    }
  })
}

export async function buildLivenessPayload(
  challenges: Challenge[],
  startTime: number,
  hmacSecret: string,
): Promise<LivenessPayload> {
  const passed = challenges.filter((c) => c.completed).length
  const total = challenges.length
  const score = total > 0 ? passed / total : 0
  const durationMs = Date.now() - startTime
  const timestamp = Date.now()

  const data = `${score}:${total}:${passed}:${durationMs}:${timestamp}`
  const hmac = await computeHMAC(data, hmacSecret)

  return {
    score,
    challengesTotal: total,
    challengesPassed: passed,
    durationMs,
    timestamp,
    hmac,
  }
}
