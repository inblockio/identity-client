import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router'
import { CreditCard, Plus, ArrowRight, Loader2, AlertCircle, X, Check } from 'lucide-react'
import { identityCards as identityCardsApi, claims as claimsApi } from '../api'
import { truncateTip } from '../lib/format'
import type { IdentityCardSummary, ClaimFile } from '../api/types'

function formatDate(ts: number): string {
  return new Date(ts * 1000).toLocaleDateString()
}

export function IdentityCardsPage() {
  const [cards, setCards] = useState<IdentityCardSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [userClaims, setUserClaims] = useState<ClaimFile[]>([])
  const [claimsLoading, setClaimsLoading] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const fetchCards = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await identityCardsApi.list()
      setCards(res.cards)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load identity cards')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchUserClaims = useCallback(async () => {
    setClaimsLoading(true)
    try {
      const res = await claimsApi.list('claims')
      setUserClaims(res.files)
    } catch {
      // best-effort
    } finally {
      setClaimsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCards()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenCreate = () => {
    setShowCreate(true)
    setSelected(new Set())
    setCreateError(null)
    fetchUserClaims()
  }

  const handleToggle = (tip: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(tip)) next.delete(tip)
      else next.add(tip)
      return next
    })
  }

  const handleCreate = async () => {
    if (selected.size === 0) return
    setCreating(true)
    setCreateError(null)
    try {
      await identityCardsApi.create({ claim_tips: Array.from(selected) })
      setShowCreate(false)
      fetchCards()
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : 'Failed to create identity card')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black dark:text-white">Identity Cards</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Bundles of claims you can share.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
        >
          <Plus size={14} />
          Create Card
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
          <AlertCircle size={14} className="shrink-0" />
          {error}
          <button
            onClick={fetchCards}
            className="ml-auto text-xs underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 size={14} className="animate-spin" />
          Loading cards…
        </div>
      )}

      {/* Create form */}
      {showCreate && (
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-black dark:text-white">New Identity Card</h2>
            <button
              onClick={() => setShowCreate(false)}
              className="text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Select the claims to include in this card.
          </p>

          {claimsLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Loader2 size={14} className="animate-spin" />
              Loading claims…
            </div>
          ) : userClaims.length === 0 ? (
            <p className="text-sm text-gray-400">No claims available. Create claims first.</p>
          ) : (
            <div className="space-y-2">
              {userClaims.map((c) => (
                <label
                  key={c.tip}
                  className="flex items-center gap-3 p-2 rounded-md border border-gray-100 dark:border-gray-900 hover:border-gray-200 dark:hover:border-gray-800 cursor-pointer transition-colors"
                >
                  <div
                    className={[
                      'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                      selected.has(c.tip)
                        ? 'bg-black dark:bg-white border-black dark:border-white'
                        : 'border-gray-300 dark:border-gray-700',
                    ].join(' ')}
                    onClick={() => handleToggle(c.tip)}
                  >
                    {selected.has(c.tip) && <Check size={10} className="text-white dark:text-black" />}
                  </div>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={selected.has(c.tip)}
                    onChange={() => handleToggle(c.tip)}
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-black dark:text-white font-medium truncate">
                      {c.display_label ?? c.claim_type}
                    </p>
                    <p className="text-xs font-mono text-gray-400 dark:text-gray-500 truncate">
                      {truncateTip(c.tip)}
                    </p>
                  </div>
                  <span className="ml-auto text-xs text-gray-400 shrink-0 capitalize">
                    {c.claim_type.replace(/_/g, ' ')}
                  </span>
                </label>
              ))}
            </div>
          )}

          {createError && (
            <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
              <AlertCircle size={14} />
              {createError}
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={handleCreate}
              disabled={selected.size === 0 || creating}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {creating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Creating…
                </>
              ) : (
                <>
                  <Plus size={14} />
                  Create ({selected.size} claim{selected.size !== 1 ? 's' : ''})
                </>
              )}
            </button>
            <button
              onClick={() => setShowCreate(false)}
              className="px-3 py-1.5 rounded-md text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Cards list */}
      {!loading && !error && cards.length === 0 && !showCreate && (
        <div className="py-12 text-center rounded-lg border border-dashed border-gray-200 dark:border-gray-800">
          <CreditCard size={28} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">No identity cards yet.</p>
          <button
            onClick={handleOpenCreate}
            className="text-xs text-gray-500 dark:text-gray-400 underline hover:no-underline"
          >
            Create your first card
          </button>
        </div>
      )}

      {cards.length > 0 && (
        <div className="space-y-2">
          {cards.map((card) => (
            <Link
              key={card.tip}
              to={`/identity-cards/${card.tip}`}
              className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors bg-white dark:bg-black"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CreditCard size={16} className="text-gray-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-mono text-gray-700 dark:text-gray-300 truncate">
                    {truncateTip(card.tip)}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {card.total_claims} claim{card.total_claims !== 1 ? 's' : ''}
                    {card.created_at ? ` · ${formatDate(card.created_at)}` : ''}
                  </p>
                  {card.claims_included.length > 0 && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">
                      {card.claims_included.map((c) => c.display_label || c.claim_type).join(', ')}
                    </p>
                  )}
                </div>
              </div>
              <ArrowRight size={14} className="text-gray-300 dark:text-gray-700 shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
