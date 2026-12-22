import { Moon, Sun, Waves } from 'lucide-react'
import { THEMES, useSettings, type ThemeId } from '../stores/settings'

const themeMeta: Record<ThemeId, { label: string; Icon: typeof Sun }> = {
  light: { label: 'Светлая тема', Icon: Sun },
  dark: { label: 'Тёмная тема', Icon: Moon },
  blue: { label: 'Синяя тема', Icon: Waves },
}

export function ThemeToggle() {
  const theme = useSettings((state) => state.theme)
  const cycleTheme = useSettings((state) => state.cycleTheme)
  const { label, Icon } = themeMeta[theme]
  const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length] ?? 'light'
  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      onClick={cycleTheme}
      aria-label={`${label}. Переключить на ${themeMeta[next].label.toLowerCase()}`}
      title={`${label}. Следующая: ${themeMeta[next].label.toLowerCase()}`}
    >
      <Icon size={19} strokeWidth={1.9} />
    </button>
  )
}
