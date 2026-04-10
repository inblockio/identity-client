// Auth
export interface NonceResponse { nonce: string }
export interface SiweVerifyRequest { message: string; signature: string }
export interface SiweVerifyResponse { address: string; nonce: string; expires_at: string; is_admin: boolean }
export interface SessionResponse { address: string; nonce: string; expires_at: string; is_admin: boolean }
export interface LogoutResponse { success: boolean }

// DNS
export interface DnsInstructionsResponse { domain: string; txt_name: string; txt_value: string; signer_did: string }
export interface DnsClaimCreateRequest { domain: string }
export interface DnsClaimCreateResponse { success: boolean; tip: string; domain: string; verification_status: string }

// ENS
export interface EnsResolveResponse { found: boolean; address: string; ens_name: string | null; expiry: number | null; expiry_date: string | null }
export interface EnsResolveNameResponse { found: boolean; ens_name: string; address: string | null }
export interface EnsCreateRequest { address: string }
export interface EnsCreateResponse { success: boolean; tip: string; ens_name: string; expiry: number | null }

// Twilio / Email / Phone
export interface TwilioStatusResponse { enabled: boolean }
export interface SendCodeRequest { target: string; channel: string }
export interface SendCodeResponse { success: boolean; message: string }
export interface VerifyCodeRequest { target: string; code: string }
export interface VerifyCodeResponse { success: boolean; message: string; verification_token: string | null }
export interface EmailClaimCreateRequest { email: string; verification_token: string; display_name?: string }
export interface PhoneClaimCreateRequest { phone_number: string; verification_token: string; display_name?: string }
export interface VerifiedClaimResponse { success: boolean; tip: string; claim_type: string }

// Google
export interface GoogleStatusResponse { enabled: boolean }
export interface GoogleCreateRequest { id_token: string }
export interface GoogleCreateResponse { success: boolean; tip: string; email: string; display_name: string | null }

// GitHub
export interface GitHubStatusResponse { enabled: boolean }
export interface GitHubInitResponse { success: boolean; session_id: string; user_code: string; verification_url: string }
export interface GitHubPollResponse { success: boolean; status: 'pending' | 'approved' | 'expired'; github_username: string | null }
export interface GitHubCreateResponse { success: boolean; tip: string; github_username: string; gist_url: string | null }

// Signing
export interface SignPrepareRequest { wallet_address: string }
export interface SignPrepareResponse { message_hex: string; message_utf8: string; signer_did: string }
export interface SignCompleteRequest { message_hex: string; signature: string; wallet_address: string }
export interface SignCompleteResponse { success: boolean; new_tip: string; signer_did: string }

// Attestation
export interface AttestRequest { wallet_address: string }
export interface AttestResponse { success: boolean; new_tip: string }
export interface AttestPrepareRequest { context?: string; valid_from?: number; valid_until?: number }
export interface AttestPrepareResponse { message_hex: string; message_utf8: string; signer_did: string }
export interface AttestCompleteRequest { message_hex: string; signature: string; wallet_address: string }
export interface AttestCompleteResponse { success: boolean; attestation_tip: string; claim_tip: string }
export interface AttestationInfo { tip: string; attester: string; attester_did: string; context: string; valid_from: number | null; valid_until: number | null; created_at: string }
export interface AttestationListResponse { success: boolean; attestations: AttestationInfo[]; total: number }

// Identity Cards
export interface CreateIdentityCardRequest { claim_tips: string[] }
export interface IdentityCardClaimSummary { tip: string; claim_type: string; display_label: string }
export interface IdentityCardResponse { success: boolean; tip: string; total_claims: number; claims_included: IdentityCardClaimSummary[] }
export interface IdentityCardSummary { tip: string; total_claims: number; created_at: number; claims_included: IdentityCardClaimSummary[] }
export interface IdentityCardListResponse { success: boolean; cards: IdentityCardSummary[] }

// Files / Discovery
export interface ClaimFile { tip: string; claim_type: string; display_label?: string; created_at?: number }
export interface FilesResponse { success: boolean; files: ClaimFile[]; total: number }
export interface WellKnownResponse { protocol: string; version: string; server_did: string; ethereum_address: string; supported_claims: string[]; auth_method: string; endpoints: Record<string, string> }
