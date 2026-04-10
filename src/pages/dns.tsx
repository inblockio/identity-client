import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router'
import { Globe, Copy, Check, AlertCircle, Loader2, CheckCircle, ExternalLink } from 'lucide-react'
import { claims as claimsApi } from '../api'
import { useAuth, useClaims } from '../store'
import { Button } from '../components/ui/button'
import type { ClaimFile } from '../api/types'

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

function ExistingClaim({ claim }: { claim: ClaimFile }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-black dark:text-white">
        <CheckCircle size={16} className="text-black dark:text-white" />
        <span className="font-medium">DNS claim created</span>
      </div>
      <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
        {claim.display_label && (
          <div>
            <p className="text-xs text-gray-400 mb-1">Domain</p>
            <p className="text-sm font-medium text-black dark:text-white">{claim.display_label}</p>
          </div>
        )}
        <div>
          <p className="text-xs text-gray-400 mb-1">Claim tip</p>
          <div className="flex items-center gap-1">
            <code className="text-xs font-mono text-gray-600 dark:text-gray-400">{truncateTip(claim.tip)}</code>
            <CopyButton value={claim.tip} />
          </div>
        </div>
        <div>
          <Link
            to={`/claims/${claim.tip}`}
            className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
          >
            <ExternalLink size={12} />
            View full claim details
          </Link>
        </div>
      </div>
    </div>
  )
}

export function DnsPage() {
  const { address } = useAuth()
  const { claims, lastFetched, setClaims, invalidate } = useClaims()

  const [loadingClaims, setLoadingClaims] = useState(false)
  const [existing, setExisting] = useState<ClaimFile | null>(null)

  const [domain, setDomain] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{ tip: string; domain: string } | null>(null)

  // Load/use cached claims
  useEffect(() => {
    const STALE_MS = 30_000
    if (lastFetched && Date.now() - lastFetched < STALE_MS) {
      const found = claims.find((c) => c.claim_type === 'dns_claim') ?? null
      setExisting(found)
      return
    }
    setLoadingClaims(true)
    claimsApi.list('claims')
      .then((res) => {
        setClaims(res.files)
        const found = res.files.find((c) => c.claim_type === 'dns_claim') ?? null
        setExisting(found)
      })
      .catch(() => {})
      .finally(() => setLoadingClaims(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = useCallback(async () => {
    if (!domain.trim()) return
    setCreating(true)
    setError(null)
    try {
      const res = await claimsApi.dns.create({ domain: domain.trim() })
      setSuccess({ tip: res.tip, domain: res.domain })
      invalidate()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'DNS verification failed. Make sure the TXT record is published.')
    } finally {
      setCreating(false)
    }
  }, [domain, invalidate])

  const txtName = domain.trim() ? `_aqua.${domain.trim()}` : '_aqua.yourdomain.com'
  const txtValue = address ? `aqua-identity=${address}` : 'aqua-identity=<your-address>'

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Globe size={20} className="text-gray-600 dark:text-gray-400" />
        <div>
          <h1 className="text-2xl font-semibold text-black dark:text-white">DNS Claim</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Prove ownership of a domain via DNS TXT record.
          </p>
        </div>
      </div>

      {loadingClaims && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          Loading…
        </div>
      )}

      {!loadingClaims && existing && !success && (
        <ExistingClaim claim={existing} />
      )}

      {!loadingClaims && !existing && !success && (
        <div className="space-y-6">
          {/* Step 1: domain input */}
          <div className="space-y-2">
            <label htmlFor="domain" className="text-sm font-medium text-black dark:text-white">
              Step 1 — Enter your domain
            </label>
            <input
              id="domain"
              type="text"
              placeholder="example.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white placeholder-gray-400 focus:outline-none focus:border-gray-400 dark:focus:border-gray-600 transition-colors"
            />
          </div>

          {/* Step 2: TXT record instructions */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-black dark:text-white">
              Step 2 — Add TXT record to your DNS
            </p>
            <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 space-y-3">
              <div>
                <p className="text-xs text-gray-400 mb-1">Record name</p>
                <div className="flex items-center gap-1">
                  <code className="text-xs font-mono text-black dark:text-white break-all">{txtName}</code>
                  <CopyButton value={txtName} />
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Record value</p>
                <div className="flex items-center gap-1">
                  <code className="text-xs font-mono text-black dark:text-white break-all">{txtValue}</code>
                  <CopyButton value={txtValue} />
                </div>
              </div>
              <p className="text-xs text-gray-400">
                DNS propagation can take up to 48 hours, but is often immediate.
              </p>
            </div>
          </div>

          {/* Step 3: verify & create */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-black dark:text-white">
              Step 3 — Verify &amp; create claim
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Once the TXT record is live, click below. The server will verify the record and create your claim.
            </p>
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <Button
              onClick={handleCreate}
              disabled={creating || !domain.trim()}
              className="flex items-center gap-2"
            >
              {creating && <Loader2 size={14} className="animate-spin" />}
              {creating ? 'Verifying…' : 'Verify & Create Claim'}
            </Button>
          </div>
        </div>
      )}

      {/* Success state */}
      {success && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">DNS claim created successfully!</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            <div>
              <p className="text-xs text-gray-400 mb-1">Domain</p>
              <p className="text-sm font-medium text-black dark:text-white">{success.domain}</p>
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
