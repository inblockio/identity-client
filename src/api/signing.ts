import { request } from './client'
import type {
  SignPrepareRequest,
  SignPrepareResponse,
  SignCompleteRequest,
  SignCompleteResponse,
} from './types'

export const signing = {
  prepare: (tip: string, body: SignPrepareRequest) =>
    request<SignPrepareResponse>('POST', `/api/claims/${encodeURIComponent(tip)}/sign/prepare`, body),
  complete: (tip: string, body: SignCompleteRequest) =>
    request<SignCompleteResponse>('POST', `/api/claims/${encodeURIComponent(tip)}/sign/complete`, body),
}
