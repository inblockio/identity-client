import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { setNonceGetter, setUnauthorizedHandler } from '../api/client'
import { createAuthSlice } from './auth-slice'
import { createThemeSlice } from './theme-slice'
import { createClaimsSlice } from './claims-slice'

import type { AuthSlice } from './auth-slice'
import type { ThemeSlice } from './theme-slice'
import type { ClaimsSlice } from './claims-slice'

export type StoreState = AuthSlice & ThemeSlice & ClaimsSlice

const useStore = create<StoreState>()((...a) => ({
  ...createAuthSlice(...a),
  ...createThemeSlice(...a),
  ...createClaimsSlice(...a),
}))

// Wire API client immediately after store creation
setNonceGetter(() => useStore.getState().nonce)
setUnauthorizedHandler(() => {
  // On 401: clear auth and claims together, then AuthGuard will show re-auth prompt
  useStore.getState().clearSession()
  useStore.getState().clearClaims()
})

// Hydrate nonce from localStorage on startup.
// isAuthenticated stays false — the AuthGuard will call GET /auth/session to verify.
// isHydrated stays false until the AuthGuard completes its check (prevents login flash).
const storedNonce = typeof window !== 'undefined'
  ? localStorage.getItem('aqua_identity_nonce')
  : null

if (storedNonce) {
  useStore.setState({ nonce: storedNonce })
}

export { useStore }

// Shallow selectors prevent re-renders when unrelated slices change
export const useAuth = () =>
  useStore(useShallow((s) => ({
    address: s.address,
    nonce: s.nonce,
    isAuthenticated: s.isAuthenticated,
    isHydrated: s.isHydrated,
    expiresAt: s.expiresAt,
    setSession: s.setSession,
    clearSession: s.clearSession,
    setHydrated: s.setHydrated,
  })))

export const useTheme = () =>
  useStore(useShallow((s) => ({
    theme: s.theme,
    setTheme: s.setTheme,
    toggleTheme: s.toggleTheme,
  })))

export const useClaims = () =>
  useStore(useShallow((s) => ({
    claims: s.claims,
    lastFetched: s.lastFetched,
    setClaims: s.setClaims,
    invalidate: s.invalidate,
    clearClaims: s.clearClaims,
  })))
