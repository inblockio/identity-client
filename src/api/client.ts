const BASE_URL = import.meta.env.VITE_IDENTITY_SERVER_URL ?? 'http://localhost:3030'

let nonceGetter: (() => string | null) | null = null
let unauthorizedHandler: (() => void) | null = null

export function setNonceGetter(fn: () => string | null): void {
  nonceGetter = fn
}

export function setUnauthorizedHandler(fn: () => void): void {
  unauthorizedHandler = fn
}

export async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  const nonce = nonceGetter?.()
  if (nonce != null) {
    headers['nonce'] = nonce
  }

  const init: RequestInit = {
    method,
    headers,
  }

  if (body !== undefined) {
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

  return response.json() as Promise<T>
}

export async function requestBlob(
  method: string,
  path: string,
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  const nonce = nonceGetter?.()
  if (nonce != null) {
    headers['nonce'] = nonce
  }

  const response = await fetch(`${BASE_URL}${path}`, { method, headers })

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
