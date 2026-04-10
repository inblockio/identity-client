import { useEffect, useState, useCallback } from 'react'
import { NavLink } from 'react-router'
import {
  LayoutDashboard,
  Globe,
  Link,
  Mail,
  Phone,
  Github,
  Chrome,
  CreditCard,
  ShieldCheck,
  Settings,
  Sun,
  Moon,
  Copy,
  LogOut,
} from 'lucide-react'
import { claims as claimsApi, auth as authApi } from '../../api'
import { useAuth, useTheme, useClaims } from '../../store'

interface ProviderStatus {
  twilio: boolean
  github: boolean
  google: boolean
  loading: boolean
}

function truncateAddress(address: string): string {
  if (address.length <= 12) return address
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

interface NavItemProps {
  to: string
  icon: React.ReactNode
  label: string
  disabled?: boolean
  disabledReason?: string
  end?: boolean
}

function NavItem({ to, icon, label, disabled, disabledReason, end }: NavItemProps) {
  if (disabled) {
    return (
      <span
        title={disabledReason ?? 'Not available'}
        aria-disabled="true"
        className="flex items-center gap-3 px-3 py-2 rounded-md text-sm cursor-not-allowed text-gray-300 dark:text-gray-600 select-none"
      >
        <span className="w-4 h-4 shrink-0">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
    )
  }

  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
          isActive
            ? 'bg-gray-100 dark:bg-gray-900 text-black dark:text-white font-medium'
            : 'text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-950',
        ].join(' ')
      }
    >
      <span className="w-4 h-4 shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
    </NavLink>
  )
}

export function Sidebar() {
  const { address, nonce, clearSession } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { clearClaims } = useClaims()

  const [providerStatus, setProviderStatus] = useState<ProviderStatus>({
    twilio: false,
    github: false,
    google: false,
    loading: true,
  })

  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function fetchStatuses() {
      // Promise.allSettled never rejects — individual failures surface as rejected entries
      const [twilioRes, githubRes, googleRes] = await Promise.allSettled([
        claimsApi.twilio.status(),
        claimsApi.github.status(),
        claimsApi.google.status(),
      ])

      if (cancelled) return

      setProviderStatus({
        twilio: twilioRes.status === 'fulfilled' && twilioRes.value.enabled,
        github: githubRes.status === 'fulfilled' && githubRes.value.enabled,
        google: googleRes.status === 'fulfilled' && googleRes.value.enabled,
        loading: false,
      })
    }

    fetchStatuses()
    return () => {
      cancelled = true
    }
  }, [])

  const handleCopyAddress = useCallback(() => {
    if (!address) return
    navigator.clipboard.writeText(address).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }).catch(() => {
      // Copy failed (e.g. non-HTTPS context) — silently ignore, no feedback needed
    })
  }, [address])

  const handleLogout = useCallback(async () => {
    try {
      if (nonce) await authApi.logout(nonce)
    } catch {
      // best-effort server logout — client state is cleared regardless
      if (import.meta.env.DEV) console.warn('[logout] server-side logout failed')
    }
    clearSession()
    clearClaims()
  }, [clearSession, clearClaims])

  const { twilio, github, google } = providerStatus

  return (
    <aside className="hidden md:flex flex-col w-56 shrink-0 h-screen bg-white dark:bg-black border-r border-gray-200 dark:border-gray-800">
      {/* Logo / title */}
      <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-800">
        <span className="text-sm font-semibold tracking-tight text-black dark:text-white">
          Aqua Identity
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <NavItem to="/dashboard" icon={<LayoutDashboard size={16} />} label="Dashboard" end />

        {/* Claims section */}
        <div className="pt-4 pb-1 px-3">
          <span className="text-xs text-gray-400 uppercase tracking-wider font-medium">
            Claims
          </span>
        </div>

        <NavItem to="/claims/dns" icon={<Globe size={16} />} label="DNS Claim" />
        <NavItem to="/claims/ens" icon={<Link size={16} />} label="ENS Claim" />
        <NavItem
          to="/claims/email"
          icon={<Mail size={16} />}
          label="Email Claim"
          disabled={!twilio}
          disabledReason="Not available — Twilio not configured"
        />
        <NavItem
          to="/claims/phone"
          icon={<Phone size={16} />}
          label="Phone Claim"
          disabled={!twilio}
          disabledReason="Not available — Twilio not configured"
        />
        <NavItem
          to="/claims/github"
          icon={<Github size={16} />}
          label="GitHub Claim"
          disabled={!github}
          disabledReason="Not available — GitHub OAuth not configured"
        />
        <NavItem
          to="/claims/google"
          icon={<Chrome size={16} />}
          label="Google Claim"
          disabled={!google}
          disabledReason="Not available — Google OAuth not configured"
        />

        {/* Other pages */}
        <div className="pt-4" />
        <NavItem to="/identity-cards" icon={<CreditCard size={16} />} label="Identity Cards" />
        <NavItem to="/attestations" icon={<ShieldCheck size={16} />} label="Attestations" />
        <NavItem to="/settings" icon={<Settings size={16} />} label="Settings" />
      </nav>

      {/* Bottom section */}
      <div className="px-3 py-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-md text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-950 transition-colors"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </button>

        {/* Address pill */}
        {address && (
          <button
            onClick={handleCopyAddress}
            title={copied ? 'Copied!' : 'Click to copy address'}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-md text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-950 transition-colors font-mono"
          >
            <Copy size={14} className="shrink-0" />
            <span className="truncate">{copied ? 'Copied!' : truncateAddress(address)}</span>
          </button>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          title="Sign out"
          className="flex items-center gap-2 w-full px-3 py-2 rounded-md text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-950 transition-colors"
        >
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  )
}
