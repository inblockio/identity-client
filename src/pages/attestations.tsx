import { useEffect, useState, useCallback } from 'react'
import { useAccount, useSignMessage } from 'wagmi'
import type { Hex } from 'viem'
import { Link } from 'react-router'
import {
  ShieldCheck,
  Loader2,
  AlertCircle,
  PenLine,
  CheckCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { attestations as attestationsApi, claims as claimsApi } from '../api'
import { useClaims } from '../store'
import { truncateTip } from '../lib/format'
import type { AttestationInfo, ClaimFile } from '../api/types'

function formatTs(ts: number | null | undefined): string {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleDateString()
}

type AttestState = 'idle' | 'preparing' | 'awaiting_confirm' | 'signing' | 'done' | 'error'

// Received attestations for a single claim
interface ClaimAttestationsProps {
  claim: ClaimFile
}

function ClaimAttestations({ claim }: ClaimAttestationsProps) {
  const [open, setOpen] = useState(false)
  const [attestations, setAttestations] = useState<AttestationInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [fetched, setFetched] = useState(false)

  const fetchAttestations = useCallback(async () => {
    if (fetched) return
    setLoading(true)
    try {
      const res = await attestationsApi.list(claim.tip)
      setAttestations(res.attestations)
      setFetched(true)
    } catch {
      // best-effort
    } finally {
      setLoading(false)
    }
  }, [claim.tip, fetched])

  const handleToggle = () => {
    const next = !open
    setOpen(next)
    if (next) fetchAttestations()
  }

  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg">
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between px-4 py-3 text-sm text-left hover:bg-gray-50 dark:hover:bg-gray-950 rounded-lg transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck size={13} className="text-gray-400 shrink-0" />
          <span className="text-black dark:text-white font-medium truncate">
            {claim.display_label ?? claim.claim_type}
          </span>
          <span className="text-xs font-mono text-gray-400 shrink-0">{truncateTip(claim.tip)}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          {loading && <Loader2 size={12} className="animate-spin text-gray-400" />}
          {open ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-gray-100 dark:border-gray-900 px-4 pb-4 pt-3 space-y-2">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Loader2 size={12} className="animate-spin" />
              Loading attestations…
            </div>
          )}
          {!loading && attestations.length === 0 && (
            <p className="text-sm text-gray-400">No attestations received for this claim.</p>
          )}
          {attestations.map((a) => (
            <div
              key={a.tip}
              className="p-3 rounded-md border border-gray-100 dark:border-gray-900 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono text-gray-600 dark:text-gray-400 truncate">
                    {truncateTip(a.attester)}
                  </span>
                </div>
                <span className="text-xs text-gray-400 shrink-0">
                  {a.created_at ? new Date(Number(a.created_at) * 1000).toLocaleDateString() : ''}
                </span>
              </div>
              {a.context && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{a.context}</p>
              )}
              {(a.valid_from || a.valid_until) && (
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  {a.valid_from && <>From {formatTs(a.valid_from)}</>}
                  {a.valid_from && a.valid_until && ' — '}
                  {a.valid_until && <>Until {formatTs(a.valid_until)}</>}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Give attestation form
function GiveAttestationSection() {
  const { address } = useAccount()
  const { signMessageAsync } = useSignMessage()

  const [claimTip, setClaimTip] = useState('')
  const [context, setContext] = useState('')
  const [validFrom, setValidFrom] = useState('')
  const [validUntil, setValidUntil] = useState('')

  const [state, setState] = useState<AttestState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [messageUtf8, setMessageUtf8] = useState<string | null>(null)
  const [messageHex, setMessageHex] = useState<string | null>(null)
  const [resultTip, setResultTip] = useState<string | null>(null)

  const handlePrepare = async () => {
    if (!address || !claimTip.trim()) return
    setState('preparing')
    setError(null)
    try {
      const body: Record<string, unknown> = {}
      if (context.trim()) body.context = context.trim()
      if (validFrom) body.valid_from = Math.floor(new Date(validFrom).getTime() / 1000)
      if (validUntil) body.valid_until = Math.floor(new Date(validUntil).getTime() / 1000)
      const res = await attestationsApi.prepare(claimTip.trim(), body)
      setMessageUtf8(res.message_utf8)
      setMessageHex(res.message_hex)
      setState('awaiting_confirm')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to prepare attestation')
      setState('error')
    }
  }

  const handleConfirmSign = async () => {
    if (!address || !messageHex) return
    setState('signing')
    setError(null)
    try {
      const signature = await signMessageAsync({ message: { raw: messageHex as Hex } })
      const res = await attestationsApi.complete(claimTip.trim(), {
        message_hex: messageHex,
        signature,
        wallet_address: address,
      })
      setResultTip(res.attestation_tip)
      setState('done')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Attestation failed')
      setState('error')
    }
  }

  const handleReset = () => {
    setState('idle')
    setError(null)
    setMessageUtf8(null)
    setMessageHex(null)
    setResultTip(null)
  }

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
        Give Attestation
      </h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Attest to someone else's claim by entering their claim tip.
      </p>

      <div className="space-y-3 p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black">
        {state === 'done' && resultTip ? (
          <div className="flex items-center gap-2 text-sm text-black dark:text-white">
            <CheckCircle size={14} className="text-green-600 dark:text-green-400" />
            Attestation submitted. Tip: <span className="font-mono text-xs">{truncateTip(resultTip)}</span>
            <button
              onClick={handleReset}
              className="ml-auto text-xs text-gray-400 underline hover:no-underline"
            >
              Attest another
            </button>
          </div>
        ) : state === 'awaiting_confirm' && messageUtf8 ? (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                You are about to attest:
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
        ) : state === 'preparing' || state === 'signing' ? (
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <Loader2 size={14} className="animate-spin" />
            {state === 'preparing' ? 'Preparing…' : 'Waiting for MetaMask…'}
          </div>
        ) : (
          <>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                Claim tip *
              </label>
              <input
                type="text"
                value={claimTip}
                onChange={(e) => setClaimTip(e.target.value)}
                placeholder="0x..."
                className="w-full px-3 py-1.5 text-sm font-mono rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                Context (optional)
              </label>
              <input
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g. professional verification"
                className="w-full px-3 py-1.5 text-sm rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Valid from (optional)
                </label>
                <input
                  type="date"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Valid until (optional)
                </label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-black text-black dark:text-white focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600"
                />
              </div>
            </div>
            {state === 'error' && (
              <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <AlertCircle size={14} />
                {error}
              </div>
            )}
            <button
              onClick={handlePrepare}
              disabled={!claimTip.trim() || !address}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <PenLine size={14} />
              Prepare Attestation
            </button>
          </>
        )}
      </div>
    </section>
  )
}

export function AttestationsPage() {
  const { claims: cachedClaims, setClaims } = useClaims()
  const [userClaims, setUserClaims] = useState<ClaimFile[]>(cachedClaims)
  const [loading, setLoading] = useState(cachedClaims.length === 0)

  const fetchClaims = useCallback(async () => {
    setLoading(true)
    try {
      const res = await claimsApi.list('claims')
      setUserClaims(res.files)
      setClaims(res.files)
    } catch {
      // best-effort
    } finally {
      setLoading(false)
    }
  }, [setClaims])

  useEffect(() => {
    if (cachedClaims.length === 0) fetchClaims()
    else setUserClaims(cachedClaims)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="p-6 max-w-2xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-black dark:text-white">Attestations</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Manage attestations received on your claims and give attestations to others.
        </p>
      </div>

      {/* Received attestations */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
          Received Attestations
        </h2>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Loader2 size={14} className="animate-spin" />
            Loading your claims…
          </div>
        ) : userClaims.length === 0 ? (
          <div className="py-8 text-center rounded-lg border border-dashed border-gray-200 dark:border-gray-800">
            <p className="text-sm text-gray-400">No claims found.</p>
            <Link
              to="/claims/dns"
              className="text-xs text-gray-500 dark:text-gray-400 underline hover:no-underline mt-1 inline-block"
            >
              Create a claim to receive attestations
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {userClaims.map((claim) => (
              <ClaimAttestations key={claim.tip} claim={claim} />
            ))}
          </div>
        )}
      </section>

      {/* Give attestation */}
      <GiveAttestationSection />
    </div>
  )
}
