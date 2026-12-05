export type DashaRelationshipClass =
  | 'FAVOURABLE'
  | 'NEUTRAL'
  | 'ADVERSE'
  | 'UNASSESSED'
  | 'INSUFFICIENT_DATA'
  | 'UNAVAILABLE';

export type DashaRelationshipCompleteness =
  | 'COMPLETE'
  | 'PARTIAL'
  | 'UNAVAILABLE';

export type DashaCompoundFriendship =
  | 'FRIEND'
  | 'NEUTRAL'
  | 'ENEMY'
  | 'MIXED'
  | 'UNAVAILABLE'
  | 'NOT_ASSESSED';

export type DashaRelationshipDiagnosticCode =
  | 'DASHA_RELATIONSHIP_POSITION_EVIDENCE_INCOMPLETE'
  | 'DASHA_RELATIONSHIP_POSITION_UNAVAILABLE'
  | 'DASHA_RELATIONSHIP_POSITION_INVALID'
  | 'DASHA_RELATIONSHIP_POSITION_UNCLASSIFIED'
  | 'DASHA_RELATIONSHIP_COMPOUND_FRIENDSHIP_CONFLICT'
  | 'DASHA_RELATIONSHIP_COMPOUND_FRIENDSHIP_MIXED'
  | 'DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE';

export interface DashaLordRelationshipAssessment {
  readonly mdPlanet: string;
  readonly adPlanet: string;
  readonly adLordFromMdLordHouse?: number;
  readonly mdLordFromAdLordHouse?: number;
  readonly positionalClass: DashaRelationshipClass;
  readonly compoundFriendship?: DashaCompoundFriendship;
  readonly reciprocalAdverse: boolean | null;
  readonly completeness: DashaRelationshipCompleteness;
  readonly appliedRuleIds: readonly string[];
  readonly sourceEvidenceIds: readonly string[];
  readonly diagnosticCodes: readonly DashaRelationshipDiagnosticCode[];
}

export interface AssessDashaLordRelationshipInput {
  readonly mdPlanet: string;
  readonly adPlanet: string;
  readonly mdLordHouse?: number;
  readonly adLordHouse?: number;
  readonly positionCompleteness: DashaRelationshipCompleteness;
  readonly compoundFriendship?: DashaCompoundFriendship;
  readonly sourceEvidenceIds: readonly string[];
}

export const DASHA_RELATIONSHIP_POSITION_RULE_ID =
  'CW-01-REL-POSITIONAL-CLASSIFICATION-V1';
export const DASHA_RELATIONSHIP_RECIPROCAL_ADVERSE_RULE_ID =
  'CW-01-REL-RECIPROCAL-ADVERSE-V1';

const ADVERSE_RELATIVE_HOUSES: ReadonlySet<number> = new Set([6, 8, 12]);
const FAVOURABLE_RELATIVE_HOUSES: ReadonlySet<number> = new Set([2, 3, 4, 5, 9, 10]);

function isValidHouse(house: number | undefined): house is number {
  return typeof house === 'number' &&
    Number.isInteger(house) &&
    house >= 1 &&
    house <= 12;
}

function relativeHouse(fromHouse: number, toHouse: number): number {
  return ((toHouse - fromHouse + 12) % 12) + 1;
}

function hasCompoundFriendshipConflict(
  positionalClass: DashaRelationshipClass,
  compoundFriendship: DashaCompoundFriendship | undefined
): boolean {
  if (!compoundFriendship || compoundFriendship === 'UNAVAILABLE' || compoundFriendship === 'NOT_ASSESSED') {
    return false;
  }
  if (compoundFriendship === 'MIXED') {
    return false;
  }
  if (positionalClass === 'FAVOURABLE') {
    return compoundFriendship === 'ENEMY';
  }
  if (positionalClass === 'ADVERSE') {
    return compoundFriendship === 'FRIEND';
  }
  return positionalClass === 'NEUTRAL' && compoundFriendship !== 'NEUTRAL';
}

