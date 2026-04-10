# Identity Client — Design Spec

**Date:** 2026-04-10
**Status:** Approved
**Stack:** React 19, Vite, React Router v7, Zustand, Reown AppKit, Tailwind v4, shadcn/ui

## Overview

A full-featured, auth-gated identity explorer dashboard for the Aqua Protocol identity server. Users connect their Ethereum wallet via Reown AppKit, authenticate via SIWE, and manage their identity claims, signatures, attestations, and identity cards.

Everything is behind wallet authentication. No public/anonymous access.

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  App Shell                       │
│  ┌──────────┐  ┌─────────────────────────────┐  │
│  │  Sidebar  │  │       Content Area          │  │
│  │           │  │                             │  │
│  │ Dashboard │  │   <Route Component />       │  │
│  │ Claims    │  │                             │  │
│  │  ├ DNS    │  │   Each route fetches its    │  │
│  │  ├ ENS    │  │   own data via api client   │  │
│  │  ├ Email  │  │                             │  │
│  │  ├ Phone  │  │                             │  │
│  │  ├ GitHub │  │                             │  │
│  │  └ Google │  │                             │  │
│  │ Identity  │  │                             │  │
│  │  Cards    │  │                             │  │
│  │ Attesta-  │  │                             │  │
│  │  tions    │  │                             │  │
│  │ Settings  │  │                             │  │
│  │           │  │                             │  │
│  │ [theme]   │  │                             │  │
│  │ [logout]  │  └─────────────────────────────┘  │
│  └──────────┘                                    │
└─────────────────────────────────────────────────┘
```

### Layers

1. **Reown AppKit** — Wallet connection, SIWE signing, persisted in localStorage
2. **Auth Guard** — Wraps entire app. No wallet or no valid session = connect screen
3. **API Client** — Thin fetch wrapper, attaches session nonce header, handles 401
4. **Zustand Store** — Auth state, theme preference, lightweight claims cache
5. **React Router** — Sidebar layout with nested child routes

Each page component fetches its own data via the API client. Zustand only holds cross-cutting state (auth, theme), not per-page server data.

## Auth Flow

### Startup Sequence

```
App Mount
  → AppKit auto-reconnects wallet (localStorage)
  → Read stored nonce from localStorage
  → GET /auth/session (nonce header)
  → Valid? → Render app
  → Invalid/expired? → Show "Sign to continue" prompt
  → No wallet? → Show connect screen
```

### First-Time Connection

```
User clicks "Connect Wallet"
  → Reown AppKit modal opens
  → User selects wallet & connects
  → GET /auth/nonce → receive nonce
  → Construct SIWE message (EIP-4361)
  → AppKit signs message via wallet
  → POST /auth/siwe/verify { message, signature }
  → Store nonce in localStorage
  → Zustand updates: { address, nonce, expiresAt }
  → Navigate to Dashboard
```

### Session Expiry

- API client intercepts 401 responses globally
- On 401: clear Zustand session state, show "Session expired, sign again" modal
- Wallet stays connected (AppKit), only server session needs renewal
- User signs new SIWE message, seamless re-auth without reconnecting wallet

### Logout

```
User clicks Logout
  → DELETE /auth/session (nonce header)
  → Clear nonce from localStorage
  → Clear Zustand state
  → AppKit disconnect wallet
  → Redirect to connect screen
```

### Components

- `ConnectScreen` — Full-page, centered. Aqua Identity branding + AppKit connect button
- `SignPrompt` — Modal overlay when wallet connected but session expired
- `AuthGuard` — Wrapper. Checks wallet + session state, renders children or auth screen

## Routes

```
/                     → Dashboard (redirect)
/dashboard            → Overview of all claims + identity cards
/claims/dns           → DNS claim management
/claims/ens           → ENS claim management
/claims/email         → Email claim (OTP flow)
/claims/phone         → Phone claim (OTP flow)
/claims/github        → GitHub claim (device flow)
/claims/google        → Google claim (OAuth)
/claims/:tip          → Single claim detail view
/identity-cards       → List & create identity cards
/identity-cards/:tip  → Single identity card detail
/attestations         → Attestations given/received
/settings             → Theme toggle, server info, export
```

### Page Descriptions

**Dashboard** — Cards grid showing each claim type with status (claimed / not claimed). List of identity cards. Quick actions to create missing claims. Fetches `GET /api/files?filter=claims` on mount.

**Claim pages** — Each follows a pattern:
- Top: existing claim with details, signing status, attestation count
- Below: create form/flow if no claim exists
- Shared: "Sign with MetaMask" button, export button, attestation list

**Single claim detail (`/claims/:tip`)** — Full tree view. All revisions, signatures, attestations. Export as `.aqua.json`. Sign and attest actions.

**Identity Cards** — List of cards with included claims summary. Create by selecting from existing claims. Detail view shows all linked claims.

**Attestations** — Attestations received on your claims. Ability to attest to a claim by tip.

**Settings** — Theme toggle, server discovery info from `/.well-known/aqua-identity`, connected wallet address, session info.

## API Client & State Management

### API Client (`src/api/client.ts`)

- Base URL from `VITE_IDENTITY_SERVER_URL` env var
- Every request attaches `nonce` header from Zustand store
- Typed request/response for all endpoints
- Global 401 interceptor triggers re-auth flow
- Organized by domain:

```ts
api.auth.getNonce()
api.auth.verifySignature(message, signature)
api.auth.getSession()
api.auth.logout()

