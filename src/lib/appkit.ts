import { createAppKit } from '@reown/appkit/react'
import { mainnet, sepolia } from '@reown/appkit/networks'
import { QueryClient } from '@tanstack/react-query'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'

export const queryClient = new QueryClient()

// NOTE: VITE_REOWN_PROJECT_ID is a placeholder — replace with a real project ID
// from https://cloud.reown.com before deploying.
const projectId = import.meta.env.VITE_REOWN_PROJECT_ID ?? ''

const metadata = {
  name: 'Aqua Identity',
  description: 'Aqua Protocol Identity Explorer',
  url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173',
  icons: [],
}

const networks = [mainnet, sepolia] as const

export const wagmiAdapter = new WagmiAdapter({ networks, projectId })

createAppKit({
  adapters: [wagmiAdapter],
  networks,
  projectId,
  metadata,
  features: {
    email: false,
    socials: [],
    analytics: false,
  },
  themeMode: 'dark',
})
