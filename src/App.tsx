import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import { AuthGuard } from './components/layout/auth-guard'
import { AppShell } from './components/layout/app-shell'
import { DashboardPage } from './pages/dashboard'
import { DnsPage } from './pages/dns'
import { EnsPage } from './pages/ens'
import { EmailPage } from './pages/email'
import { PhonePage } from './pages/phone'
import { GitHubPage } from './pages/github'
import { GooglePage } from './pages/google'
import { ClaimDetailPage } from './pages/claim-detail'
import { IdentityCardsPage } from './pages/identity-cards'
import { IdentityCardDetailPage } from './pages/identity-card-detail'
import { AttestationsPage } from './pages/attestations'
import { SettingsPage } from './pages/settings'

import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AuthGuard>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/claims/dns" element={<DnsPage />} />
            <Route path="/claims/ens" element={<EnsPage />} />
            <Route path="/claims/email" element={<EmailPage />} />
            <Route path="/claims/phone" element={<PhonePage />} />
            <Route path="/claims/github" element={<GitHubPage />} />
            <Route path="/claims/google" element={<GooglePage />} />
            <Route path="/claims/:tip" element={<ClaimDetailPage />} />
            <Route path="/identity-cards" element={<IdentityCardsPage />} />
            <Route path="/identity-cards/:tip" element={<IdentityCardDetailPage />} />
            <Route path="/attestations" element={<AttestationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </AppShell>
      </AuthGuard>
    </BrowserRouter>
  )
}

export default App