api.claims.dns.getInstructions(tip)
api.claims.dns.create(domain)
api.claims.ens.resolve(address)
api.claims.ens.resolveName(name)
api.claims.ens.create(address)
api.claims.email.sendCode(target, channel)
api.claims.email.verifyCode(target, code)
api.claims.email.create(email, token, displayName?)
api.claims.phone.sendCode(target, channel)
api.claims.phone.verifyCode(target, code)
api.claims.phone.create(phone, token, displayName?)
api.claims.github.status()
api.claims.github.init()
api.claims.github.poll(sessionId)
api.claims.github.create(sessionId)
api.claims.google.status()
api.claims.google.create(idToken)
api.claims.twilio.status()

api.signing.prepare(tip, walletAddress)
api.signing.complete(tip, messageHex, signature, walletAddress)

api.attestations.prepare(tip, context?, validFrom?, validUntil?)
api.attestations.complete(tip, messageHex, signature, walletAddress)
api.attestations.list(tip)

api.identityCards.create(claimTips)
api.identityCards.list()
api.identityCards.get(tip)
api.identityCards.delete(tip)

api.files.list(filter?)
api.claims.export(tip)
api.discovery()
```

### Zustand Store

Split into slices:

- **`authSlice`** — `{ address, nonce, expiresAt, isAuthenticated }`. Hydrates from localStorage on startup. Actions: `setSession`, `clearSession`.
- **`themeSlice`** — `{ theme: 'light' | 'dark' }`. Persisted to localStorage. Toggles `dark` class on `<html>`.
- **`claimsSlice`** — `{ claims: ClaimSummary[], lastFetched: number }`. Invalidated after any create/sign/attest action.

## Claim Creation Flows

| Claim | Flow |
|-------|------|
| **DNS** | Enter domain → show TXT record instructions → user adds record → click verify → server checks DNS → claim created |
| **ENS** | Auto-resolve connected address → show ENS name if found → one-click create |
| **Email** | Enter email → receive OTP → enter code → verify → optionally add display name → claim created |
| **Phone** | Enter phone (E.164) → receive SMS OTP → enter code → verify → claim created |
| **GitHub** | Click "Link GitHub" → show user code + link to github.com/login/device → poll until approved → claim + gist created |
| **Google** | Click "Sign in with Google" → Google OAuth popup → ID token sent to server → claim created |

## Two-Phase MetaMask Signing

Shared `SignButton` component used on every claim detail page:

```
User clicks "Sign Claim"
  → POST /api/claims/{tip}/sign/prepare { wallet_address }
  → Receive message_hex + message_utf8
  → Show human-readable message to user
  → User confirms → AppKit personal_sign(message_hex)
  → POST /api/claims/{tip}/sign/complete { message_hex, signature, wallet_address }
  → Claim updated with new tip
  → Refresh claim detail
```

## Attestation Flow

```
On any claim detail page → "Attest" button
  → POST /api/claims/{tip}/attest/prepare { context?, valid_from?, valid_until? }
  → Receive message for signing
  → AppKit personal_sign
  → POST /api/claims/{tip}/attest/complete { message_hex, signature, wallet_address }
  → Attestation added, list refreshes
