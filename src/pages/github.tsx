import { useEffect, useState, useCallback, useRef } from 'react'
import { Link } from 'react-router'
import { Github, Copy, Check, AlertCircle, Loader2, CheckCircle, ExternalLink } from 'lucide-react'
import { claims as claimsApi } from '../api'
import { useClaims } from '../store'
import { Button } from '../components/ui/button'
import type { ClaimFile } from '../api/types'

type FlowStatus = 'idle' | 'pending' | 'approved' | 'creating' | 'done' | 'expired'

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
      className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  )
}

export function GitHubPage() {
  const { claims, lastFetched, setClaims, invalidate } = useClaims()

  const [loadingClaims, setLoadingClaims] = useState(false)
  const [existing, setExisting] = useState<ClaimFile | null>(null)

  const [flowStatus, setFlowStatus] = useState<FlowStatus>('idle')
  const [userCode, setUserCode] = useState('')
  const [verificationUrl, setVerificationUrl] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [githubUsername, setGithubUsername] = useState<string | null>(null)
  const [successTip, setSuccessTip] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [initiating, setInitiating] = useState(false)

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Stop polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  useEffect(() => {
    const STALE_MS = 30_000
    if (lastFetched && Date.now() - lastFetched < STALE_MS) {
      const found = claims.find((c) => c.claim_type === 'github_claim') ?? null
      setExisting(found)
      return
    }
    setLoadingClaims(true)
    claimsApi.list('claims')
      .then((res) => {
        setClaims(res.files)
        const found = res.files.find((c) => c.claim_type === 'github_claim') ?? null
        setExisting(found)
      })
      .catch(() => {})
      .finally(() => setLoadingClaims(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const startPolling = useCallback((sid: string) => {
    if (pollRef.current) clearInterval(pollRef.current)
    pollRef.current = setInterval(async () => {
      try {
        const res = await claimsApi.github.poll(sid)
        if (res.status === 'expired') {
          clearInterval(pollRef.current!)
          pollRef.current = null
          setFlowStatus('expired')
          return
        }
        if (res.status === 'approved') {
          clearInterval(pollRef.current!)
          pollRef.current = null
          setGithubUsername(res.github_username)
          setFlowStatus('creating')
          try {
            const createRes = await claimsApi.github.create(sid)
            setSuccessTip(createRes.tip)
            setFlowStatus('done')
            invalidate()
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to create GitHub claim.')
            setFlowStatus('idle')
          }
        }
      } catch {
        // network hiccup — keep polling
      }
    }, 5000)
  }, [invalidate])

  const handleInit = useCallback(async () => {
    setInitiating(true)
    setError(null)
    try {
      const res = await claimsApi.github.init()
      setUserCode(res.user_code)
      setVerificationUrl(res.verification_url)
      setSessionId(res.session_id)
      setFlowStatus('pending')
      startPolling(res.session_id)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start GitHub device flow.')
    } finally {
      setInitiating(false)
    }
  }, [startPolling])

  const handleReset = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current)
    pollRef.current = null
    setFlowStatus('idle')
    setUserCode('')
    setVerificationUrl('')
    setSessionId('')
    setGithubUsername(null)
    setError(null)
  }, [])

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Github size={20} className="text-gray-600 dark:text-gray-400" />
        <div>
          <h1 className="text-2xl font-semibold text-black dark:text-white">GitHub Claim</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Link your GitHub account to your Aqua identity.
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
      {!loadingClaims && existing && flowStatus !== 'done' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">GitHub claim created</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            {existing.display_label && (
              <div>
                <p className="text-xs text-gray-400 mb-1">GitHub username</p>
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

      {/* Device flow */}
      {!loadingClaims && !existing && flowStatus === 'idle' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Click below to start the GitHub device authorization flow. You'll receive a code to enter on GitHub.
          </p>
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <Button onClick={handleInit} disabled={initiating} className="flex items-center gap-2">
            {initiating && <Loader2 size={14} className="animate-spin" />}
            <Github size={14} />
            {initiating ? 'Starting…' : 'Link GitHub Account'}
          </Button>
        </div>
      )}

      {!loadingClaims && !existing && flowStatus === 'pending' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <Loader2 size={14} className="animate-spin" />
            Waiting for GitHub authorization…
          </div>

          {/* User code — prominent */}
          <div className="p-6 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-center space-y-2">
            <p className="text-xs text-gray-400 uppercase tracking-wider">Enter this code on GitHub</p>
            <div className="flex items-center justify-center gap-3">
              <span className="text-3xl font-mono font-bold tracking-widest text-black dark:text-white select-all">
                {userCode}
              </span>
              <CopyButton value={userCode} />
            </div>
          </div>

          <a
            href={verificationUrl || 'https://github.com/login/device'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-800 text-sm text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
          >
            <ExternalLink size={14} />
            Open github.com/login/device
          </a>

          <button
            onClick={handleReset}
            className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {!loadingClaims && !existing && flowStatus === 'creating' && (
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          {githubUsername ? `Creating claim for @${githubUsername}…` : 'Creating GitHub claim…'}
        </div>
      )}

      {!loadingClaims && flowStatus === 'expired' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>Authorization expired. Please try again.</span>
          </div>
          <Button onClick={handleReset} variant="outline">Start over</Button>
        </div>
      )}

      {/* Success */}
      {flowStatus === 'done' && successTip && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">
              GitHub claim created{githubUsername ? ` for @${githubUsername}` : ''}!
            </span>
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
