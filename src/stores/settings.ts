import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SubjectId } from '../lib/subjects'

export type ThemeId = 'light' | 'dark' | 'blue'

export const THEMES: ThemeId[] = ['light', 'dark', 'blue']

type SettingsState = {
  theme: ThemeId
  lastSubject: SubjectId
  setTheme: (theme: ThemeId) => void
  cycleTheme: () => void
  setLastSubject: (subject: SubjectId) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'light',
      lastSubject: 'math',
      setTheme: (theme) => set({ theme }),
      cycleTheme: () =>
        set((state) => ({
          theme: THEMES[(THEMES.indexOf(state.theme) + 1) % THEMES.length] ?? 'light',
        })),
      setLastSubject: (lastSubject) => set({ lastSubject }),
    }),
    {
      name: 'predel-settings',
      version: 1,
      partialize: (state) => ({ theme: state.theme, lastSubject: state.lastSubject }),
    },
  ),
)

export function applyTheme(theme: ThemeId) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  const colors: Record<ThemeId, string> = {
    light: '#eef0f6',
    dark: '#12141c',
    blue: '#0b1630',
  }
  meta?.setAttribute('content', colors[theme])
}
