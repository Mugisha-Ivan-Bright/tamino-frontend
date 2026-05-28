import { useEffect } from 'react'
import { useStore } from '../store'

const themes: Record<string, Record<string, string>> = {
  green: {
    '--p0': '#39ff6e',
    '--p1': '#22d44e',
    '--p2': '#17a83c',
    '--p3': '#0e7a2a',
    '--p4': '#095219',
    '--p5': '#052e0e',
    '--p6': '#021806',
  },
  amber: {
    '--p0': '#e8a020',
    '--p1': '#d4921c',
    '--p2': '#bf7e18',
    '--p3': '#a06a12',
    '--p4': '#7a4f0e',
    '--p5': '#4a3008',
    '--p6': '#1a1002',
  },
  cyan: {
    '--p0': '#20d4e8',
    '--p1': '#1cbccf',
    '--p2': '#18a3b4',
    '--p3': '#128495',
    '--p4': '#0e6572',
    '--p5': '#08454d',
    '--p6': '#022026',
  },
  red: {
    '--p0': '#e03030',
    '--p1': '#c82828',
    '--p2': '#b02020',
    '--p3': '#901818',
    '--p4': '#6e1010',
    '--p5': '#480808',
    '--p6': '#1a0202',
  },
}

export function useTheme() {
  const theme = useStore((s) => s.theme)

  useEffect(() => {
    const root = document.documentElement
    const vars = themes[theme] || themes.green
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value)
    }
  }, [theme])
}
