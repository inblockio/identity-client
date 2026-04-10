import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router'
import { CreditCard, Loader2, AlertCircle, Trash2, ArrowLeft } from 'lucide-react'
import { identityCards as identityCardsApi } from '../api'
import { truncateTip } from '../lib/format'
import { CopyButton } from '../components/ui/copy-button'
import type { IdentityCardResponse } from '../api/types'

const CLAIM_TYPE_LABELS: Record<string, string> = {
  dns_claim: 'DNS',
  ens_claim: 'ENS',
  email_claim: 'Email',
  phone_claim: 'Phone',
  github_claim: 'GitHub',
  google_claim: 'Google',
}

export function IdentityCardDetailPage() {
  const { tip } = useParams<{ tip: string }>()
  const navigate = useNavigate()

  const [card, setCard] = useState<IdentityCardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const fetchCard = useCallback(async (t: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await identityCardsApi.get(t)
      setCard(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load identity card')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tip) fetchCard(tip)
  }, [tip]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async () => {
    if (!tip) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await identityCardsApi.delete(tip)
      navigate('/identity-cards')
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Failed to delete card')
      setDeleting(false)
    }
  }

  if (!tip) {
    return (
      <div className="p-6">
        <p className="text-sm text-gray-500 dark:text-gray-400">No card tip provided.</p>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Back link */}
      <Link
        to="/identity-cards"
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
      >
        <ArrowLeft size={12} />
        Back to Identity Cards
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CreditCard size={18} className="text-gray-400" />
            <h1 className="text-2xl font-semibold text-black dark:text-white">Identity Card</h1>
          </div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-mono text-gray-500 dark:text-gray-400 truncate">
              {truncateTip(tip)}
            </p>
            <CopyButton value={tip} />
          </div>
        </div>

        {/* Delete button */}
        {!loading && !error && (
          <div className="shrink-0">
            {!deleteConfirm ? (
              <button
                onClick={() => setDeleteConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-red-500 dark:text-red-400 border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
              >
                <Trash2 size={13} />
                Delete
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {deleting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Deleting…
                    </>
                  ) : (
                    'Confirm Delete'
                  )}
                </button>
                <button
                  onClick={() => setDeleteConfirm(false)}
                  className="px-2 py-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete error */}
      {deleteError && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950 text-sm text-red-600 dark:text-red-400">
          <AlertCircle size={14} className="shrink-0" />
          {deleteError}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          Loading card…
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
          <AlertCircle size={14} className="shrink-0" />
          {error}
          <button
            onClick={() => fetchCard(tip)}
            className="ml-auto text-xs underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Card info */}
      {!loading && !error && card && (
        <>
          <div className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black">
            <div className="text-center">
              <p className="text-3xl font-bold text-black dark:text-white">{card.total_claims}</p>
              <p className="text-xs text-gray-400">claim{card.total_claims !== 1 ? 's' : ''}</p>
            </div>
          </div>

          {/* Claims list */}
          <section>
            <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider mb-3">
              Included Claims
            </h2>

            {card.claims_included.length === 0 ? (
              <p className="text-sm text-gray-400">No claims in this card.</p>
            ) : (
              <div className="space-y-2">
                {card.claims_included.map((c) => (
                  <Link
                    key={c.tip}
                    to={`/claims/${c.tip}`}
                    className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors bg-white dark:bg-black"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex items-center px-1.5 py-0.5 text-xs font-medium rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 shrink-0">
                        {CLAIM_TYPE_LABELS[c.claim_type] ?? c.claim_type}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm text-black dark:text-white font-medium truncate">
                          {c.display_label ?? c.claim_type}
                        </p>
                        <p className="text-xs font-mono text-gray-400 dark:text-gray-500 truncate">
                          {truncateTip(c.tip)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 shrink-0 ml-2">View →</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
