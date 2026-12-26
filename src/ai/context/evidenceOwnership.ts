import type { AiContext, AiEvidence } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import type { AiExplanationEvidenceOwner, EvidenceResolutionFailure } from '../product/aiExplanationTypes';

export type EvidenceOwnershipFailure = Extract<EvidenceResolutionFailure, 'OWNER_MISSING' | 'OWNER_AMBIGUOUS' | 'TASK_SCOPE_MISMATCH'>;

type AiEvidenceTaskScope = 'CAREER' | 'WEALTH' | 'MULTI_DOMAIN' | 'EXPLICIT_OWNER';

const AI_EVIDENCE_TASK_SCOPE: Record<AiTask, AiEvidenceTaskScope> = {
  CAREER_ANALYSIS: 'CAREER',
  WEALTH_ANALYSIS: 'WEALTH',
  CHART_SYNTHESIS: 'MULTI_DOMAIN',
  // These explanations may cite natal Career/Wealth findings as well as their
  // own Dasha/Life Theme evidence; narrowing them would break existing synthesis.
  DASHA_ANALYSIS: 'MULTI_DOMAIN',
  LIFE_THEME_ANALYSIS: 'MULTI_DOMAIN',
  LIFE_ANALYSIS_EXPLANATION: 'MULTI_DOMAIN',
  SELECTED_PERIOD_ANALYSIS: 'MULTI_DOMAIN',
  GENERAL_QUERY: 'EXPLICIT_OWNER'
};

export function buildDomainEvidenceOwners(
  domainInterpretations: AiContext['domainInterpretations'],
  selectedPeriod: AiContext['selectedPeriod'],
  evidence: readonly AiEvidence[]
): ReadonlyMap<string, ReadonlySet<string>> {
  const owners = new Map<string, Set<string>>();
  const addOwner = (id: string | undefined, domain: string) => {
    const normalized = id?.trim();
    if (!normalized) return;
    const domains = owners.get(normalized) ?? new Set<string>();
    domains.add(domain);
    owners.set(normalized, domains);
  };

  for (const interpretation of domainInterpretations ?? []) {
    for (const id of interpretation.evidenceOccurrenceIds ?? []) {
      addOwner(id, interpretation.domain);
    }
    for (const id of interpretation.evidenceIdentityKeys ?? []) {
      addOwner(id, interpretation.domain);
    }
    for (const evidence of interpretation.evidence ?? []) {
      addOwner(evidence.id, interpretation.domain);
      addOwner(evidence.identityKey, interpretation.domain);
    }
  }

  // Independent horoscope evidence is not present in Career/Wealth domain projections.
  // Only exact owned namespaces are granted these first-class owners.
  // Index by occurrence ID only; after an identity-key match, the resolver
  // consults the resolved item's occurrence ID for its authoritative owner.
  for (const item of evidence) {
    if (item.id.startsWith('LIFE_THEME:')) addOwner(item.id, 'LIFE_THEME');
    else if (item.id.startsWith('DASHA:') && item.source === 'DASHA') addOwner(item.id, 'DASHA');
  }

  for (const reference of selectedPeriod?.evidence ?? []) {
    addOwner(reference.evidenceId, reference.stage);
    addOwner(reference.identityKey, reference.stage);
  }

  for (const item of selectedPeriod?.availableEvidence ?? []) {
    const references = (selectedPeriod?.evidence ?? []).filter((reference) =>
      reference.evidenceId === item.id ||
      (item.identityKey !== undefined && reference.identityKey === item.identityKey)
    );
    for (const reference of references) {
      addOwner(item.id, reference.stage);
      addOwner(item.identityKey, reference.stage);
    }
  }

  return owners;
}

/**
 * Ownership resolution is shared by acceptance and diagnostics. A single
 * non-domain owner exists but is out of scope; it is not missing.
 */
export function classifyEvidenceOwnership(
  owners: ReadonlySet<string>,
  task: AiTask
): { readonly allowedOwners: readonly AiExplanationEvidenceOwner[]; readonly failureReason?: never } | { readonly allowedOwners?: never; readonly failureReason: EvidenceOwnershipFailure } {
  if (owners.size === 0) return { failureReason: 'OWNER_MISSING' };
  if (owners.size > 1) return { failureReason: 'OWNER_AMBIGUOUS' };
  const owner = owners.values().next().value;
  if (owner !== 'CAREER' && owner !== 'WEALTH' &&
      owner !== 'LIFE_THEME' && owner !== 'DASHA') {
    return { failureReason: 'TASK_SCOPE_MISMATCH' };
  }
  const scope = AI_EVIDENCE_TASK_SCOPE[task];
  if (scope !== 'MULTI_DOMAIN' && scope !== 'EXPLICIT_OWNER' && scope !== owner) {
    return { failureReason: 'TASK_SCOPE_MISMATCH' };
  }
  // GENERAL_QUERY deliberately permits any one explicitly owned source,
  // including LIFE_THEME and DASHA, but rejects unowned or ambiguous evidence.
  return { allowedOwners: [owner] };
}

