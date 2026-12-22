import type { CareerInterpretationContext } from './careerInterpretationContext';
import { validateCareerInterpretationClaims } from './careerInterpretationClaims';
import { enforceCareerInterpretationLimitations, applyCareerInterpretationLimitations } from './careerInterpretationLimitations';
import type {
  CareerIntegratedNarrative, CareerInterpretationNarrativeSection, CareerInterpretationDiagnosticCode,
  InterpretationAvailability, InterpretationClaim, InterpretationLimitation, InterpretationRelationship,
  LimitationCode, RelationshipKind
} from './careerInterpretationTypes';

export const CAREER_INTERPRETATION_TEMPLATES = Object.freeze({
  OVERALL_SUPPORTED: 'The canonical Career conclusion is supportive.',
  OVERALL_CONDITIONALLY_SUPPORTED: 'The canonical Career conclusion is conditionally supportive.',
  OVERALL_MIXED: 'The canonical Career conclusion is mixed. Supporting and challenging factors must be considered together.',
  OVERALL_CHALLENGED: 'The canonical Career conclusion is challenging.',
  OVERALL_INSUFFICIENT_DATA: 'There is insufficient information to establish an overall Career conclusion.',
  OVERALL_UNAVAILABLE: 'The canonical Career conclusion is unavailable.',
  FOUNDATION_STRONG_MIXED: 'The natal Career foundation is strong, while its direction is mixed.',
  D10_QUALIFIES_EXECUTION: 'The D10 assessment qualifies execution of the natal Career promise; it does not replace that promise.',
  D10_CHALLENGES_EXECUTION: 'The D10 assessment identifies challenges to execution, without reversing the natal Career promise.',
  EXPRESSION_PARTIAL: 'The Career expression assessment remains incomplete.',
  DASHA_AGGREGATE_INCOMPLETE: 'The aggregate Career activation assessment remains incomplete.'
});
const LIMITATION_TEXT: Readonly<Record<LimitationCode, string>> = Object.freeze({
  NATAL_ASSESSMENT_PARTIAL: 'The natal Career assessment is incomplete.',
  EXPRESSION_ASSESSMENT_INCOMPLETE: CAREER_INTERPRETATION_TEMPLATES.EXPRESSION_PARTIAL,
  DASHA_ACTIVATION_INCOMPLETE: CAREER_INTERPRETATION_TEMPLATES.DASHA_AGGREGATE_INCOMPLETE,
  D10_UNAVAILABLE: 'The D10 assessment is unavailable.',
  D10_ASSESSMENT_PARTIAL: 'The D10 qualification assessment is incomplete.',
  TRANSIT_UNAVAILABLE: 'Current transit context is unavailable.',
  C11_EVIDENCE_INCOMPLETE: 'The canonical conclusion has incomplete evidence-reference coverage.',
  EVIDENCE_CLASSIFICATION_CONFLICT: 'Some evidence classifications disagree; the affected claims cannot be established.',
  SOURCE_PROVENANCE_INCOMPLETE: 'Some evidence lacks complete source provenance.'
});
const DIRECTIONS: Readonly<Record<string, string>> = Object.freeze({
  SUPPORT: 'supportive', CHALLENGE: 'challenging', CONDITIONAL: 'conditional',
  MIXED: 'mixed', NEUTRAL: 'neutral', UNAVAILABLE: 'unavailable'
});
const STRENGTHS: Readonly<Record<string, string>> = Object.freeze({
  VERY_STRONG: 'very strong', STRONG: 'strong', MODERATE: 'moderate', MIXED: 'mixed',
  WEAK: 'weak', VERY_WEAK: 'very weak', UNDETERMINED: 'undetermined'
});
const CONFIDENCE: Readonly<Record<string, string>> = Object.freeze({ HIGH: 'high', MEDIUM: 'medium', LOW: 'low' });
const TIMING: Readonly<Record<string, string>> = Object.freeze({
  ACTIVE: 'active', PARTIALLY_ACTIVE: 'partially active', CHALLENGED: 'challenged',
  NOT_ACTIVE: 'not active', UNKNOWN: 'undetermined'
});
const PRESSURE: Readonly<Record<string, string>> = Object.freeze({
  NONE: 'no', LOW: 'low', MODERATE: 'moderate', HIGH: 'high', STRONG: 'strong', UNKNOWN: 'undetermined'
});
const OVERALL: Readonly<Record<string, string>> = Object.freeze({
  SUPPORTED: CAREER_INTERPRETATION_TEMPLATES.OVERALL_SUPPORTED,
  CONDITIONALLY_SUPPORTED: CAREER_INTERPRETATION_TEMPLATES.OVERALL_CONDITIONALLY_SUPPORTED,
  MIXED: CAREER_INTERPRETATION_TEMPLATES.OVERALL_MIXED,
  CHALLENGED: CAREER_INTERPRETATION_TEMPLATES.OVERALL_CHALLENGED,
  INSUFFICIENT_DATA: CAREER_INTERPRETATION_TEMPLATES.OVERALL_INSUFFICIENT_DATA
});
function lookup(table: Readonly<Record<string, string>>, value: unknown): string | undefined {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(table, value) ? table[value] : undefined;
}
const SECTION_ORDER = ['OVERALL', 'FOUNDATION', 'EXPRESSION', 'D10', 'PERIOD', 'TRANSIT', 'EXPLANATION', 'LIMITATIONS'] as const;
type SectionId = typeof SECTION_ORDER[number];
const TITLES: Readonly<Record<SectionId, string>> = {
  OVERALL: 'Overall Career conclusion', FOUNDATION: 'Career foundation', EXPRESSION: 'Career expression',
  D10: 'D10 qualification', PERIOD: 'Current Career period', TRANSIT: 'Transit and timing',
  EXPLANATION: 'Why this conclusion', LIMITATIONS: 'Limitations'
};
interface Line { readonly section: SectionId; readonly text: string; readonly claim: InterpretationClaim }
export interface CareerInterpretationNarrativeResult {
  readonly narrative: CareerIntegratedNarrative;
  readonly diagnostics: readonly CareerInterpretationDiagnosticCode[];
}
export interface CareerInterpretationNarrativeInput {
  readonly context: CareerInterpretationContext;
  readonly claims: readonly InterpretationClaim[];
  readonly relationships: readonly InterpretationRelationship[];
  readonly limitations: readonly InterpretationLimitation[];
}
function relationshipLine(claim: InterpretationClaim, relation: InterpretationRelationship): Line | undefined {
  const kind = relation.kind;
  const allowed: Partial<Record<RelationshipKind, InterpretationClaim['kind']>> = {
    SUPPORTS: 'SUPPORT', CHALLENGES: 'CHALLENGE', QUALIFIES: 'QUALIFICATION',
    REFINES: 'EXPRESSION', ACTIVATES: 'ACTIVATION'
  };
  if (claim.statementCode !== 'RELATIONSHIP_' + kind || claim.kind !== allowed[kind]
    || claim.parameters.relationshipKind !== kind || claim.parameters.source !== relation.sourceAssessment
    || claim.parameters.target !== relation.targetAssessment) return undefined;
  const partial = claim.status === 'PARTIAL';
  if (claim.status !== 'ESTABLISHED' && !partial) return undefined;
  const line = (section: SectionId, text: string): Line => ({ section, text, claim });
  if (relation.sourceAssessment === 'C10' && relation.targetAssessment === 'C11'
    && (kind === 'QUALIFIES' || kind === 'CHALLENGES')) {
    return line('D10', partial ? 'The D10 execution relationship is not fully established.'
      : kind === 'CHALLENGES' ? CAREER_INTERPRETATION_TEMPLATES.D10_CHALLENGES_EXECUTION
        : CAREER_INTERPRETATION_TEMPLATES.D10_QUALIFIES_EXECUTION);
  }
  if (relation.sourceAssessment === 'C8' && relation.targetAssessment === 'C11' && kind === 'REFINES') {
    return line('EXPRESSION', partial ? 'The expression relationship is not fully established.'
      : 'An assessed Career expression refines the natal foundation.');
  }
  if (relation.sourceAssessment === 'C9' && relation.targetAssessment === 'C8'
    && (kind === 'ACTIVATES' || kind === 'CHALLENGES')) {
    return line('PERIOD', partial ? 'The period-to-expression relationship is not fully established.'
      : kind === 'ACTIVATES' ? 'The assessed period activates a Career expression.'
        : 'The assessed period challenges a Career expression.');
  }
  if (relation.sourceAssessment === 'TRANSIT' && relation.targetAssessment === 'C11' && kind === 'QUALIFIES') {
    return line('TRANSIT', partial ? 'The transit qualification is not fully established.'
      : 'Transit qualifies the current Career context, not the natal promise.');
  }
  if (relation.sourceAssessment === 'C11' && relation.targetAssessment === 'C11'
    && (kind === 'SUPPORTS' || kind === 'CHALLENGES')) {
    return line('EXPLANATION', partial ? 'The natal-to-conclusion relationship is not fully established.'
      : kind === 'SUPPORTS' ? 'The established natal assessment supports the canonical conclusion.'
        : 'The established natal assessment challenges the canonical conclusion.');
  }
  return undefined;
}
function renderClaim(claim: InterpretationClaim, input: CareerInterpretationNarrativeInput): Line | undefined {
  const p = claim.parameters;
  const c11 = input.context.canonicalConclusion;
  const line = (section: SectionId, text: string): Line => ({ section, text, claim });
  if (!c11) return undefined;
  switch (claim.statementCode) {
    case 'OVERALL_CANONICAL': {
      if (claim.kind !== 'OVERALL_CONCLUSION' || p.finalStatus !== c11.finalStatus
        || p.finalDirection !== c11.finalDirection || p.finalStrength !== c11.finalStrength
        || p.confidence !== c11.confidence) return undefined;
      const text = lookup(OVERALL, p.finalStatus);
      const direction = lookup(DIRECTIONS, p.finalDirection);
      const strength = lookup(STRENGTHS, p.finalStrength);
      const confidence = lookup(CONFIDENCE, p.confidence);
      if (!text || !direction || !strength || !confidence) return undefined;
      if (claim.status === 'INSUFFICIENT' && p.finalStatus === 'INSUFFICIENT_DATA') return line('OVERALL', text);
      if (claim.status !== 'ESTABLISHED' || p.finalStatus === 'INSUFFICIENT_DATA') return undefined;
      return line('OVERALL', text + ' Direction: ' + direction + '; strength: ' + strength + '; confidence: ' + confidence + '.');
    }
    case 'FOUNDATION_CANONICAL': {
      if (claim.kind !== 'FOUNDATION' || p.natalDirection !== c11.natalDirection || p.natalStrength !== c11.natalStrength) return undefined;
      if (claim.status === 'UNAVAILABLE') return line('FOUNDATION', 'The natal Career foundation is unavailable.');
      if (claim.status === 'INSUFFICIENT') return line('FOUNDATION', 'The natal Career foundation has insufficient information.');
      if (claim.status === 'PARTIAL') return line('FOUNDATION', 'The natal Career foundation assessment is incomplete.');
      const direction = lookup(DIRECTIONS, p.natalDirection);
      const strength = lookup(STRENGTHS, p.natalStrength);
      if (!direction || !strength || direction === 'unavailable' || strength === 'undetermined') return undefined;
      return line('FOUNDATION', p.natalStrength === 'STRONG' && p.natalDirection === 'MIXED'
        ? CAREER_INTERPRETATION_TEMPLATES.FOUNDATION_STRONG_MIXED
        : 'The natal Career foundation has ' + strength + ' strength and a ' + direction + ' direction.');
    }
    case 'TIMING_CANONICAL': {
      if (claim.kind !== 'TIMING' || claim.status !== 'ESTABLISHED'
        || p.timingStatus !== c11.timingStatus || p.currentPressure !== c11.currentPressure
        || p.currentPressure !== input.context.transit || p.currentPressure === 'UNKNOWN'
        || !claim.relationshipIds.some(id => input.relationships.some(r => r.id === id
          && r.sourceAssessment === 'TRANSIT' && r.kind === 'QUALIFIES'))) return undefined;
      const timing = lookup(TIMING, p.timingStatus);
      const pressure = lookup(PRESSURE, p.currentPressure);
      if (!timing || !pressure) return undefined;
      // C9 incompleteness cannot be narrated as absence of activation.
      const timingText = input.context.availability.activation === 'AVAILABLE'
        ? 'The canonical timing assessment is ' + timing + '. ' : '';
      return line('TRANSIT', timingText + 'The current transit assessment indicates ' + pressure + ' pressure.');
    }
    case 'RELATIONSHIP_INCOMPLETE': return undefined; // Render typed limitations once, not duplicate prose.
    default: {
      if (claim.relationshipIds.length !== 1) return undefined;
      const relation = input.relationships.find(r => r.id === claim.relationshipIds[0]);
      return relation ? relationshipLine(claim, relation) : undefined;
    }
  }
}
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
function sectionStatus(id: SectionId, input: CareerInterpretationNarrativeInput): InterpretationAvailability {
  const a = input.context.availability;
  switch (id) {
    case 'OVERALL': return !input.context.canonicalConclusion ? 'UNAVAILABLE'
      : input.context.canonicalConclusion.finalStatus === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT' : 'AVAILABLE';
    case 'FOUNDATION': return a.foundation;
    case 'EXPRESSION': return a.expression;
    case 'D10': return a.d10;
    case 'PERIOD': return a.activation;
    case 'TRANSIT': return a.transit;
    default: return a.overall;
  }
}

