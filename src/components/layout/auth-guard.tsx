import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useAccount } from 'wagmi'
import { auth } from '../../api'
import { useAuth } from '../../store'
import { ConnectScreen } from '../auth/connect-screen'
import { SignPrompt } from '../auth/sign-prompt'

interface AuthGuardProps {
  children: ReactNode
}

export function AuthGuard({ children }: AuthGuardProps) {
  // Use wagmi's useAccount as the single source of truth for wallet state
  const { isConnected } = useAccount()
  const { isHydrated, isAuthenticated, nonce, setSession, setHydrated, clearSession } = useAuth()

  // On mount, verify the stored session with the server.
  // nonce is synchronously hydrated from localStorage before first render (store/index.ts),
  // so reading it from the closure here is safe.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    let cancelled = false

    async function checkSession() {
      if (!nonce) {
        // No stored nonce — nothing to verify
        setHydrated()
        return
      }

      try {
        const session = await auth.getSession(nonce)
        // Server returns { address, nonce, expires_at, is_admin } — presence of address means valid
        if (!cancelled && session.address) {
          setSession(session.address, session.nonce, session.expires_at)
        } else if (!cancelled) {
          setHydrated()
        }
      } catch {
        if (!cancelled) {
          setHydrated()
        }
      }
    }

    checkSession()

    return () => {
      cancelled = true
    }
    // Intentionally run once on mount only — nonce is read from the closure at mount time
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Clear session state when wallet disconnects (account switch or manual disconnect)
  useEffect(() => {
    if (!isConnected) {
      clearSession()
    }
  }, [isConnected, clearSession])

  // 1. Not yet hydrated — show a full-page spinner
  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  // 2. No wallet connected — show connect screen
  if (!isConnected) {
    return <ConnectScreen />
  }

  // 3. Wallet connected but session invalid/expired — show sign prompt
  if (!isAuthenticated) {
    // If we had a stored nonce that failed verification, the session expired
    const reason = nonce ? 'expired' : 'new'
    return <SignPrompt reason={reason} />
  }

  // 4. Fully authenticated — render children
  return <>{children}</>
}
