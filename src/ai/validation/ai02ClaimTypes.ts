export const AI02_PROTOCOL = 'AI-02-v1' as const;
export const AI02_MAX_CLAIMS = 256;
export const AI02_MAX_OUTPUT_LENGTH = 131072;

type Claim<K extends string> = { readonly kind: K; readonly claimId: string; readonly targetId: string };
export type Ai02Claim = Claim<'CANONICAL'> | Claim<'FINDING'> | Claim<'RELATIONSHIP'> | Claim<'RULE'>;
export interface Ai02ClaimSubmission {
  readonly schemaVersion: typeof AI02_PROTOCOL;
  readonly claims: readonly Ai02Claim[];
}
export type Ai02ClaimRejectionReason =
  | 'INVENTED_ID' | 'DUPLICATE_CLAIM_ID' | 'TASK_MISMATCH' | 'CANONICAL_SOURCE_MISMATCH'
  | 'OWNER_VIOLATION' | 'UNAVAILABLE_TARGET' | 'RELATIONSHIP_DIRECTION_MISMATCH'
  | 'POLARITY_MISMATCH' | 'RULE_ASSOCIATION_INVALID' | 'SELECTED_PERIOD_REFERENCE_REQUIRED'
  | 'INSUFFICIENT_CLAIMS' | 'VERSION_PROVENANCE_REQUIRED' | 'UNSUPPORTED_PROSE' | 'ADDITIONAL_PROPERTIES' | 'LIMIT_EXCEEDED' | 'PROVIDER_PROTOCOL_UNSUPPORTED';
export interface Ai02ValidationDiagnostic {
  readonly reason: Ai02ClaimRejectionReason;
  readonly claimIndex?: number;
}
export interface Ai02ValidationResult {
  readonly outcome: 'PASS' | 'PARTIAL' | 'REJECT';
  readonly acceptedClaims: readonly Ai02Claim[];
  readonly rejectedClaims: readonly { readonly claimIndex: number; readonly reason: Ai02ClaimRejectionReason }[];
  readonly diagnostics: readonly Ai02ValidationDiagnostic[];
}
