import { request } from './client'
import type {
  CreateIdentityCardRequest,
  IdentityCardResponse,
  IdentityCardListResponse,
} from './types'

export const identityCards = {
  create: (body: CreateIdentityCardRequest) =>
    request<IdentityCardResponse>('POST', '/api/claims/identity-card', body),
  list: () =>
    request<IdentityCardListResponse>('GET', '/api/claims/identity-cards'),
  get: (tip: string) =>
    request<IdentityCardResponse>('GET', `/api/claims/identity-card/${encodeURIComponent(tip)}`),
  delete: (tip: string) =>
    request<{ success: boolean }>('DELETE', `/api/claims/identity-card/${encodeURIComponent(tip)}`),
}
