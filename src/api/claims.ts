import { request, requestBlob } from './client'
import type {
  FilesResponse,
  DnsInstructionsResponse,
  DnsClaimCreateRequest,
  DnsClaimCreateResponse,
  EnsResolveResponse,
  EnsResolveNameResponse,
  EnsCreateRequest,
  EnsCreateResponse,
  TwilioStatusResponse,
  SendCodeRequest,
  SendCodeResponse,
  VerifyCodeRequest,
  VerifyCodeResponse,
  EmailClaimCreateRequest,
  PhoneClaimCreateRequest,
  VerifiedClaimResponse,
  GitHubStatusResponse,
  GitHubInitResponse,
  GitHubPollResponse,
  GitHubCreateResponse,
  GoogleStatusResponse,
  GoogleCreateRequest,
  GoogleCreateResponse,
} from './types'

export const claims = {
  list: (filter?: string) =>
    request<FilesResponse>('GET', filter ? `/api/files?filter=${encodeURIComponent(filter)}` : '/api/files'),

  export: (tip: string) =>
    requestBlob('GET', `/api/claims/${encodeURIComponent(tip)}/export`),

  dns: {
    getInstructions: (tip: string) =>
      request<DnsInstructionsResponse>('GET', `/api/claims/${encodeURIComponent(tip)}/dns/instructions`),
    create: (body: DnsClaimCreateRequest) =>
      request<DnsClaimCreateResponse>('POST', '/api/claims/dns', body),
  },

  ens: {
    resolve: (address: string) =>
      request<EnsResolveResponse>('GET', `/api/claims/ens/resolve/${encodeURIComponent(address)}`),
    resolveName: (name: string) =>
      request<EnsResolveNameResponse>('GET', `/api/claims/ens/resolve-name/${encodeURIComponent(name)}`),
    create: (body: EnsCreateRequest) =>
      request<EnsCreateResponse>('POST', '/api/claims/ens', body),
  },

  email: {
    sendCode: (body: SendCodeRequest) =>
      request<SendCodeResponse>('POST', '/api/claims/email/send-code', body),
    verifyCode: (body: VerifyCodeRequest) =>
      request<VerifyCodeResponse>('POST', '/api/claims/email/verify-code', body),
    create: (body: EmailClaimCreateRequest) =>
      request<VerifiedClaimResponse>('POST', '/api/claims/email', body),
  },

  phone: {
    sendCode: (body: SendCodeRequest) =>
      request<SendCodeResponse>('POST', '/api/claims/phone/send-code', body),
    verifyCode: (body: VerifyCodeRequest) =>
      request<VerifyCodeResponse>('POST', '/api/claims/phone/verify-code', body),
    create: (body: PhoneClaimCreateRequest) =>
      request<VerifiedClaimResponse>('POST', '/api/claims/phone', body),
  },

  twilio: {
    status: () =>
      request<TwilioStatusResponse>('GET', '/api/claims/twilio/status'),
  },

  github: {
    status: () =>
      request<GitHubStatusResponse>('GET', '/api/claims/github/status'),
    init: () =>
      request<GitHubInitResponse>('POST', '/api/claims/github/init'),
    poll: (sessionId: string) =>
      request<GitHubPollResponse>('GET', `/api/claims/github/poll/${encodeURIComponent(sessionId)}`),
    create: (sessionId: string) =>
      request<GitHubCreateResponse>('POST', '/api/claims/github', { session_id: sessionId }),
  },

  google: {
    status: () =>
      request<GoogleStatusResponse>('GET', '/api/claims/google/status'),
    create: (body: GoogleCreateRequest) =>
      request<GoogleCreateResponse>('POST', '/api/claims/google', body),
  },
}
