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
  getSession: () => request<SessionResponse>('GET', '/auth/session'),
  logout: () => request<LogoutResponse>('DELETE', '/auth/session'),
}
