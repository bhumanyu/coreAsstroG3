/**
 * Presentation-only Career status descriptor.
 *
 * This deliberately keeps execution, evidence coverage and canonical result
 * separate. It does not derive domain conclusions or replace source enums.
 */
export type CareerPresentationExecution = 'NOT_PROVIDED' | 'RAN' | 'FAILED';
export type CareerPresentationCoverage =
  | 'COMPLETE'
  | 'PARTIAL'
  | 'INSUFFICIENT'
  | 'UNAVAILABLE'
  | 'NOT_ASSESSED';

export type CareerPresentationResult =
  | 'AVAILABLE'
  | 'NO_CANDIDATES'
  | 'QUALIFICATION_BLOCKED'
  | 'UNRESOLVED'
  | 'NOT_ASSESSED'
  | 'NOT_APPLICABLE'
  | 'SOURCE_UNAVAILABLE'
  | 'FAILED';

export interface CareerPresentationStatusDescriptor {
  readonly source: 'C8' | 'C9' | 'C10' | 'C11' | 'B01' | 'B02' | 'B04' | 'B05' | 'B06';
  readonly execution: CareerPresentationExecution;
  readonly coverage: CareerPresentationCoverage;
  readonly result: CareerPresentationResult;
  /** Source-owned diagnostic/result codes; never used to infer another dimension. */
  readonly sourceCodes: readonly string[];
}

/**
 * Constructs an immutable descriptor from explicit source-owned dimensions.
 * Callers must not infer coverage or result from candidate array length.
 */
export function createCareerPresentationStatus(
  input: CareerPresentationStatusDescriptor
): CareerPresentationStatusDescriptor {
  return Object.freeze({
    ...input,
    sourceCodes: Object.freeze([...input.sourceCodes])
  });
}

/** A compact navigation label. The three canonical dimensions remain intact. */
export function getCareerPresentationSummary(
  descriptor: CareerPresentationStatusDescriptor
): 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'NOT_ASSESSED' | 'NO_CANDIDATES' | 'QUALIFICATION_BLOCKED' | 'FAILED' {
  if (descriptor.execution === 'FAILED' || descriptor.result === 'FAILED') return 'FAILED';
  if (descriptor.execution === 'NOT_PROVIDED' || descriptor.result === 'SOURCE_UNAVAILABLE') return 'UNAVAILABLE';
  if (descriptor.result === 'NO_CANDIDATES') return 'NO_CANDIDATES';
  if (descriptor.result === 'QUALIFICATION_BLOCKED') return 'QUALIFICATION_BLOCKED';
  if (descriptor.result === 'NOT_ASSESSED' || descriptor.coverage === 'NOT_ASSESSED') return 'NOT_ASSESSED';
  if (descriptor.coverage === 'UNAVAILABLE' || descriptor.coverage === 'INSUFFICIENT') return 'UNAVAILABLE';
  if (descriptor.coverage === 'PARTIAL' || descriptor.result === 'UNRESOLVED') return 'PARTIAL';
  return 'AVAILABLE';
}
