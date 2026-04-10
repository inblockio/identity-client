import type { StateCreator } from 'zustand'

export interface ThemeState {
  theme: 'light' | 'dark'
}

export interface ThemeActions {
  setTheme(theme: 'light' | 'dark'): void
  toggleTheme(): void
}

export type ThemeSlice = ThemeState & ThemeActions

function applyThemeClass(theme: 'light' | 'dark'): void {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}

function resolveInitialTheme(): 'light' | 'dark' {
  const stored = localStorage.getItem('aqua_identity_theme')
  if (stored === 'light' || stored === 'dark') return stored

  if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark'

  return 'dark'
}

const initialTheme = resolveInitialTheme()
applyThemeClass(initialTheme)

export const createThemeSlice: StateCreator<ThemeSlice, [], [], ThemeSlice> = (set, get) => ({
  theme: initialTheme,

  setTheme(theme) {
    localStorage.setItem('aqua_identity_theme', theme)
    applyThemeClass(theme)
    set({ theme })
  },

  toggleTheme() {
    const next = get().theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('aqua_identity_theme', next)
    applyThemeClass(next)
    set({ theme: next })
  },
})
