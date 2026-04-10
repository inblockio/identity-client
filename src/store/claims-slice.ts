import type { StateCreator } from 'zustand'
import type { ClaimFile } from '../api/types'

export interface ClaimsState {
  claims: ClaimFile[]
  lastFetched: number | null
}

export interface ClaimsActions {
  setClaims(claims: ClaimFile[]): void
  invalidate(): void
  clearClaims(): void
}

export type ClaimsSlice = ClaimsState & ClaimsActions

export const createClaimsSlice: StateCreator<ClaimsSlice, [], [], ClaimsSlice> = (set) => ({
  claims: [],
  lastFetched: null,

  setClaims(claims) {
    set({ claims, lastFetched: Date.now() })
  },

  invalidate() {
    set({ lastFetched: null })
  },

  clearClaims() {
    set({ claims: [], lastFetched: null })
  },
})
