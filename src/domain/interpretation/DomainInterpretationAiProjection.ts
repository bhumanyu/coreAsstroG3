import type { DomainInterpretation } from './DomainInterpretation';
import type { DomainEvidence } from './DomainEvidence';
import type {
  ConfidenceLevel,
  ConflictTier,
  EvidencePolarity,
  EvidenceRole,
  EvidenceSource,
  EvidenceStrength,
  ManifestationMode,
  TimingActivationEffect,
  TransitTriggerEffect,
  VargaRelationship
} from './DomainInterpretationTypes';
import type { EvidenceSourceType } from '../evidence/evidenceSourceTypes';

export interface DomainEvidenceAiProjection {
  /** Exact evidence occurrence identity. */
  readonly id: string;
  /** Semantic identity is preserved separately from the occurrence ID. */
  readonly identityKey?: string;
  readonly sourceRecordId?: string;
  readonly relatedEvidenceIds: readonly string[];
  readonly rootEvidenceIds: readonly string[];
  readonly source: DomainEvidence['source'];
  readonly planet?: DomainEvidence['planet'];
  readonly house?: DomainEvidence['house'];
  readonly timing?: DomainEvidence['timing'];
  readonly statement: string;
  readonly sourceType: EvidenceSourceType;
  readonly role: EvidenceRole;
  readonly polarity: EvidencePolarity;
  readonly strength: EvidenceStrength;
  readonly ruleId?: string;
  readonly dimension?: string;
}

export interface DomainInterpretationAiProjection {
  readonly domain: DomainInterpretation['domain'];

  readonly natalPromise: {
    readonly strength: DomainInterpretation['natalPromise']['strength'];
    readonly statement: string;
  };

  readonly dashaActivation: {
    readonly active: boolean;
    readonly effect?: TimingActivationEffect;
    readonly statement: string;
  };

  readonly transitTrigger: {
    readonly active: boolean;
    readonly effect?: TransitTriggerEffect;
    readonly statement: string;
  };

  readonly conclusion: {
    readonly strength: DomainInterpretation['conclusion']['strength'];
    readonly confidence: DomainInterpretation['conclusion']['confidence'];
    readonly statement: string;
    readonly conclusionData?: any;
  };

  readonly vargaConfirmations: readonly {
    readonly varga: EvidenceSource;
    readonly relationship: VargaRelationship;
    readonly availability?: 'AVAILABLE' | 'UNAVAILABLE';
    readonly unavailabilityReason?: string;
    readonly strength?: EvidenceStrength;
    readonly confidence?: ConfidenceLevel;
    readonly statement: string;
  }[];

  readonly conflicts: readonly {
    readonly tier: ConflictTier;
    readonly description: string;
    readonly resolution: string;
  }[];

  readonly manifestations: readonly {
    readonly mode: ManifestationMode;
    readonly confidence: ConfidenceLevel;
    readonly statement: string;
  }[];

  /** Legacy primary evidence IDs; use the explicit occurrence/identity collections below for trace joins. */
  readonly evidenceIds: readonly string[];
  readonly evidenceOccurrenceIds: readonly string[];
  readonly evidenceIdentityKeys: readonly string[];
  readonly canonicalCareerProvenance?: {
    readonly evidenceIds: readonly string[];
    readonly sourceIds: readonly string[];
    readonly ruleIds: readonly string[];
  };

  readonly diagnostics?: readonly DomainInterpretationAiProjectionDiagnostic[];

  readonly evidence: readonly DomainEvidenceAiProjection[];
}

export interface DomainInterpretationAiProjectionDiagnostic {
  readonly code: string;
  readonly severity: 'WARNING' | 'ERROR';
  readonly message: string;
  readonly relatedIds?: readonly string[];
}

interface CanonicalCareerProvenance {
  readonly evidenceIds: readonly string[];
  readonly sourceIds: readonly string[];
  readonly ruleIds: readonly string[];
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

function projectCanonicalCareerProvenance(value: unknown): CanonicalCareerProvenance | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const c11 = value as Record<string, unknown>;
  if (!isStringArray(c11.evidenceIds) || !isStringArray(c11.sourceIds) || !isStringArray(c11.ruleIds)) {
    return undefined;
  }
  return Object.freeze({
    evidenceIds: Object.freeze([...c11.evidenceIds]),
    sourceIds: Object.freeze([...c11.sourceIds]),
    ruleIds: Object.freeze([...c11.ruleIds])
  });
}

function hasCanonicalCareerProvenanceShape(value: unknown): boolean {
  return projectCanonicalCareerProvenance(value) !== undefined;
}

/*
 * The canonical result can be present in older/partial integrations before its
 * provenance fields are populated. Keep that state visible without projecting a
 * partial provenance object as if it were complete.
 */
function hasIncompleteCanonicalCareerProvenance(
  domain: DomainInterpretation['domain'],
  conclusionData: DomainInterpretation['conclusionData']
): boolean {
  if (domain !== 'CAREER' || !conclusionData) return false;
  const canonicalC11 = conclusionData.canonicalCareerFinalSynthesis;
  return canonicalC11 !== undefined &&
    canonicalC11 !== null &&
    !hasCanonicalCareerProvenanceShape(canonicalC11);
}

