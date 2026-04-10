import { create } from 'zustand'
import { setNonceGetter, setUnauthorizedHandler } from '../api/client'
import { createAuthSlice } from './auth-slice'
import { createThemeSlice } from './theme-slice'
import { createClaimsSlice } from './claims-slice'

import type { AuthState, AuthActions } from './auth-slice'
import type { ThemeState, ThemeActions } from './theme-slice'
import type { ClaimsState, ClaimsActions } from './claims-slice'

export type StoreState = AuthState & AuthActions & ThemeState & ThemeActions & ClaimsState & ClaimsActions

const useStore = create<StoreState>()((...a) => ({
  ...createAuthSlice(...a),
  ...createThemeSlice(...a),
  ...createClaimsSlice(...a),
}))

// Wire API client immediately after store creation
setNonceGetter(() => useStore.getState().nonce)
setUnauthorizedHandler(() => useStore.getState().clearSession())

// Hydrate nonce from localStorage on startup
const storedNonce = localStorage.getItem('aqua_identity_nonce')
if (storedNonce) {
  // We don't have address/expiresAt — just set nonce so getSession call works
  // The AuthGuard will call GET /auth/session to verify and fill in the rest
  useStore.setState({ nonce: storedNonce, isAuthenticated: false })
}

export { useStore }

export const useAuth = () =>
  useStore((s) => ({
    address: s.address,
    nonce: s.nonce,
    isAuthenticated: s.isAuthenticated,
    expiresAt: s.expiresAt,
    setSession: s.setSession,
    clearSession: s.clearSession,
  }))

export const useTheme = () =>
  useStore((s) => ({
    theme: s.theme,
    setTheme: s.setTheme,
    toggleTheme: s.toggleTheme,
  }))

export const useClaims = () =>
  useStore((s) => ({
    claims: s.claims,
    lastFetched: s.lastFetched,
    setClaims: s.setClaims,
    invalidate: s.invalidate,
  }))
