import { request } from './client'
import type { WellKnownResponse } from './types'

export const discovery = {
  wellKnown: () => request<WellKnownResponse>('GET', '/.well-known/aqua-identity'),
  health: () => request<string>('GET', '/health'),
}
