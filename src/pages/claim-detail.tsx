import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'react-router'
import { useAccount, useSignMessage } from 'wagmi'
import type { Hex } from 'viem'
import {
  Download,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  PenLine,
  CheckCircle,
} from 'lucide-react'
import { claims as claimsApi, attestations as attestationsApi } from '../api'
import { truncateTip } from '../lib/format'
import { CopyButton } from '../components/ui/copy-button'
import { SignButton } from '../components/claims/sign-button'
import type { AttestationInfo } from '../api/types'

function formatTs(ts: number | null | undefined): string {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleDateString()
}

type AttestState = 'idle' | 'preparing' | 'awaiting_confirm' | 'signing' | 'done' | 'error'

interface InlineAttestFormProps {
  tip: string
  onDone: () => void
}

function InlineAttestForm({ tip, onDone }: InlineAttestFormProps) {
  const { address } = useAccount()
  const { signMessageAsync } = useSignMessage()

  const [state, setState] = useState<AttestState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [context, setContext] = useState('')
  const [validFrom, setValidFrom] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [messageUtf8, setMessageUtf8] = useState<string | null>(null)
  const [messageHex, setMessageHex] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  const handlePrepare = async () => {
    if (!address) return
    setState('preparing')
    setError(null)
    try {
      const body: Record<string, unknown> = {}
      if (context.trim()) body.context = context.trim()
      if (validFrom) body.valid_from = Math.floor(new Date(validFrom).getTime() / 1000)
      if (validUntil) body.valid_until = Math.floor(new Date(validUntil).getTime() / 1000)
      const res = await attestationsApi.prepare(tip, body)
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
      await attestationsApi.complete(tip, {
        message_hex: messageHex,
        signature,
        wallet_address: address,
      })
      setState('done')
      onDone()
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
  }

  if (state === 'done') {
    return (
      <div className="flex items-center gap-2 text-sm text-black dark:text-white">
        <CheckCircle size={14} className="text-green-600 dark:text-green-400" />
        Attestation submitted
      </div>
    )
  }

  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white transition-colors"
      >
        <span className="flex items-center gap-2">
          <ShieldCheck size={14} />
          Attest this claim
        </span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-gray-100 dark:border-gray-900 pt-3">
          {state === 'idle' && (
            <>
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
              <button
                onClick={handlePrepare}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
              >
                <PenLine size={14} />
                Prepare Attestation
              </button>
            </>
          )}

          {state === 'preparing' && (
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <Loader2 size={14} className="animate-spin" />
              Preparing…
            </div>
          )}

          {state === 'awaiting_confirm' && messageUtf8 && (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                  You are about to attest:
                </p>
                <pre className="text-xs font-mono text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-md p-3 whitespace-pre-wrap break-all leading-relaxed max-h-32 overflow-y-auto">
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
      )}
    </div>
  )
}

