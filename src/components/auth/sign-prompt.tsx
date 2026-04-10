import { useState } from 'react'
import { useAccount, useSignMessage } from 'wagmi'
import { auth } from '../../api'
import { useAuth } from '../../store'

interface SignPromptProps {
  // 'new' = first time connecting, 'expired' = session timed out
  reason?: 'new' | 'expired'
}

function buildSiweMessage(address: string, nonce: string, chainId: number): string {
  const domain = window.location.host
  const origin = window.location.origin
  const issuedAt = new Date().toISOString()

  return [
    `${domain} wants you to sign in with your Ethereum account:`,
    address,
    '',
    'Sign in to Aqua Identity',
    '',
    `URI: ${origin}`,
    'Version: 1',
    `Chain ID: ${chainId}`,
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt}`,
  ].join('\n')
}

export function SignPrompt({ reason = 'new' }: SignPromptProps) {
  const { address, chainId } = useAccount()
  const { setSession, setHydrated } = useAuth()
  const { signMessageAsync } = useSignMessage()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSignIn() {
    if (!address) return
    setLoading(true)
    setError(null)

    try {
      const { nonce } = await auth.getNonce()
      const message = buildSiweMessage(address, nonce, chainId ?? 1)
      const signature = await signMessageAsync({ message })
      const result = await auth.verify({ message, signature })

      if (!result.success) {
        throw new Error('Verification failed. Please try again.')
      }

      // Fetch the session to get the expires_at timestamp
      const session = await auth.getSession()
      if (session.success) {
        setSession(session.address, nonce, session.expires_at)
      } else {
        throw new Error('Session could not be established.')
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        // User rejection from wallet — don't show a scary error
        if (err.message.toLowerCase().includes('user rejected') ||
            err.message.toLowerCase().includes('user denied')) {
          setError('Signature request was rejected.')
        } else {
          setError(err.message)
        }
      } else {
        setError('An unexpected error occurred.')
      }
      // Mark hydrated so the sign prompt stays visible (not a spinner loop)
      setHydrated()
    } finally {
      setLoading(false)
    }
  }

  const subtitle = reason === 'expired'
    ? 'Your session has expired. Sign a message with your wallet to continue.'
    : 'Sign a message with your wallet to verify your identity.'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-sm mx-4 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold text-white">Sign to continue</h2>
          <p className="text-sm text-gray-400 leading-relaxed">{subtitle}</p>
        </div>

        {error && (
          <div className="rounded-lg bg-gray-900 border border-gray-700 px-4 py-3 text-sm text-gray-300">
            {error}
          </div>
        )}

        <button
          onClick={handleSignIn}
          disabled={loading || !address}
          className="w-full rounded-lg bg-white text-black text-sm font-medium px-4 py-2.5
                     hover:bg-gray-100 active:bg-gray-200 transition-colors
                     disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? 'Waiting for signature…' : 'Sign in'}
        </button>
      </div>
    </div>
  )
}
