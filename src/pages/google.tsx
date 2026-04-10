import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router'
import { Chrome, Copy, Check, AlertCircle, Loader2, CheckCircle, ExternalLink } from 'lucide-react'
import { claims as claimsApi } from '../api'
import { useClaims } from '../store'
import { Button } from '../components/ui/button'
import type { ClaimFile } from '../api/types'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

function truncateTip(tip: string): string {
  if (tip.length <= 16) return tip
  return `${tip.slice(0, 8)}...${tip.slice(-4)}`
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }).catch(() => {})
  }, [value])

  return (
    <button
      onClick={handleCopy}
      title="Copy"
      className="ml-1 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  )
}

export function GooglePage() {
  const { claims, lastFetched, setClaims, invalidate } = useClaims()

  const [loadingClaims, setLoadingClaims] = useState(false)
  const [existing, setExisting] = useState<ClaimFile | null>(null)

  // For manual token pasting (testing / no-GIS mode)
  const [idToken, setIdToken] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{ tip: string; email: string } | null>(null)

  useEffect(() => {
    const STALE_MS = 30_000
    if (lastFetched && Date.now() - lastFetched < STALE_MS) {
      const found = claims.find((c) => c.claim_type === 'google_claim') ?? null
      setExisting(found)
      return
    }
    setLoadingClaims(true)
    claimsApi.list('claims')
      .then((res) => {
        setClaims(res.files)
        const found = res.files.find((c) => c.claim_type === 'google_claim') ?? null
        setExisting(found)
      })
      .catch(() => {})
      .finally(() => setLoadingClaims(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = useCallback(async () => {
    if (!idToken.trim()) return
    setCreating(true)
    setError(null)
    try {
      const res = await claimsApi.google.create({ id_token: idToken.trim() })
      setSuccess({ tip: res.tip, email: res.email })
      invalidate()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create Google claim.')
    } finally {
      setCreating(false)
    }
  }, [idToken, invalidate])

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Chrome size={20} className="text-gray-600 dark:text-gray-400" />
        <div>
          <h1 className="text-2xl font-semibold text-black dark:text-white">Google Claim</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Link your Google account to your Aqua identity.
          </p>
        </div>
      </div>

      {loadingClaims && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          Loading…
        </div>
      )}

      {/* Existing claim */}
      {!loadingClaims && existing && !success && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">Google claim created</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            {existing.display_label && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Google account</p>
                <p className="text-sm font-medium text-black dark:text-white">{existing.display_label}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-gray-400 mb-1">Claim tip</p>
              <div className="flex items-center gap-1">
                <code className="text-xs font-mono text-gray-600 dark:text-gray-400">{truncateTip(existing.tip)}</code>
                <CopyButton value={existing.tip} />
              </div>
            </div>
            <Link
              to={`/claims/${existing.tip}`}
              className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              <ExternalLink size={12} />
              View full claim details
            </Link>
          </div>
        </div>
      )}

      {/* No existing claim */}
      {!loadingClaims && !existing && !success && (
        <div className="space-y-6">
          {/* GIS not configured notice */}
          {!GOOGLE_CLIENT_ID && (
            <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-black dark:text-white">
                <AlertCircle size={14} />
                Google Sign-In not configured
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Set <code className="font-mono text-gray-700 dark:text-gray-300">VITE_GOOGLE_CLIENT_ID</code> in your{' '}
                <code className="font-mono text-gray-700 dark:text-gray-300">.env</code> file to enable the Google Sign-In button.
              </p>
              <p className="text-xs text-gray-400">
                Until then, you can paste a Google ID token below (useful for development/testing).
              </p>
            </div>
          )}

          {/* If GIS is configured — placeholder button (full GIS integration requires loading the GIS SDK) */}
          {GOOGLE_CLIENT_ID && (
            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Click below to sign in with Google. You'll be redirected to Google to authorize.
              </p>
              <button
                disabled
                title="Google Sign-In (GIS SDK integration required)"
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-800 text-sm font-medium text-gray-500 dark:text-gray-400 bg-white dark:bg-black cursor-not-allowed opacity-60"
              >
                <Chrome size={16} />
                Sign in with Google
              </button>
              <p className="text-xs text-gray-400">
                Full GIS SDK integration pending. Use the token input below for now.
              </p>
            </div>
          )}

          {/* Manual token input */}
          <div className="space-y-3">
            <div className="space-y-2">
              <label htmlFor="idToken" className="text-sm font-medium text-black dark:text-white">
                Google ID token{' '}
                <span className="text-gray-400 font-normal">(paste from Google Sign-In response)</span>
              </label>
              <textarea
                id="idToken"
                rows={4}
                placeholder="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={idToken}
                onChange={(e) => setIdToken(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white placeholder-gray-400 focus:outline-none focus:border-gray-400 dark:focus:border-gray-600 transition-colors resize-none"
              />
            </div>
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <Button
              onClick={handleCreate}
              disabled={creating || !idToken.trim()}
              className="flex items-center gap-2"
            >
              {creating && <Loader2 size={14} className="animate-spin" />}
              {creating ? 'Creating…' : 'Create Google Claim'}
            </Button>
          </div>
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">Google claim created successfully!</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            <div>
              <p className="text-xs text-gray-400 mb-1">Google account</p>
              <p className="text-sm font-medium text-black dark:text-white">{success.email}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Claim tip</p>
              <div className="flex items-center gap-1">
                <code className="text-xs font-mono text-gray-600 dark:text-gray-400">{truncateTip(success.tip)}</code>
                <CopyButton value={success.tip} />
              </div>
            </div>
            <Link
              to={`/claims/${success.tip}`}
              className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              <ExternalLink size={12} />
              View full claim details
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
