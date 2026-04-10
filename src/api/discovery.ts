import { request, requestBlob } from './client'
import type { WellKnownResponse } from './types'

export const discovery = {
  wellKnown: () => request<WellKnownResponse>('GET', '/.well-known/aqua-identity'),
  // /health returns plain text "ok" — use requestBlob and read as text
  health: async () => {
    const res = await requestBlob('GET', '/health')
    return res.text()
  },
}
