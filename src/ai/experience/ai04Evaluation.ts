import type { AiExplanationResult, EvidenceResolutionFailure } from '../product/aiExplanationTypes';
import type { Ai02ClaimRejectionReason } from '../validation/ai02ClaimTypes';
import { AI_UNGROUNDED_TEXT_WARNING } from '../product/aiExplanationTypes';

export type Ai04QualityCode = 'EXPLANATION_ERROR' | 'PARTIAL_EXPLANATION' | 'CLAIMS_NOT_VALIDATED' | 'CLAIMS_PARTIALLY_VALIDATED' | 'CLAIMS_REJECTED' | 'UNGROUNDED' | 'UNRESOLVED_EVIDENCE' | 'NO_RESOLVED_EVIDENCE' | 'WARNINGS_PRESENT' | Ai02ClaimRejectionReason | EvidenceResolutionFailure;
export interface Ai04QualityReport {
  readonly displayOutcome: 'SUCCESS' | 'PARTIAL' | 'ERROR';
  readonly grounded: boolean;
  readonly claimValidationOutcome: 'PASS' | 'PARTIAL' | 'REJECT' | 'NOT_VALIDATED';
  readonly acceptedClaimCount: number;
  readonly rejectedClaimCount: number;
  readonly supportingEvidenceCount: number;
  readonly challengingEvidenceCount: number;
  readonly unresolvedEvidenceCount: number;
  readonly codes: readonly Ai04QualityCode[];
}
export function evaluateAi04Result(result: AiExplanationResult): Ai04QualityReport {
  const displayOutcome = result.kind === 'ERROR' ? 'ERROR' : result.status;
  const supportingEvidenceCount = result.kind === 'SUCCESS' ? result.supportingEvidence.length : 0;
  const challengingEvidenceCount = result.kind === 'SUCCESS' ? result.challengingEvidence.length : 0;
  const claimValidationOutcome = result.claimValidation?.outcome ?? 'NOT_VALIDATED';
  const acceptedClaimCount = result.claimValidation?.acceptedCount ?? 0;
  const rejectedClaimCount = result.claimValidation?.rejectedCount ?? 0;
  const grounded = result.kind === 'SUCCESS' && !result.warnings.includes(AI_UNGROUNDED_TEXT_WARNING) &&
    claimValidationOutcome !== 'REJECT' &&
    (result.evidenceResolutionOutcome === 'SUCCESS' || result.evidenceResolutionOutcome === 'PARTIAL') &&
    (supportingEvidenceCount + challengingEvidenceCount > 0 || ((claimValidationOutcome === 'PASS' || claimValidationOutcome === 'PARTIAL') && acceptedClaimCount > 0));
  const codes = new Set<Ai04QualityCode>();
  if (displayOutcome === 'ERROR') codes.add('EXPLANATION_ERROR');
  if (displayOutcome === 'PARTIAL') codes.add('PARTIAL_EXPLANATION');
  if (claimValidationOutcome === 'NOT_VALIDATED') codes.add('CLAIMS_NOT_VALIDATED');
  if (claimValidationOutcome === 'PARTIAL') codes.add('CLAIMS_PARTIALLY_VALIDATED');
  if (claimValidationOutcome === 'REJECT') codes.add('CLAIMS_REJECTED');
  if (!grounded) codes.add('UNGROUNDED');
  if (result.unresolvedEvidenceCount > 0) codes.add('UNRESOLVED_EVIDENCE');
  if (!supportingEvidenceCount && !challengingEvidenceCount) codes.add('NO_RESOLVED_EVIDENCE');
  if (result.warnings.length) codes.add('WARNINGS_PRESENT');
  for (const diagnostic of result.claimValidation?.diagnostics ?? []) codes.add(diagnostic.reason);
  for (const diagnostic of result.evidenceDiagnostics ?? []) codes.add(diagnostic.failureReason);
  return Object.freeze({ displayOutcome, grounded, claimValidationOutcome, acceptedClaimCount, rejectedClaimCount, supportingEvidenceCount, challengingEvidenceCount, unresolvedEvidenceCount: result.unresolvedEvidenceCount, codes: Object.freeze([...codes].sort()) });
}