export function projectDomainInterpretationForAi(
  interpretation: DomainInterpretation
): DomainInterpretationAiProjection {
  const canonicalC11 = interpretation.domain === 'CAREER'
    ? interpretation.conclusionData?.canonicalCareerFinalSynthesis
    : undefined;
  const canonicalCareerProvenance = projectCanonicalCareerProvenance(canonicalC11);
  const incompleteCanonicalProvenance = hasIncompleteCanonicalCareerProvenance(
    interpretation.domain,
    interpretation.conclusionData
  );
  const diagnostics: DomainInterpretationAiProjectionDiagnostic[] = [
    ...(interpretation.diagnostics ?? []).map(diagnostic =>
      Object.freeze({
        code: diagnostic.code,
        severity: diagnostic.severity,
        message: diagnostic.message,
        ...(diagnostic.relatedIds ? { relatedIds: Object.freeze([...diagnostic.relatedIds]) } : {})
      })
    ),
    ...(incompleteCanonicalProvenance
      ? [Object.freeze({
          code: 'CANONICAL_PROVENANCE_INCOMPLETE',
          severity: 'WARNING' as const,
          message: 'Canonical Career C11 provenance requires string arrays for evidenceIds, sourceIds, and ruleIds.'
        })]
      : [])
  ];

  return Object.freeze({
    domain: interpretation.domain,

    natalPromise: Object.freeze({
      strength: interpretation.natalPromise.strength,
      statement: interpretation.natalPromise.statement
    }),

    dashaActivation: Object.freeze({
      active: interpretation.dashaActivation.active,
      effect: interpretation.dashaActivation.effect,
      statement: interpretation.dashaActivation.statement
    }),

    transitTrigger: Object.freeze({
      active: interpretation.transitTrigger.active,
      effect: interpretation.transitTrigger.effect,
      statement: interpretation.transitTrigger.statement
    }),

    conclusion: Object.freeze({
      strength: interpretation.conclusion.strength,
      confidence: interpretation.conclusion.confidence,
      statement: interpretation.conclusion.statement,
      ...(interpretation.conclusionData
        ? { conclusionData: Object.freeze({ ...interpretation.conclusionData }) }
        : {})
    }),

    vargaConfirmations: Object.freeze(
      interpretation.vargaConfirmations.map((v) =>
        Object.freeze({
          varga: v.varga,
          relationship: v.varga === 'D2' ? 'UNAVAILABLE' : v.relationship,
          ...(v.varga === 'D2'
            ? {
                availability: 'UNAVAILABLE' as const,
                unavailabilityReason: 'D2 calculation and interpretation have not passed independent validation; D2 remains unavailable.',
                confidence: 'UNDETERMINED' as const
              }
            : v.availability ? { availability: v.availability } : {}),
          statement: v.varga === 'D2'
            ? 'D2 calculation and interpretation have not passed independent validation; D2 remains unavailable.'
            : v.statement
        })
      )
    ),

    conflicts: Object.freeze(
      interpretation.conflicts.map((c) =>
        Object.freeze({
          tier: c.tier ?? 'SECONDARY_CONFLICT',
          description: c.description,
          resolution: c.resolution
        })
      )
    ),

    manifestations: Object.freeze(
      interpretation.manifestations.map((m) =>
        Object.freeze({
          mode: m.mode,
          confidence: m.confidence,
          statement: m.statement
        })
      )
    ),

    evidenceIds: Object.freeze(
      [...interpretation.conclusion.primaryEvidenceIds]
    ),
    evidenceOccurrenceIds: Object.freeze(interpretation.evidence.map(e => e.id)),
    evidenceIdentityKeys: Object.freeze(interpretation.evidence.flatMap(e => e.identityKey ? [e.identityKey] : [])),
    ...(canonicalCareerProvenance ? { canonicalCareerProvenance } : {}),
    ...(diagnostics.length > 0 ? { diagnostics: Object.freeze(diagnostics) } : {}),

    evidence: Object.freeze(
      interpretation.evidence.map((e) =>
        Object.freeze({
          id: e.id,
          ...(e.identityKey ? { identityKey: e.identityKey } : {}),
          ...(e.sourceRecordId ? { sourceRecordId: e.sourceRecordId } : {}),
          relatedEvidenceIds: Object.freeze([...e.relatedEvidenceIds]),
          rootEvidenceIds: Object.freeze([...(e.rootEvidenceIds ?? [])]),
          source: e.source,
          ...(e.planet ? { planet: e.planet } : {}),
          ...(e.house !== undefined ? { house: e.house } : {}),
          ...(e.timing ? { timing: Object.freeze({ ...e.timing }) } : {}),
          statement: e.statement,
          sourceType: e.sourceType,
          role: e.role,
          polarity: e.polarity,
          strength: e.strength,
          ...(e.ruleId ? { ruleId: e.ruleId } : {}),
          ...(e.dimension ? { dimension: e.dimension } : {})
        })
      )
    )
  });
}
