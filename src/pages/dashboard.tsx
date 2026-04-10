import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router'
import {
  Globe,
  Link as LinkIcon,
  Mail,
  Phone,
  Github,
  Chrome,
  CreditCard,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { claims as claimsApi, identityCards as identityCardsApi } from '../api'
import { useClaims } from '../store'
import { ClaimCard } from '../components/claims/claim-card'
import type { ClaimFile, IdentityCardSummary } from '../api/types'

const CLAIM_TYPES = [
  { key: 'dns_claim',    label: 'DNS Claim',    icon: <Globe size={16} />,     href: '/claims/dns' },
  { key: 'ens_claim',    label: 'ENS Claim',    icon: <LinkIcon size={16} />,  href: '/claims/ens' },
  { key: 'email_claim',  label: 'Email Claim',  icon: <Mail size={16} />,      href: '/claims/email' },
  { key: 'phone_claim',  label: 'Phone Claim',  icon: <Phone size={16} />,     href: '/claims/phone' },
  { key: 'github_claim', label: 'GitHub Claim', icon: <Github size={16} />,    href: '/claims/github' },
  { key: 'google_claim', label: 'Google Claim', icon: <Chrome size={16} />,    href: '/claims/google' },
] as const

function truncateTip(tip: string): string {
  if (tip.length <= 16) return tip
  return `${tip.slice(0, 8)}...${tip.slice(-4)}`
}

function findClaim(claims: ClaimFile[], type: string): ClaimFile | undefined {
  return claims.find((c) => c.claim_type === type)
}

export function DashboardPage() {
  const { claims, lastFetched, setClaims } = useClaims()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cards, setCards] = useState<IdentityCardSummary[]>([])
  const [cardsLoading, setCardsLoading] = useState(false)

  const fetchClaims = useCallback(async (force = false) => {
    const STALE_MS = 30_000
    if (!force && lastFetched && Date.now() - lastFetched < STALE_MS) return

    setLoading(true)
    setError(null)
    try {
      const res = await claimsApi.list('claims')
      setClaims(res.files)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load claims')
    } finally {
      setLoading(false)
    }
  }, [lastFetched, setClaims])

  const fetchCards = useCallback(async () => {
    setCardsLoading(true)
    try {
      const res = await identityCardsApi.list()
      setCards(res.cards.slice(0, 3))
    } catch {
      // best-effort — identity cards section just won't show
    } finally {
      setCardsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchClaims()
    fetchCards()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const missingTypes = CLAIM_TYPES.filter((ct) => !findClaim(claims, ct.key))

  return (
    <div className="p-6 max-w-4xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-black dark:text-white">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Overview of your Aqua identity claims.
        </p>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => fetchClaims(true)}
            className="ml-auto text-xs underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Claims grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
            Claims
          </h2>
          {loading && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Loader2 size={12} className="animate-spin" />
              Refreshing…
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {CLAIM_TYPES.map((ct) => {
            const existing = findClaim(claims, ct.key)
            return (
              <ClaimCard
                key={ct.key}
                title={ct.label}
                icon={ct.icon}
                status={loading && claims.length === 0 ? 'loading' : existing ? 'claimed' : 'not-claimed'}
                tip={existing?.tip}
                displayLabel={existing?.display_label}
                href={ct.href}
              />
            )
          })}
        </div>
      </section>

      {/* Identity Cards */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
            Recent Identity Cards
          </h2>
          <Link
            to="/identity-cards"
            className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
          >
            View all
            <ArrowRight size={12} />
          </Link>
        </div>

        {cardsLoading ? (
          <div className="flex items-center gap-2 text-sm text-gray-400 py-4">
            <Loader2 size={14} className="animate-spin" />
            Loading cards…
          </div>
        ) : cards.length === 0 ? (
          <div className="py-8 text-center rounded-lg border border-dashed border-gray-200 dark:border-gray-800">
            <CreditCard size={24} className="mx-auto text-gray-300 dark:text-gray-700 mb-2" />
            <p className="text-sm text-gray-400">No identity cards yet.</p>
            <Link
              to="/identity-cards"
              className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white mt-1 inline-block underline"
            >
              Create your first card
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {cards.map((card) => (
              <Link
                key={card.tip}
                to={`/identity-cards/${card.tip}`}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors bg-white dark:bg-black"
              >
                <div className="flex items-center gap-3">
                  <CreditCard size={16} className="text-gray-400" />
                  <div>
                    <p className="text-sm font-mono text-gray-600 dark:text-gray-400">
                      {truncateTip(card.tip)}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {card.total_claims} claim{card.total_claims !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <ArrowRight size={14} className="text-gray-300 dark:text-gray-700" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Quick actions: missing claims */}
      {!loading && missingTypes.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider mb-3">
            Quick Actions
          </h2>
          <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              {missingTypes.length === CLAIM_TYPES.length
                ? 'You have no claims yet. Start building your Aqua identity.'
                : `You have ${missingTypes.length} uncreated claim type${missingTypes.length !== 1 ? 's' : ''}.`}
            </p>
            <div className="flex flex-wrap gap-2">
              {missingTypes.map((ct) => (
                <Link
                  key={ct.key}
                  to={ct.href}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
                >
                  <span className="w-3.5 h-3.5 shrink-0">{ct.icon}</span>
                  {ct.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
