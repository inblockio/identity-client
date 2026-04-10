import type { StateCreator } from 'zustand'

export interface AuthState {
  address: string | null
  nonce: string | null
  expiresAt: string | null
  isAuthenticated: boolean
}

export interface AuthActions {
  setSession(address: string, nonce: string, expiresAt: string): void
  clearSession(): void
}

export type AuthSlice = AuthState & AuthActions

export const createAuthSlice: StateCreator<AuthSlice, [], [], AuthSlice> = (set) => ({
  address: null,
  nonce: null,
  expiresAt: null,
  isAuthenticated: false,

  setSession(address, nonce, expiresAt) {
    localStorage.setItem('aqua_identity_nonce', nonce)
    set({ address, nonce, expiresAt, isAuthenticated: true })
  },

  clearSession() {
    localStorage.removeItem('aqua_identity_nonce')
    set({ address: null, nonce: null, expiresAt: null, isAuthenticated: false })
  },
})
