import { useStore } from '../../store'
import type { ThemeKey } from '../../types'

const THEMES: { key: ThemeKey; label: string; primary: string; bg: string }[] = [
  { key: 'green', label: 'green', primary: '#39ff6e', bg: '#052e0e' },
  { key: 'amber', label: 'amber', primary: '#e8a020', bg: '#4a3008' },
  { key: 'cyan', label: 'cyan', primary: '#20d4e8', bg: '#08454d' },
  { key: 'red', label: 'red', primary: '#e03030', bg: '#480808' },
]

export function ThemeSwitcher() {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)

  return (
    <div className="flex gap-3">
      {THEMES.map((t) => (
        <div
          key={t.key}
          onClick={() => setTheme(t.key)}
          className={`w-[80px] border rounded cursor-pointer transition-colors overflow-hidden ${
            theme === t.key ? 'border-p2' : 'border-border2 hover:border-p4'
          }`}
        >
          <div className="h-[40px]" style={{ background: t.primary }} />
          <div className="px-2 py-1 text-[9px] text-dim bg-bg3">
            {t.label}
            {theme === t.key && <span className="text-p1 ml-1">[active]</span>}
          </div>
        </div>
      ))}
    </div>
  )
}
