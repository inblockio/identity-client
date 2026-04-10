const BASE_URL = (import.meta.env.VITE_IDENTITY_SERVER_URL ?? 'http://localhost:3030').replace(/\/$/, '')

let nonceGetter: (() => string | null) | null = null
let unauthorizedHandler: (() => void) | null = null

export function setNonceGetter(fn: () => string | null): void {
  nonceGetter = fn
}

export function setUnauthorizedHandler(fn: () => void): void {
  unauthorizedHandler = fn
}

// Shared fetch logic — attaches nonce header, handles 401 and non-ok responses
async function rawFetch(method: string, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = {}

  const nonce = nonceGetter?.()
  if (nonce != null) {
    headers['nonce'] = nonce
  }

  const init: RequestInit = { method, headers }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  const response = await fetch(`${BASE_URL}${path}`, init)

  if (response.status === 401) {
    unauthorizedHandler?.()
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    let message = `Request failed: ${response.status} ${response.statusText}`
    try {
      const errorBody = await response.json() as { message?: string; error?: string }
      message = errorBody.message ?? errorBody.error ?? message
    } catch {
      // ignore JSON parse errors — use default message
    }
    throw new Error(message)
  }

  return response
}

// request<T> — for JSON responses
// request and requestBlob are package-internal; consumers use domain modules (api/auth, api/claims, etc.)
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  return (await rawFetch(method, path, body)).json() as Promise<T>
}

// requestBlob — returns raw Response so the caller can read headers (Content-Disposition) and stream the body
export async function requestBlob(method: string, path: string): Promise<Response> {
  return rawFetch(method, path)
}
