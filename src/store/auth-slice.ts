import type { StateCreator } from 'zustand'

export interface AuthState {
  address: string | null
  nonce: string | null
  expiresAt: string | null
  isAuthenticated: boolean
  // isHydrated: true once the AuthGuard has completed its session check (avoids login flash on reload)
  isHydrated: boolean
}

export interface AuthActions {
  setSession(address: string, nonce: string, expiresAt: string): void
  clearSession(): void
  setHydrated(): void
}

export type AuthSlice = AuthState & AuthActions

export const createAuthSlice: StateCreator<AuthSlice, [], [], AuthSlice> = (set) => ({
  address: null,
  nonce: null,
  expiresAt: null,
  isAuthenticated: false,
  isHydrated: false,

  setSession(address, nonce, expiresAt) {
    localStorage.setItem('aqua_identity_nonce', nonce)
    set({ address, nonce, expiresAt, isAuthenticated: true, isHydrated: true })
  },

  clearSession() {
    localStorage.removeItem('aqua_identity_nonce')
    set({ address: null, nonce: null, expiresAt: null, isAuthenticated: false, isHydrated: true })
  },

  setHydrated() {
    set({ isHydrated: true })
  },
})
