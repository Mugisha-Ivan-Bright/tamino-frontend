import { useEffect } from 'react'
import { useStore } from '../store'
import type { Message } from '../types'

let msgCounter = 10000

function generateBuildReport(): Message {
  const buildNum = 8400 + Math.floor(Math.random() * 200)
  const passing = Math.random() > 0.15
  const unitTotal = 847
  const unitPass = passing ? unitTotal : unitTotal - Math.floor(Math.random() * 10)
  const integTotal = 203
  const integPass = passing ? integTotal : integTotal - Math.floor(Math.random() * 5)
  const e2eTotal = 89
  const e2ePass = passing ? e2eTotal : e2eTotal - Math.floor(Math.random() * 8)
  const now = new Date()

  const buildBlock = `build #${buildNum}: engineering — \n\`\`\`\nstage     │ status  │ duration │ tests  \n──────────┼─────────┼──────────┼───────\nlint      │ ${passing ? 'pass' : 'pass'}    │ 1m0${Math.floor(Math.random() * 3)}s    │ —     \nunit      │ ${passing ? 'pass' : 'fail'}    │ 4m${10 + Math.floor(Math.random() * 30)}s    │ ${unitPass}/${unitTotal}\ninteg     │ ${passing ? 'pass' : integPass >= integTotal ? 'pass' : 'fail'}    │ 7m${30 + Math.floor(Math.random() * 30)}s    │ ${integPass}/${integTotal}\ne2e       │ ${passing ? 'pass' : e2ePass >= e2eTotal ? 'pass' : 'fail'}    │ ${10 + Math.floor(Math.random() * 5)}m${Math.floor(Math.random() * 60)}s   │ ${e2ePass}/${e2eTotal}\n\`\`\`\n${passing ? 'tests passing. deploying to staging.' : 'retrying failed tests...'}`

  msgCounter++
  return {
    id: `auto_${msgCounter}`,
    channelId: 'ch_engineering',
    userId: 'u7',
    username: 'deploybot',
    userRole: 'bot',
    body: buildBlock,
    timestamp: now.toISOString(),
    system: true,
    reactions: passing ? [{ code: 'check', count: 2, mine: false }] : [{ code: 'rip', count: 1, mine: false }],
  }
}

export function useSimulator() {
  useEffect(() => {
    const deployInterval = setInterval(() => {
      const msg = generateBuildReport()
      const store = useStore.getState()
      store.addMessage('ch_engineering', msg)
      store.addMessage('ch_deploys', { ...msg, channelId: 'ch_deploys', id: `auto_d_${msgCounter}` })
    }, 45000 + Math.random() * 45000)

    const unreadInterval = setInterval(() => {
      const channels = useStore.getState().channels
      const nonActiveChs = channels.filter((ch) => !ch.active && !ch.muted)
      if (nonActiveChs.length > 0) {
        const ch = nonActiveChs[Math.floor(Math.random() * nonActiveChs.length)]
        useStore.getState().markChannelRead(ch.id)
        setTimeout(() => {
          useStore.setState((state) => ({
            channels: state.channels.map((c) =>
              c.id === ch.id ? { ...c, unread: c.unread + 1 } : c,
            ),
          }))
        }, 100)
      }
    }, 120000 + Math.random() * 180000)

    const wsInterval = setInterval(() => {
      useStore.setState({ mode: 'COMMAND' })
      setTimeout(() => {
        useStore.setState({ mode: 'NORMAL' })
      }, 3000)
    }, 480000 + Math.random() * 240000)

    return () => {
      clearInterval(deployInterval)
      clearInterval(unreadInterval)
      clearInterval(wsInterval)
    }
  }, [])
}
