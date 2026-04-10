import { request } from './client'
import type {
  CreateIdentityCardRequest,
  IdentityCardResponse,
  IdentityCardListResponse,
} from './types'

export const identityCards = {
  create: (body: CreateIdentityCardRequest) =>
    request<IdentityCardResponse>('POST', '/api/identity-cards', body),
  list: () =>
    request<IdentityCardListResponse>('GET', '/api/identity-cards'),
  get: (tip: string) =>
    request<IdentityCardResponse>('GET', `/api/identity-cards/${encodeURIComponent(tip)}`),
  delete: (tip: string) =>
    request<{ success: boolean }>('DELETE', `/api/identity-cards/${encodeURIComponent(tip)}`),
}
