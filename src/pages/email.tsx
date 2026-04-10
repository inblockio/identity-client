import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router'
import { Mail, Copy, Check, AlertCircle, Loader2, CheckCircle, ExternalLink } from 'lucide-react'
import { claims as claimsApi } from '../api'
import { useClaims } from '../store'
import { Button } from '../components/ui/button'
import type { ClaimFile } from '../api/types'

type Step = 'send' | 'verify' | 'create' | 'done'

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

export function EmailPage() {
  const { claims, lastFetched, setClaims, invalidate } = useClaims()

  const [loadingClaims, setLoadingClaims] = useState(false)
  const [existing, setExisting] = useState<ClaimFile | null>(null)

  const [step, setStep] = useState<Step>('send')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [verificationToken, setVerificationToken] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successTip, setSuccessTip] = useState<string | null>(null)

  useEffect(() => {
    const STALE_MS = 30_000
    if (lastFetched && Date.now() - lastFetched < STALE_MS) {
      const found = claims.find((c) => c.claim_type === 'email_claim') ?? null
      setExisting(found)
      return
    }
    setLoadingClaims(true)
    claimsApi.list('claims')
      .then((res) => {
        setClaims(res.files)
        const found = res.files.find((c) => c.claim_type === 'email_claim') ?? null
        setExisting(found)
      })
      .catch(() => {})
      .finally(() => setLoadingClaims(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSendCode = useCallback(async () => {
    if (!email.trim()) return
    setLoading(true)
    setError(null)
    try {
      await claimsApi.email.sendCode({ target: email.trim(), channel: 'email' })
      setStep('verify')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send code.')
    } finally {
      setLoading(false)
    }
  }, [email])

  const handleVerifyCode = useCallback(async () => {
    if (!code.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await claimsApi.email.verifyCode({ target: email.trim(), code: code.trim() })
      if (!res.verification_token) throw new Error('Verification failed — invalid code.')
      setVerificationToken(res.verification_token)
      setStep('create')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed.')
    } finally {
      setLoading(false)
    }
  }, [email, code])

  const handleCreate = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const body: { email: string; verification_token: string; display_name?: string } = {
        email: email.trim(),
        verification_token: verificationToken,
      }
      if (displayName.trim()) body.display_name = displayName.trim()
      const res = await claimsApi.email.create(body)
      setSuccessTip(res.tip)
      setStep('done')
      invalidate()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create claim.')
    } finally {
      setLoading(false)
    }
  }, [email, verificationToken, displayName, invalidate])

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Mail size={20} className="text-gray-600 dark:text-gray-400" />
        <div>
          <h1 className="text-2xl font-semibold text-black dark:text-white">Email Claim</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Verify your email address via one-time code.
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
      {!loadingClaims && existing && step !== 'done' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">Email claim created</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            {existing.display_label && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Email address</p>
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

      {/* OTP flow — Step 1 */}
      {!loadingClaims && !existing && step === 'send' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-black dark:text-white">
              Email address
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendCode() }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white placeholder-gray-400 focus:outline-none focus:border-gray-400 dark:focus:border-gray-600 transition-colors"
            />
          </div>
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <Button onClick={handleSendCode} disabled={loading || !email.trim()} className="flex items-center gap-2">
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? 'Sending…' : 'Send Code'}
          </Button>
        </div>
      )}

      {/* OTP flow — Step 2 */}
      {!loadingClaims && !existing && step === 'verify' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            A code was sent to <strong className="text-black dark:text-white">{email}</strong>.
          </p>
          <div className="space-y-2">
            <label htmlFor="code" className="text-sm font-medium text-black dark:text-white">
              Verification code
            </label>
            <input
              id="code"
              type="text"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleVerifyCode() }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white placeholder-gray-400 focus:outline-none focus:border-gray-400 dark:focus:border-gray-600 transition-colors"
            />
          </div>
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Button onClick={handleVerifyCode} disabled={loading || !code.trim()} className="flex items-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading ? 'Verifying…' : 'Verify Code'}
            </Button>
            <button
              onClick={() => { setStep('send'); setCode(''); setError(null) }}
              className="text-xs text-gray-500 hover:text-black dark:hover:text-white transition-colors"
            >
              Resend code
            </button>
          </div>
        </div>
      )}

      {/* OTP flow — Step 3 */}
      {!loadingClaims && !existing && step === 'create' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">Email verified: {email}</span>
          </div>
          <div className="space-y-2">
            <label htmlFor="displayName" className="text-sm font-medium text-black dark:text-white">
              Display name <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input
              id="displayName"
              type="text"
              placeholder="Your Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white placeholder-gray-400 focus:outline-none focus:border-gray-400 dark:focus:border-gray-600 transition-colors"
            />
          </div>
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <Button onClick={handleCreate} disabled={loading} className="flex items-center gap-2">
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? 'Creating…' : 'Create Claim'}
          </Button>
        </div>
      )}

      {/* Success */}
      {step === 'done' && successTip && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">Email claim created successfully!</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            <div>
              <p className="text-xs text-gray-400 mb-1">Claim tip</p>
              <div className="flex items-center gap-1">
                <code className="text-xs font-mono text-gray-600 dark:text-gray-400">{truncateTip(successTip)}</code>
                <CopyButton value={successTip} />
              </div>
            </div>
            <Link
              to={`/claims/${successTip}`}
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
