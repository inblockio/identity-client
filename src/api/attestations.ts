import { request } from './client'
import type {
  AttestRequest,
  AttestResponse,
  AttestPrepareRequest,
  AttestPrepareResponse,
  AttestCompleteRequest,
  AttestCompleteResponse,
  AttestationListResponse,
} from './types'

export const attestations = {
  attest: (tip: string, body: AttestRequest) =>
    request<AttestResponse>('POST', `/api/claims/${encodeURIComponent(tip)}/attest`, body),
  prepare: (tip: string, body: AttestPrepareRequest) =>
    request<AttestPrepareResponse>('POST', `/api/claims/${encodeURIComponent(tip)}/attest/prepare`, body),
  complete: (tip: string, body: AttestCompleteRequest) =>
    request<AttestCompleteResponse>('POST', `/api/claims/${encodeURIComponent(tip)}/attest/complete`, body),
  list: (tip: string) =>
    request<AttestationListResponse>('GET', `/api/claims/${encodeURIComponent(tip)}/attestations`),
}