```

## Provider Status Awareness

On mount, check status endpoints:
- `GET /api/claims/twilio-status`
- `GET /api/claims/github/status`
- `GET /api/claims/google/status`

Disable claim types that aren't configured on the server. Sidebar shows these greyed out with "Not available" tooltip.

## Theme & UI

### Color System

- Tailwind v4 dark mode via `class` strategy on `<html>`
- Persisted to localStorage, falls back to `prefers-color-scheme`, defaults to dark

```
Light:  bg white, text black, borders gray-200, hover gray-100
Dark:   bg black (#0a0a0a), text white, borders gray-800, hover gray-900
```

### Component Style

- shadcn/ui as base. Components added as needed: card, input, dialog, tooltip, badge, tabs, separator
- Minimal, high-contrast. No gradients, no shadows beyond subtle card elevation
- Monospace font for hashes, tips, DIDs, addresses
- Truncated addresses with copy button (`0x1234...abcd`)

### Sidebar

- Fixed left, full height
- Collapsible to icon-only at `md` breakpoint
- Bottom: theme toggle, wallet address pill, logout
- Active route highlighted with subtle background change

### Responsive

- Desktop-first (power-user tool)
- Sidebar collapses at `md` breakpoint
- Not mobile-optimized

## File Structure

```
src/
├── api/
│   ├── client.ts          # Base fetch wrapper + interceptor
│   ├── auth.ts            # Auth endpoints
│   ├── claims.ts          # All claim CRUD endpoints
│   ├── signing.ts         # Prepare/complete signing
│   ├── attestations.ts    # Attestation endpoints
│   ├── identity-cards.ts  # Identity card endpoints
│   └── types.ts           # All request/response types
├── store/
│   ├── index.ts           # Combined store
│   ├── auth-slice.ts
│   ├── theme-slice.ts
│   └── claims-slice.ts
├── components/
│   ├── ui/                # shadcn components
│   ├── layout/
│   │   ├── sidebar.tsx
│   │   ├── app-shell.tsx
│   │   └── auth-guard.tsx
│   ├── auth/
│   │   ├── connect-screen.tsx
│   │   └── sign-prompt.tsx
│   ├── claims/
│   │   ├── claim-card.tsx       # Reusable claim summary card
│   │   ├── claim-detail.tsx     # Full claim view
│   │   ├── sign-button.tsx      # Two-phase MetaMask sign
│   │   ├── dns-form.tsx
│   │   ├── ens-form.tsx
│   │   ├── email-flow.tsx       # OTP flow
│   │   ├── phone-flow.tsx       # OTP flow
│   │   ├── github-flow.tsx      # Device flow
│   │   └── google-flow.tsx      # OAuth flow
│   ├── identity-cards/
│   │   ├── card-list.tsx
│   │   ├── card-detail.tsx
│   │   └── create-card.tsx
│   └── attestations/
│       ├── attestation-list.tsx
│       └── attest-form.tsx
├── pages/
│   ├── dashboard.tsx
│   ├── dns.tsx
│   ├── ens.tsx
│   ├── email.tsx
│   ├── phone.tsx
│   ├── github.tsx
│   ├── google.tsx
│   ├── claim-detail.tsx
│   ├── identity-cards.tsx
│   ├── identity-card-detail.tsx
│   ├── attestations.tsx
│   └── settings.tsx
├── lib/
│   └── utils.ts           # Already exists (shadcn)
├── main.tsx
└── App.tsx                # Router + AppKit provider setup
```

## Identity Server Endpoints Reference

The client consumes 34 endpoints from the identity server. Full breakdown:

- **Auth (4):** GET /auth/nonce, POST /auth/siwe/verify, GET /auth/session, DELETE /auth/session
- **DNS (2):** GET /api/claims/dns/instructions/{tip}, POST /api/claims/dns/create
- **ENS (3):** GET /api/claims/ens/resolve/{address}, GET /api/claims/ens/resolve-name/{name}, POST /api/claims/ens/create
- **Email/Phone Twilio (5):** GET /api/claims/twilio-status, POST /api/claims/send-code, POST /api/claims/verify-code, POST /api/claims/email/create, POST /api/claims/phone/create
- **Google (2):** GET /api/claims/google/status, POST /api/claims/google/create
- **GitHub (4):** GET /api/claims/github/status, POST /api/claims/github/init, POST /api/claims/github/poll/{session_id}, POST /api/claims/github/create/{session_id}
- **Signing (2):** POST /api/claims/{tip}/sign/prepare, POST /api/claims/{tip}/sign/complete
- **Attestation (4):** POST /api/claims/{tip}/attest, POST /api/claims/{tip}/attest/prepare, POST /api/claims/{tip}/attest/complete, GET /api/claims/{tip}/attestations
- **Identity Cards (4):** POST /api/claims/identity-card, GET /api/claims/identity-cards, GET /api/claims/identity-card/{tip}, DELETE /api/claims/identity-card/{tip}
- **Utility (4):** GET /.well-known/aqua-identity, GET /api/files?filter=claims, GET /api/claims/{tip}/export, GET /health

All authenticated endpoints require the `nonce` header containing a valid session nonce from SIWE authentication.
