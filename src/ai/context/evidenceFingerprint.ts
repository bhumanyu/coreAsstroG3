/**
 * Canonical structural fingerprint for JSON-like evidence DTOs.
 *
 * Shared by the explanation-graph builder (duplicate-occurrence conflict
 * detection in buildExplanationContext) and the selection adapter
 * (explanationSelectionAdapter) so both sides agree on duplicate identity.
 * Object keys are sorted recursively and `undefined` values are dropped,
 * making the fingerprint invariant to property insertion order — unlike
 * `JSON.stringify`, which is insertion-order sensitive and produced a
 * false-positive DUPLICATE_EVIDENCE_CONFLICT for identical evidence objects
 * whose keys were inserted in a different order.
 *
 * Inputs are plain producer DTOs (AiEvidence and nested values); circular
 * structures are not supported, matching the previous JSON.stringify-based
 * comparison contract.
 */
const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export function stableEvidenceFingerprint(value: unknown): string {
  if (Array.isArray(value)) {
    return '[' + value.map(stableEvidenceFingerprint).join(',') + ']';
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return (
      '{' +
      Object.keys(record)
        .filter((key) => record[key] !== undefined)
        .sort(compare)
        .map((key) => JSON.stringify(key) + ':' + stableEvidenceFingerprint(record[key]))
        .join(',') +
      '}'
    );
  }
  return JSON.stringify(value) ?? 'null';
}
