import { useEffect, useState, useCallback } from 'react'
import { Sun, Moon, Loader2, AlertCircle, CheckCircle, Server, User, Activity } from 'lucide-react'
import { discovery } from '../api'
import { useAuth, useTheme } from '../store'
import { truncateTip } from '../lib/format'
import { CopyButton } from '../components/ui/copy-button'
import type { WellKnownResponse } from '../api/types'

export function SettingsPage() {
  const { address, expiresAt } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const [serverInfo, setServerInfo] = useState<WellKnownResponse | null>(null)
  const [serverLoading, setServerLoading] = useState(true)
  const [serverError, setServerError] = useState<string | null>(null)

  const [health, setHealth] = useState<string | null>(null)
  const [healthLoading, setHealthLoading] = useState(false)
  const [healthError, setHealthError] = useState<string | null>(null)

  const fetchServerInfo = useCallback(async () => {
    setServerLoading(true)
    setServerError(null)
    try {
      const res = await discovery.wellKnown()
      setServerInfo(res)
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'Failed to load server info')
    } finally {
      setServerLoading(false)
    }
  }, [])

  const checkHealth = useCallback(async () => {
    setHealthLoading(true)
    setHealthError(null)
    setHealth(null)
    try {
      const text = await discovery.health()
      setHealth(text.trim())
    } catch (e) {
      setHealthError(e instanceof Error ? e.message : 'Health check failed')
    } finally {
      setHealthLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchServerInfo()
    checkHealth()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="p-6 max-w-2xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-black dark:text-white">Settings</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Server info, session details, and preferences.
        </p>
      </div>

      {/* Server info */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Server size={14} className="text-gray-400" />
          <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
            Server Info
          </h2>
        </div>

        {serverLoading && (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Loader2 size={14} className="animate-spin" />
            Loading server info…
          </div>
        )}
        {serverError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-100 dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300">
            <AlertCircle size={14} className="shrink-0" />
            {serverError}
            <button
              onClick={fetchServerInfo}
              className="ml-auto text-xs underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}
        {serverInfo && (
          <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black divide-y divide-gray-100 dark:divide-gray-900">
            <Row label="Protocol" value={`${serverInfo.protocol} v${serverInfo.version}`} />
            <Row label="Auth method" value={serverInfo.auth_method} />
            <Row
              label="Server DID"
              value={serverInfo.server_did}
              mono
              truncate
              copyable
            />
            <Row
              label="Ethereum address"
              value={serverInfo.ethereum_address}
              mono
              truncate
              copyable
            />
            <div className="px-4 py-3">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Supported claims</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {serverInfo.supported_claims.map((ct) => (
                  <span
                    key={ct}
                    className="px-2 py-0.5 text-xs rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400"
                  >
                    {ct.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Session info */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <User size={14} className="text-gray-400" />
          <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
            Session Info
          </h2>
        </div>
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black divide-y divide-gray-100 dark:divide-gray-900">
          <Row
            label="Connected address"
            value={address ?? '—'}
            mono
            truncate
            copyable={!!address}
          />
          <Row
            label="Session expires"
            value={expiresAt ? new Date(expiresAt).toLocaleString() : '—'}
          />
        </div>
      </section>

      {/* Theme */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
          Appearance
        </h2>
        <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black">
          <div>
            <p className="text-sm font-medium text-black dark:text-white">Theme</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              Currently {theme === 'dark' ? 'dark' : 'light'} mode
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-gray-600 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun size={14} />
                Switch to light
              </>
            ) : (
              <>
                <Moon size={14} />
                Switch to dark
              </>
            )}
          </button>
        </div>
      </section>

      {/* Health check */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Activity size={14} className="text-gray-400" />
          <h2 className="text-sm font-semibold text-black dark:text-white uppercase tracking-wider">
            Health Check
          </h2>
        </div>
        <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-black">
          <div>
            {healthLoading && (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Loader2 size={14} className="animate-spin" />
                Checking…
              </div>
            )}
            {!healthLoading && health !== null && !healthError && (
              <div className="flex items-center gap-2 text-sm text-black dark:text-white">
                <CheckCircle size={14} className="text-green-600 dark:text-green-400" />
                <span className="font-mono">{health}</span>
              </div>
            )}
            {!healthLoading && healthError && (
              <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <AlertCircle size={14} />
                {healthError}
              </div>
            )}
          </div>
          <button
            onClick={checkHealth}
            disabled={healthLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {healthLoading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Activity size={13} />
            )}
            Check
          </button>
        </div>
      </section>
    </div>
  )
}

interface RowProps {
  label: string
  value: string
  mono?: boolean
  truncate?: boolean
  copyable?: boolean
}

function Row({ label, value, mono, truncate: shouldTruncate, copyable }: RowProps) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <p className="text-xs text-gray-500 dark:text-gray-400 shrink-0">{label}</p>
      <div className="flex items-center gap-2 min-w-0">
        <p
          className={[
            'text-sm text-black dark:text-white',
            mono ? 'font-mono' : '',
            shouldTruncate ? 'truncate' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          title={value}
        >
          {shouldTruncate && value.length > 20 ? truncateTip(value) : value}
        </p>
        {copyable && value !== '—' && <CopyButton value={value} size={12} />}
      </div>
    </div>
  )
}
