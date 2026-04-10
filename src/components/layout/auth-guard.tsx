import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useAppKitAccount } from '@reown/appkit/react'
import { auth } from '../../api'
import { useAuth } from '../../store'
import { ConnectScreen } from '../auth/connect-screen'
import { SignPrompt } from '../auth/sign-prompt'

interface AuthGuardProps {
  children: ReactNode
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { isConnected } = useAppKitAccount()
  const { isHydrated, isAuthenticated, nonce, setSession, setHydrated } = useAuth()

  // On mount, verify the stored session with the server.
  // If valid: call setSession to populate address + expiresAt + mark hydrated.
  // If invalid/missing: call setHydrated so the sign prompt can show (not a spinner loop).
  useEffect(() => {
    let cancelled = false

    async function checkSession() {
      if (!nonce) {
        // No stored nonce — nothing to verify
        setHydrated()
        return
      }

      try {
        const session = await auth.getSession()
        if (!cancelled && session.success) {
          setSession(session.address, nonce, session.expires_at)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // intentionally run once on mount only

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
    return <SignPrompt />
  }

  // 4. Fully authenticated — render children
  return <>{children}</>
}