export function ClaimDetailPage() {
  const { tip } = useParams<{ tip: string }>()

  const [claimData, setClaimData] = useState<Record<string, unknown> | null>(null)
  const [claimLoading, setClaimLoading] = useState(true)
  const [claimError, setClaimError] = useState<string | null>(null)

  const [attestationList, setAttestationList] = useState<AttestationInfo[]>([])
  const [attestLoading, setAttestLoading] = useState(false)
  const [currentTip, setCurrentTip] = useState<string>(tip ?? '')
  const [exportError, setExportError] = useState<string | null>(null)

  const fetchClaim = useCallback(async (t: string) => {
    setClaimLoading(true)
    setClaimError(null)
    try {
      const res = await claimsApi.export(t)
      const text = await res.text()
      setClaimData(JSON.parse(text))
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : 'Failed to load claim')
    } finally {
      setClaimLoading(false)
    }
  }, [])

  const fetchAttestations = useCallback(async (t: string) => {
    setAttestLoading(true)
    try {
      const res = await attestationsApi.list(t)
      setAttestationList(res.attestations)
    } catch {
      // best-effort
    } finally {
      setAttestLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tip) {
      setCurrentTip(tip)
      fetchClaim(tip)
      fetchAttestations(tip)
    }
  }, [tip]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSigned = (newTip: string) => {
    setCurrentTip(newTip)
    fetchClaim(newTip)
    fetchAttestations(newTip)
  }

  const handleAttestDone = () => {
    if (currentTip) fetchAttestations(currentTip)
  }

  const handleExport = async () => {
    if (!currentTip) return
    setExportError(null)
    try {
      const res = await claimsApi.export(currentTip)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const contentDisposition = res.headers.get('content-disposition')
      const filename = contentDisposition?.match(/filename="?([^"]+)"?/)?.[1] ?? `${currentTip}.aqua.json`
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Export failed')
    }
  }

  // Derive claim type from the raw Aqua tree JSON.
  // The exported tree has { revisions: { hash: { payloads: {...}, ... } }, file_index: {} }.
  // Typed revisions contain a `payloads` field; we inspect known fields to name the type.
  const claimType = claimData
    ? (() => {
        const revisions = (claimData as Record<string, unknown>).revisions
        if (!revisions || typeof revisions !== 'object') return 'unknown'
        for (const rev of Object.values(revisions as Record<string, unknown>)) {
          if (!rev || typeof rev !== 'object') continue
          const p = (rev as Record<string, unknown>).payloads
          if (!p || typeof p !== 'object') continue
          const pay = p as Record<string, unknown>
          if (pay.phone_number) return 'phone_claim'
          if (pay.domain_name) return 'dns_claim'
          if (pay.provider === 'ens') return 'ens_claim'
          if (pay.provider === 'github') return 'github_claim'
          if (pay.provider === 'google') return 'google_claim'
          if (pay.provider === 'dns') return 'dns_claim'
          if (pay.provider) return 'platform_identity_claim'
          if (pay.email) return 'email_claim'
          const meta = pay.metadata as Record<string, unknown> | undefined
          if (meta?.card_type === 'identity_card') return 'identity_card'
          if (pay.given_name || pay.family_name) return 'name_claim'
        }
        return 'unknown'
      })()
    : null

  if (!tip) {
    return (
      <div className="p-6">
        <p className="text-sm text-gray-500 dark:text-gray-400">No claim tip provided.</p>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-black dark:text-white">Claim Detail</h1>
        <div className="flex items-center gap-2 mt-2">
          <p className="text-sm font-mono text-gray-500 dark:text-gray-400 truncate">
            {truncateTip(currentTip)}
          </p>
          <CopyButton value={currentTip} />
        </div>
        {claimType && (
          <span className="inline-block mt-2 px-2 py-0.5 text-xs font-medium rounded-full border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400">
            {claimType}
          </span>
        )}
      </div>

      {/* Loading / error */}
      {claimLoading && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          Loading claim…
        </div>
      )}
      {claimError && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
          <AlertCircle size={14} className="shrink-0" />
          {claimError}
          <button
            onClick={() => fetchClaim(currentTip)}
            className="ml-auto text-xs underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Actions */}
      {!claimLoading && !claimError && (
        <div className="flex items-center gap-3 flex-wrap">
          <SignButton tip={currentTip} onSigned={handleSigned} />
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
          >
            <Download size={14} />
            Export
          </button>
        </div>
      )}

      {/* Export error */}
      {exportError && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
          <AlertCircle size={14} className="shrink-0" />
          {exportError}
        </div>
      )}

      {/* Attestation form */}
      {!claimLoading && !claimError && (
        <InlineAttestForm tip={currentTip} onDone={handleAttestDone} />
      )}

      {/* Attestations list */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
            Attestations
          </h2>
          {attestLoading && (
            <Loader2 size={12} className="animate-spin text-gray-400" />
          )}
        </div>

        {!attestLoading && attestationList.length === 0 && (
          <div className="py-6 text-center rounded-lg border border-dashed border-gray-200 dark:border-gray-800">
            <p className="text-sm text-gray-400">No attestations yet.</p>
          </div>
        )}

        {attestationList.length > 0 && (
          <div className="space-y-2">
            {attestationList.map((a) => (
              <div
                key={a.tip}
                className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck size={13} className="text-gray-400 shrink-0" />
                    <span className="text-xs font-mono text-gray-600 dark:text-gray-400 truncate">
                      {truncateTip(a.attester)}
                    </span>
                    <CopyButton value={a.attester} size={12} />
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">{a.created_at ? new Date(Number(a.created_at) * 1000).toLocaleDateString() : ''}</span>
                </div>
                {a.context && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 pl-5">{a.context}</p>
                )}
                {(a.valid_from || a.valid_until) && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 pl-5">
                    {a.valid_from && <>From {formatTs(a.valid_from)}</>}
                    {a.valid_from && a.valid_until && ' — '}
                    {a.valid_until && <>Until {formatTs(a.valid_until)}</>}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