/** Render only revalidated, limitation-approved claims; never render producer trace prose. */
export function composeCareerIntegratedNarrative(input: CareerInterpretationNarrativeInput): CareerInterpretationNarrativeResult {
  const diagnostics = new Set<CareerInterpretationDiagnosticCode>();
  const validated = validateCareerInterpretationClaims(input.context, input.relationships, input.claims);
  validated.diagnostics.forEach(d => diagnostics.add(d));
  if (validated.rejectedClaimIds.length) diagnostics.add('P4_NARRATIVE_CLAIM_REJECTED');
  const derived = enforceCareerInterpretationLimitations(input.context, input.relationships, validated.claims);
  const allLimitations = [...derived.limitations, ...input.limitations];
  const approved = applyCareerInterpretationLimitations(derived.claims, allLimitations);
  if (derived.suppressedClaimIds.length || approved.suppressedClaimIds.length) diagnostics.add('P4_NARRATIVE_CLAIM_REJECTED');
  const lines: Line[] = [];
  const usedRelationships = new Set<string>();
  const usedClaims = new Set<string>();
  const usedText = new Set<string>();
  for (const claim of [...approved.claims].sort((a, b) => (a.kind === 'TIMING' ? -1 : 0) - (b.kind === 'TIMING' ? -1 : 0) || compare(a.id, b.id))) {
    if (claim.kind === 'LIMITATION') continue;
    if (usedClaims.has(claim.id) || claim.relationshipIds.some(id => usedRelationships.has(id))) continue;
    const rendered = renderClaim(claim, input);
    if (!rendered) {
      diagnostics.add('P4_NARRATIVE_CLAIM_REJECTED');
      diagnostics.add('P4_NARRATIVE_CONTRADICTION');
      continue;
    }
    if (usedText.has(rendered.text)) continue;
    usedClaims.add(claim.id);
    usedText.add(rendered.text);
    claim.relationshipIds.forEach(id => usedRelationships.add(id));
    lines.push(rendered);
  }
  const overall = lines.find(l => l.section === 'OVERALL');
  const headline = overall ? lookup(OVERALL, overall.claim.parameters.finalStatus)!
    : CAREER_INTERPRETATION_TEMPLATES.OVERALL_UNAVAILABLE;
  if (!input.context.canonicalConclusion) diagnostics.add('P4_C11_UNAVAILABLE');
  const limitationCodes = Object.keys(LIMITATION_TEXT).filter(code => allLimitations.some(l => l.code === code)) as LimitationCode[];
  const limitationText = Object.freeze(limitationCodes.map(code => LIMITATION_TEXT[code]));
  const sections: CareerInterpretationNarrativeSection[] = [];
  for (const id of SECTION_ORDER) {
    const selected = lines.filter(l => l.section === id);
    if (!selected.length && id !== 'OVERALL' && (id !== 'LIMITATIONS' || !limitationText.length)) continue;
    const paragraphs = id === 'LIMITATIONS' ? limitationText : selected.length
      ? Object.freeze(selected.map(l => l.text)) : Object.freeze([headline]);
    sections.push(Object.freeze({
      sectionId: id, title: TITLES[id], status: id === 'OVERALL' && !overall ? 'UNAVAILABLE' : sectionStatus(id, input),
      ...(id === 'OVERALL' ? { headline } : {}), paragraphs,
      claimIds: Object.freeze(selected.map(l => l.claim.id)),
      limitationCodes: Object.freeze(id === 'LIMITATIONS' ? limitationCodes
        : [...new Set(selected.flatMap(l => l.claim.limitationCodes))].sort())
    }));
  }
  const narrative: CareerIntegratedNarrative = Object.freeze({
    headline, summary: overall?.text ?? headline, sections: Object.freeze(sections),
    overallExplanation: lines.filter(l => l.section === 'EXPLANATION').map(l => l.text).join(' '),
    limitations: limitationText
  });
  return Object.freeze({ narrative, diagnostics: Object.freeze([...diagnostics].sort()) });
}
