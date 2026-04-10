import { request } from './client'
import type {
  NonceResponse,
  SiweVerifyRequest,
  SiweVerifyResponse,
  SessionResponse,
  LogoutResponse,
} from './types'

export const auth = {
  getNonce: () => request<NonceResponse>('GET', '/auth/nonce'),
  verify: (body: SiweVerifyRequest) => request<SiweVerifyResponse>('POST', '/auth/siwe/verify', body),
  // Server looks up session by nonce query param: GET /auth/session?nonce=...
  getSession: (nonce: string) => request<SessionResponse>('GET', `/auth/session?nonce=${encodeURIComponent(nonce)}`),
  // Server deletes session by nonce query param: DELETE /auth/session?nonce=...
  logout: (nonce: string) => request<LogoutResponse>('DELETE', `/auth/session?nonce=${encodeURIComponent(nonce)}`),
}
