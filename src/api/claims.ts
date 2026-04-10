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
      request<DnsInstructionsResponse>('GET', `/api/claims/dns/instructions/${encodeURIComponent(tip)}`),
    create: (body: DnsClaimCreateRequest) =>
      request<DnsClaimCreateResponse>('POST', '/api/claims/dns/create', body),
  },

  ens: {
    resolve: (address: string) =>
      request<EnsResolveResponse>('GET', `/api/claims/ens/resolve/${encodeURIComponent(address)}`),
    resolveName: (name: string) =>
      request<EnsResolveNameResponse>('GET', `/api/claims/ens/resolve-name/${encodeURIComponent(name)}`),
    create: (body: EnsCreateRequest) =>
      request<EnsCreateResponse>('POST', '/api/claims/ens/create', body),
  },

  // email and phone share the OTP endpoints — channel field ("email"/"sms") selects the delivery method
  email: {
    sendCode: (body: SendCodeRequest) =>
      request<SendCodeResponse>('POST', '/api/claims/send-code', body),
    verifyCode: (body: VerifyCodeRequest) =>
      request<VerifyCodeResponse>('POST', '/api/claims/verify-code', body),
    create: (body: EmailClaimCreateRequest) =>
      request<VerifiedClaimResponse>('POST', '/api/claims/email/create', body),
  },

  phone: {
    sendCode: (body: SendCodeRequest) =>
      request<SendCodeResponse>('POST', '/api/claims/send-code', body),
    verifyCode: (body: VerifyCodeRequest) =>
      request<VerifyCodeResponse>('POST', '/api/claims/verify-code', body),
    create: (body: PhoneClaimCreateRequest) =>
      request<VerifiedClaimResponse>('POST', '/api/claims/phone/create', body),
  },

  twilio: {
    status: () =>
      request<TwilioStatusResponse>('GET', '/api/claims/twilio-status'),
  },

  github: {
    status: () =>
      request<GitHubStatusResponse>('GET', '/api/claims/github/status'),
    init: () =>
      request<GitHubInitResponse>('POST', '/api/claims/github/init'),
    poll: (sessionId: string) =>
      request<GitHubPollResponse>('POST', `/api/claims/github/poll/${encodeURIComponent(sessionId)}`),
    create: (sessionId: string) =>
      request<GitHubCreateResponse>('POST', `/api/claims/github/create/${encodeURIComponent(sessionId)}`),
  },

  google: {
    status: () =>
      request<GoogleStatusResponse>('GET', '/api/claims/google/status'),
    create: (body: GoogleCreateRequest) =>
      request<GoogleCreateResponse>('POST', '/api/claims/google/create', body),
  },
}
