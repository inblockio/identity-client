import { useState } from 'react'
import { useAccount, useSignMessage } from 'wagmi'
import type { Hex } from 'viem'
import { Loader2, PenLine, CheckCircle, AlertCircle } from 'lucide-react'
import { signing } from '../../api'

type SignState = 'idle' | 'preparing' | 'awaiting_confirm' | 'signing' | 'done' | 'error'

interface SignButtonProps {
  tip: string
  onSigned: (newTip: string) => void
  className?: string
}

export function SignButton({ tip, onSigned, className }: SignButtonProps) {
  const { address } = useAccount()
  const { signMessageAsync } = useSignMessage()

  const [state, setState] = useState<SignState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [messageUtf8, setMessageUtf8] = useState<string | null>(null)
  const [messageHex, setMessageHex] = useState<string | null>(null)

  const handlePrepare = async () => {
    if (!address) {
      setError('Wallet not connected')
      setState('error')
      return
    }
    setState('preparing')
    setError(null)
    try {
      const res = await signing.prepare(tip, { wallet_address: address })
      setMessageUtf8(res.message_utf8)
      setMessageHex(res.message_hex)
      setState('awaiting_confirm')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to prepare signing')
      setState('error')
    }
  }

  const handleConfirmSign = async () => {
    if (!address || !messageHex) return
    setState('signing')
    setError(null)
    try {
      const signature = await signMessageAsync({ message: { raw: messageHex as Hex } })
      const res = await signing.complete(tip, {
        message_hex: messageHex,
        signature,
        wallet_address: address,
      })
      setState('done')
      onSigned(res.new_tip)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Signing failed')
      setState('error')
    }
  }

  const handleReset = () => {
    setState('idle')
    setError(null)
    setMessageUtf8(null)
    setMessageHex(null)
  }

  if (state === 'done') {
    return (
      <div className={`flex items-center gap-2 text-sm text-black dark:text-white ${className ?? ''}`}>
        <CheckCircle size={14} className="text-green-600 dark:text-green-400" />
        Signed successfully
      </div>
    )
  }

  return (
    <div className={`space-y-3 ${className ?? ''}`}>
      {state === 'idle' && (
        <button
          onClick={handlePrepare}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
        >
          <PenLine size={14} />
          Sign with MetaMask
        </button>
      )}

      {state === 'preparing' && (
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          Preparing message…
        </div>
      )}

      {state === 'awaiting_confirm' && messageUtf8 && (
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              You are about to sign:
            </p>
            <pre className="text-xs font-mono text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-md p-3 whitespace-pre-wrap break-all leading-relaxed max-h-40 overflow-y-auto">
              {messageUtf8}
            </pre>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleConfirmSign}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
            >
              <PenLine size={14} />
              Confirm & Sign
            </button>
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-md text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {state === 'signing' && (
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          Waiting for MetaMask…
        </div>
      )}

      {state === 'error' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
            <AlertCircle size={14} />
            {error}
          </div>
          <button
            onClick={handleReset}
            className="text-xs text-gray-500 dark:text-gray-400 underline hover:no-underline"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  )
}
