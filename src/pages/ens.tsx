import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router'
import { Link as LinkIcon, Copy, Check, AlertCircle, Loader2, CheckCircle, ExternalLink } from 'lucide-react'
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

export function EnsPage() {
  const { address } = useAuth()
  const { claims, lastFetched, setClaims, invalidate } = useClaims()

  const [loadingClaims, setLoadingClaims] = useState(false)
  const [existing, setExisting] = useState<ClaimFile | null>(null)

  const [ensName, setEnsName] = useState<string | null>(null)
  const [resolving, setResolving] = useState(false)
  const [resolveError, setResolveError] = useState<string | null>(null)

  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{ tip: string; ensName: string } | null>(null)

  // Load/use cached claims
  useEffect(() => {
    const STALE_MS = 30_000
    const loadAndResolve = async () => {
      let files = claims
      if (!lastFetched || Date.now() - lastFetched >= STALE_MS) {
        setLoadingClaims(true)
        try {
          const res = await claimsApi.list('claims')
          setClaims(res.files)
          files = res.files
        } catch {
          // ignore
        } finally {
          setLoadingClaims(false)
        }
      }
      const found = files.find((c) => c.claim_type === 'ens_claim') ?? null
      setExisting(found)

      if (!found && address) {
        setResolving(true)
        try {
          const res = await claimsApi.ens.resolve(address)
          setEnsName(res.found && res.ens_name ? res.ens_name : null)
        } catch {
          setResolveError('Could not check ENS for this address.')
        } finally {
          setResolving(false)
        }
      }
    }
    loadAndResolve()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = useCallback(async () => {
    if (!address) return
    setCreating(true)
    setCreateError(null)
    try {
      const res = await claimsApi.ens.create({ address })
      setSuccess({ tip: res.tip, ensName: res.ens_name })
      invalidate()
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : 'Failed to create ENS claim.')
    } finally {
      setCreating(false)
    }
  }, [address, invalidate])

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <LinkIcon size={20} className="text-gray-600 dark:text-gray-400" />
        <div>
          <h1 className="text-2xl font-semibold text-black dark:text-white">ENS Claim</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Link your Ethereum Name Service (ENS) name to your identity.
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
            <span className="font-medium">ENS claim created</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            {existing.display_label && (
              <div>
                <p className="text-xs text-gray-400 mb-1">ENS name</p>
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

      {/* No existing claim — show resolve result */}
      {!loadingClaims && !existing && !success && (
        <div className="space-y-4">
          {resolving && (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Loader2 size={14} className="animate-spin" />
              Looking up ENS name for your address…
            </div>
          )}

          {resolveError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{resolveError}</span>
            </div>
          )}

          {!resolving && !resolveError && ensName === null && (
            <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                No ENS name found for your connected address.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Register an ENS name at{' '}
                <a
                  href="https://app.ens.domains"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:no-underline"
                >
                  app.ens.domains
                </a>{' '}
                then return here.
              </p>
            </div>
          )}

          {!resolving && ensName && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-2">
                <p className="text-xs text-gray-400">ENS name found</p>
                <p className="text-base font-medium text-black dark:text-white">{ensName}</p>
              </div>

              {createError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{createError}</span>
                </div>
              )}

              <Button
                onClick={handleCreate}
                disabled={creating}
                className="flex items-center gap-2"
              >
                {creating && <Loader2 size={14} className="animate-spin" />}
                {creating ? 'Creating…' : 'Create ENS Claim'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={16} />
            <span className="font-medium">ENS claim created successfully!</span>
          </div>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-3">
            <div>
              <p className="text-xs text-gray-400 mb-1">ENS name</p>
              <p className="text-sm font-medium text-black dark:text-white">{success.ensName}</p>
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
