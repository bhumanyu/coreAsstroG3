import type { Ai02Claim } from '../../../src/ai/validation/ai02ClaimTypes';

/** Catalog admission capacity; independent of selector and provider submission limits. */
export interface ClaimCatalogCapacity {
  readonly maxBytes: number;
  readonly maxChoices: number;
  readonly maxSelectedClaims: number;
  readonly maxStatementBytes: number;
}
export const DEFAULT_CLAIM_CATALOG_CAPACITY: Readonly<ClaimCatalogCapacity> = Object.freeze({
  maxBytes: 12 * 1024,
  maxChoices: 80,
  maxSelectedClaims: 24,
  maxStatementBytes: 2048,
});
export type ClaimCatalogOmissionReason =
  | 'EMPTY_STATEMENT'
  | 'STATEMENT_BYTE_LIMIT'
  | 'CATALOG_CHOICE_LIMIT'
  | 'CATALOG_BYTE_LIMIT'
  | 'AI02_VALIDATION_FAILED'
  | 'DEPENDENCY_NOT_ADMITTED'
  | 'DUPLICATE_TARGET'
  | 'CANONICAL_UNAVAILABLE_FOR_TASK';
export interface ClaimCatalogOmission {
  readonly kind: Ai02Claim['kind'];
  readonly sourceId: string;
  readonly reason: ClaimCatalogOmissionReason;
  /** Only for dependency failures; exact source or target endpoint, never inferred. */
  readonly endpoint?: 'SOURCE' | 'TARGET' | 'ASSOCIATED_FINDING';
}
export type ClaimCatalogCompleteness = 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT';
