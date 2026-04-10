import { Link } from 'react-router'
import { CheckCircle, Circle, Loader2, ExternalLink } from 'lucide-react'

export interface ClaimCardProps {
  title: string
  icon: React.ReactNode
  status: 'claimed' | 'not-claimed' | 'loading'
  tip?: string
  displayLabel?: string
  href: string
  disabled?: boolean
}

function truncateTip(tip: string): string {
  if (tip.length <= 16) return tip
  return `${tip.slice(0, 8)}...${tip.slice(-4)}`
}

export function ClaimCard({ title, icon, status, tip, displayLabel, href, disabled }: ClaimCardProps) {
  const card = (
    <div
      className={[
        'flex flex-col gap-3 p-4 rounded-lg border transition-colors',
        disabled
          ? 'border-gray-100 dark:border-gray-900 bg-gray-50 dark:bg-gray-950 cursor-not-allowed opacity-60'
          : status === 'claimed'
          ? 'border-gray-200 dark:border-gray-800 bg-white dark:bg-black hover:border-gray-300 dark:hover:border-gray-700'
          : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-black hover:border-gray-300 dark:hover:border-gray-700',
      ].join(' ')}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 shrink-0 text-gray-600 dark:text-gray-400">{icon}</span>
          <span className="text-sm font-medium text-black dark:text-white">{title}</span>
        </div>

        {/* Status badge */}
        {status === 'loading' && (
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Loader2 size={12} className="animate-spin" />
            Loading
          </span>
        )}
        {status === 'claimed' && (
          <span className="flex items-center gap-1 text-xs text-black dark:text-white font-medium">
            <CheckCircle size={12} />
            Claimed
          </span>
        )}
        {status === 'not-claimed' && (
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Circle size={12} />
            Not claimed
          </span>
        )}
      </div>

      {/* Display label */}
      {displayLabel && (
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate">{displayLabel}</p>
      )}

      {/* Tip hash */}
      {tip && (
        <p className="text-xs font-mono text-gray-400 dark:text-gray-500 truncate">{truncateTip(tip)}</p>
      )}

      {/* Link */}
      {!disabled && (
        <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-auto">
          <ExternalLink size={10} />
          <span>{status === 'claimed' ? 'View details' : 'Create claim'}</span>
        </div>
      )}
    </div>
  )

  if (disabled) return card

  return (
    <Link to={href} className="block">
      {card}
    </Link>
  )
}
