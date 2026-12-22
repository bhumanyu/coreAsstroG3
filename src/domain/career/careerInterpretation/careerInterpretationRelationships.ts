import type { CareerInterpretationContext } from './careerInterpretationContext';
import type { InterpretationRelationship, InterpretationReference, RelationshipKind, LimitationCode, CareerInterpretationDiagnosticCode } from './careerInterpretationTypes';

export interface CareerInterpretationRelationshipResult {
  readonly relationships: readonly InterpretationRelationship[];
  readonly diagnostics: readonly CareerInterpretationDiagnosticCode[];
}

/** Presentation-only relationships. Never recompute a producer verdict or infer an event. */
export function resolveCareerInterpretationRelationships(context: CareerInterpretationContext): CareerInterpretationRelationshipResult {
  const relationships: InterpretationRelationship[] = [];
  const diagnostics = new Set<CareerInterpretationDiagnosticCode>();
  const c11 = context.canonicalConclusion;
  const c8 = context.expression;
  const c9 = context.activation;
  const c10 = context.d10;
  const ref = (source: InterpretationReference['source'], field: string): InterpretationReference => Object.freeze({ source, field });
  const emit = (
    id: string, kind: RelationshipKind, source: InterpretationReference['source'],
    target: InterpretationReference['source'], references: readonly InterpretationReference[],
    limitations: readonly LimitationCode[] = [], keys: readonly string[] = []
  ) => {
    const identities = [...new Set(keys)].sort();
    const occurrences = [...new Set(context.evidenceReferences
      .filter(row => identities.includes(row.identityKey))
      .flatMap(row => row.sourceIds))].sort();
    relationships.push(Object.freeze({
      id, kind, sourceAssessment: source, targetAssessment: target,
      canonicalSourceReferences: Object.freeze([...references]),
      evidenceIdentityKeys: Object.freeze(identities),
      occurrenceIds: Object.freeze(occurrences),
      limitations: Object.freeze([...limitations])
    }));
    if (kind === 'UNAVAILABLE' || kind === 'INCOMPLETE' || kind === 'DOES_NOT_ESTABLISH') {
      diagnostics.add('P4_RELATIONSHIP_NOT_ESTABLISHED');
    }
  };
  if (!c11) {
    diagnostics.add('P4_C11_UNAVAILABLE');
    return Object.freeze({ relationships: Object.freeze([]), diagnostics: Object.freeze([...diagnostics]) });
  }

  // C11 is the sole authority for the natal/final relationship.
  const natalRefs = [ref('C11', 'natalDirection'), ref('C11', 'natalStrength'), ref('C11', 'finalStatus'), ref('C11', 'finalDirection')];
  const natalAvailable = c11.natalDirection !== 'UNAVAILABLE' && c11.natalStrength !== 'UNDETERMINED';
  emit('NATAL_FINAL', !natalAvailable ? 'INCOMPLETE'
    : c11.natalDirection === 'SUPPORT' && c11.finalDirection === 'SUPPORT'
      && (c11.finalStatus === 'SUPPORTED' || c11.finalStatus === 'CONDITIONALLY_SUPPORTED')
      ? 'SUPPORTS' : 'DOES_NOT_ESTABLISH', 'C11', 'C11', natalRefs,
    natalAvailable ? [] : ['NATAL_ASSESSMENT_PARTIAL']);

  // C10 owns its qualification relationship; WEAKENS remains a canonical effect, not a new natal verdict.
  const d10Refs = c10 ? [ref('C10', 'availability'), ref('C10', 'relationship'), ref('C10', 'd10Effect'),
    ref('C10', 'natalPromisePreserved'), ref('C11', 'natalDirection')] : [];
  if (!c10 || c10.d10Effect === 'UNAVAILABLE' || (c10.availability === 'UNAVAILABLE' && c10.d10Effect !== 'INSUFFICIENT_DATA')) {
    emit('D10_NATAL', 'UNAVAILABLE', 'C10', 'C11', d10Refs, ['D10_UNAVAILABLE']);
  } else if (c10.d10Effect === 'INSUFFICIENT_DATA' || context.availability.d10 !== 'AVAILABLE' || !natalAvailable) {
    emit('D10_NATAL', 'INCOMPLETE', 'C10', 'C11', d10Refs, ['D10_ASSESSMENT_PARTIAL']);
  } else if (!c10.natalPromisePreserved || c10.natalDirection !== c11.natalDirection || c10.natalStrength !== c11.natalStrength) {
    diagnostics.add('P4_NATAL_AUTHORITY_PROTECTED');
    emit('D10_NATAL', 'DOES_NOT_ESTABLISH', 'C10', 'C11', d10Refs);
  } else {
    const qualifies = c10.relationship === 'QUALIFIES' || c10.relationship === 'MODIFIES'
      || c10.relationship === 'REINFORCES' || c10.relationship === 'CONFLICTS';
    emit('D10_NATAL', qualifies ? 'QUALIFIES' : 'DOES_NOT_ESTABLISH', 'C10', 'C11', d10Refs, [],
      qualifies ? c10.evidence.map(e => e.identityKey) : []);
  }

  // C8 qualification is per expression, not a verdict inferred from a candidate.
  if (!c8 || c8.status === 'INSUFFICIENT_DATA') {
    emit('EXPRESSION_NATAL', c8 ? 'INCOMPLETE' : 'UNAVAILABLE', 'C8', 'C11',
      c8 ? [ref('C8', 'status')] : [], ['EXPRESSION_ASSESSMENT_INCOMPLETE']);
  } else {
    const qualified = c8.expressions.map((expression, index) => ({ expression, index }))
      .filter(({ expression }) => expression.qualificationStatus === 'QUALIFIED'
        && expression.sourceMechanismIds.length > 0 && expression.evidence.length > 0);
    if (!qualified.length || !natalAvailable) {
      emit('EXPRESSION_NATAL', 'INCOMPLETE', 'C8', 'C11', [ref('C8', 'status'), ref('C8', 'expressions')], ['EXPRESSION_ASSESSMENT_INCOMPLETE']);
    } else {
      for (const { expression, index } of qualified) {
        const prefix = 'expressions.' + index;
        emit('EXPRESSION_NATAL:' + expression.expressionId, 'REFINES', 'C8', 'C11',
          [ref('C8', prefix + '.qualificationStatus'), ref('C8', prefix + '.qualification'),
            ref('C8', prefix + '.sourceMechanismIds'), ref('C8', prefix + '.evidence'), ref('C11', 'natalDirection')],
          context.availability.expression === 'PARTIAL' ? ['EXPRESSION_ASSESSMENT_INCOMPLETE'] : []);
      }
    }
  }

  // C9 activation of a particular expression requires an explicit producer evidence link.
  const activationRefs = c9 ? [ref('C9', 'overallEffect'), ref('C9', 'semanticStatus'), ref('C9', 'resolutionStatus')] : [];
  if (!c9 || context.availability.activation === 'UNAVAILABLE' || !c8) {
    emit('DASHA_EXPRESSION', 'UNAVAILABLE', 'C9', 'C8', activationRefs, ['DASHA_ACTIVATION_INCOMPLETE']);
  } else if (context.availability.activation !== 'AVAILABLE' || c8.status === 'INSUFFICIENT_DATA') {
    emit('DASHA_EXPRESSION', 'INCOMPLETE', 'C9', 'C8', activationRefs, ['DASHA_ACTIVATION_INCOMPLETE']);
  } else {
    let linked = false;
    if (c9.overallEffect === 'ACTIVATES' && c9.semanticStatus === 'SUPPORTIVE' && c9.resolutionStatus === 'RESOLVED') {
      c8.expressions.forEach((expression, index) => {
        if (expression.qualificationStatus !== 'QUALIFIED') return;
        const ids = new Set(expression.evidence.map(e => e.evidenceId));
        const evidence = c9.evidence.filter(e => e.level === c9.dominantLevel && e.effect === 'ACTIVATES'
          && e.sourceIdsByCategory?.expression.some(id => ids.has(id)));
        if (!evidence.length) return;
        linked = true;
        emit('DASHA_EXPRESSION:' + expression.expressionId, 'ACTIVATES', 'C9', 'C8',
          [...activationRefs, ref('C9', 'evidence'), ref('C8', 'expressions.' + index + '.evidence')],
          [], evidence.map(e => e.identityKey));
      });
    }
    if (!linked) emit('DASHA_EXPRESSION', 'DOES_NOT_ESTABLISH', 'C9', 'C8', activationRefs);
  }

  // Transit only qualifies current context. A mismatching explicit pressure is not silently reconciled.
  if (context.transit == null || context.transit === 'UNKNOWN') {
    emit('TRANSIT_CONTEXT', 'UNAVAILABLE', 'TRANSIT', 'C11', [], ['TRANSIT_UNAVAILABLE']);
  } else if (context.transit !== c11.currentPressure) {
    diagnostics.add('P4_CANONICAL_SOURCE_INVALID');
    emit('TRANSIT_CONTEXT', 'DOES_NOT_ESTABLISH', 'TRANSIT', 'C11', [ref('TRANSIT', 'currentPressure'), ref('C11', 'currentPressure')]);
  } else {
    emit('TRANSIT_CONTEXT', 'QUALIFIES', 'TRANSIT', 'C11',
      [ref('TRANSIT', 'currentPressure'), ref('C11', 'currentPressure'), ref('C11', 'timingStatus')]);
  }
  return Object.freeze({ relationships: Object.freeze(relationships), diagnostics: Object.freeze([...diagnostics]) });
}