function freezeAssessment(
  input: AssessDashaLordRelationshipInput,
  values: Pick<
    DashaLordRelationshipAssessment,
    | 'adLordFromMdLordHouse'
    | 'mdLordFromAdLordHouse'
    | 'positionalClass'
    | 'reciprocalAdverse'
    | 'completeness'
  >,
  appliedRuleIds: readonly string[],
  diagnosticCodes: readonly DashaRelationshipDiagnosticCode[]
): DashaLordRelationshipAssessment {
  return Object.freeze({
    mdPlanet: input.mdPlanet,
    adPlanet: input.adPlanet,
    ...values,
    ...(input.compoundFriendship ? { compoundFriendship: input.compoundFriendship } : {}),
    appliedRuleIds: Object.freeze([...appliedRuleIds]),
    sourceEvidenceIds: Object.freeze([...input.sourceEvidenceIds]),
    diagnosticCodes: Object.freeze([...diagnosticCodes])
  });
}

/**
 * Classifies the positional relationship using already-resolved natal house
 * positions. This function does not read chart state or calculate placements.
 * The current Horoscope contract exposes no canonical chart identity, so this
 * assessment can retain supplied evidence IDs but cannot verify chart identity.
 */
export function assessDashaLordRelationship(
  input: AssessDashaLordRelationshipInput
): DashaLordRelationshipAssessment {
  const diagnostics: DashaRelationshipDiagnosticCode[] = [];
  if (input.sourceEvidenceIds.length === 0) {
    diagnostics.push('DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE');
  }

  if (input.positionCompleteness === 'UNAVAILABLE') {
    diagnostics.push('DASHA_RELATIONSHIP_POSITION_UNAVAILABLE');
    return freezeAssessment(input, {
      positionalClass: 'UNAVAILABLE',
      reciprocalAdverse: null,
      completeness: 'UNAVAILABLE'
    }, [], diagnostics);
  }

  if (input.positionCompleteness === 'PARTIAL') {
    diagnostics.push('DASHA_RELATIONSHIP_POSITION_EVIDENCE_INCOMPLETE');
    return freezeAssessment(input, {
      positionalClass: 'INSUFFICIENT_DATA',
      reciprocalAdverse: null,
      completeness: 'PARTIAL'
    }, [], diagnostics);
  }

  if (!isValidHouse(input.mdLordHouse) || !isValidHouse(input.adLordHouse)) {
    diagnostics.push('DASHA_RELATIONSHIP_POSITION_INVALID');
    return freezeAssessment(input, {
      positionalClass: 'INSUFFICIENT_DATA',
      reciprocalAdverse: null,
      completeness: 'PARTIAL'
    }, [], diagnostics);
  }

  const adLordFromMdLordHouse = relativeHouse(input.mdLordHouse, input.adLordHouse);
  const mdLordFromAdLordHouse = relativeHouse(input.adLordHouse, input.mdLordHouse);
  const reciprocalAdverse = ADVERSE_RELATIVE_HOUSES.has(mdLordFromAdLordHouse);
  const directionalAdverse = ADVERSE_RELATIVE_HOUSES.has(adLordFromMdLordHouse);

  let positionalClass: DashaRelationshipClass;
  if (directionalAdverse || reciprocalAdverse) {
    positionalClass = 'ADVERSE';
  } else if (FAVOURABLE_RELATIVE_HOUSES.has(adLordFromMdLordHouse)) {
    positionalClass = 'FAVOURABLE';
  } else if (adLordFromMdLordHouse === 11) {
    positionalClass = 'NEUTRAL';
  } else {
    positionalClass = 'UNASSESSED';
    diagnostics.push('DASHA_RELATIONSHIP_POSITION_UNCLASSIFIED');
  }

  if (input.compoundFriendship === 'MIXED') {
    diagnostics.push('DASHA_RELATIONSHIP_COMPOUND_FRIENDSHIP_MIXED');
  } else if (hasCompoundFriendshipConflict(positionalClass, input.compoundFriendship)) {
    diagnostics.push('DASHA_RELATIONSHIP_COMPOUND_FRIENDSHIP_CONFLICT');
  }

  const appliedRuleIds = [
    DASHA_RELATIONSHIP_POSITION_RULE_ID,
    ...(reciprocalAdverse ? [DASHA_RELATIONSHIP_RECIPROCAL_ADVERSE_RULE_ID] : [])
  ];

  return freezeAssessment(input, {
    adLordFromMdLordHouse,
    mdLordFromAdLordHouse,
    positionalClass,
    reciprocalAdverse,
    completeness: 'COMPLETE'
  }, appliedRuleIds, diagnostics);
}
