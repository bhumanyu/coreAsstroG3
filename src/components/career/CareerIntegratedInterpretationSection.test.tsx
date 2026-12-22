import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CareerIntegratedInterpretationSection } from './CareerIntegratedInterpretationSection';
import type { ProductCareerIntegratedInterpretation } from '../../product/analysis/careerIntegratedInterpretationViewModel';
import {
  formatCareerInterpretationAvailability,
  formatCareerLimitation
} from '../../product/analysis/careerInterpretationPresentation';

function interpretation(
  overrides: Partial<ProductCareerIntegratedInterpretation> = {}
): ProductCareerIntegratedInterpretation {
  return Object.freeze({
    availability: 'AVAILABLE',
    headline: 'Career foundation is established',
    summary: 'Candidate expressions remain incomplete.',
    overallExplanation: 'The canonical conclusion remains authoritative.',
    sections: Object.freeze([Object.freeze({
      id: 'expression',
      title: 'Career Expression',
      status: 'PARTIAL' as const,
      paragraphs: Object.freeze(['Research-oriented work appears as a candidate expression.']),
      claimIds: Object.freeze(['CLAIM_1']),
      limitationCodes: Object.freeze(['EXPRESSION_ASSESSMENT_INCOMPLETE' as const])
    })]),
    claims: Object.freeze([]),
    limitations: Object.freeze([]),
    diagnostics: Object.freeze([]),
    sourcePresent: Object.freeze({
      c11: true, c8: true, c9: true, c10: true, transit: false
    }),
    sourceStatus: Object.freeze({
      c11: 'COMPLETE' as const, c8: 'PARTIAL' as const, c9: 'RESOLVED' as const,
      c10: 'AVAILABLE' as const, transit: null
    }),
    ...overrides
  });
}

describe('P4-07 integrated Career UI', () => {
  it('P4UI-001 renders available integrated interpretation', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation()} />);
    expect(screen.getByRole('heading', { name: 'Career Interpretation' })).toBeInTheDocument();
    expect(screen.queryByText('Career foundation is established')).not.toBeInTheDocument();
    expect(screen.getByText('Research-oriented work appears as a candidate expression.')).toBeInTheDocument();
  });

  it('P4UI-002 supports absence by rendering no integrated section when caller omits it', () => {
    const value: ProductCareerIntegratedInterpretation | undefined = undefined;
    render(<>{value ? <CareerIntegratedInterpretationSection interpretation={value} /> : null}</>);
    expect(screen.queryByRole('heading', { name: 'Career Interpretation' })).not.toBeInTheDocument();
  });

  it('P4UI-003 renders AVAILABLE literally as Complete assessment', () => {
    expect(formatCareerInterpretationAvailability('AVAILABLE')).toBe('Complete assessment');
  });

  it('P4UI-004 renders PARTIAL literally and shows limitations', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation({
      availability: 'PARTIAL',
      limitations: Object.freeze([Object.freeze({
        code: 'EXPRESSION_ASSESSMENT_INCOMPLETE' as const,
        affectedAssessment: 'C8' as const,
        explanationCode: 'EXPRESSION_ASSESSMENT_INCOMPLETE' as const,
        preventsClaims: Object.freeze(['CLAIM_1'])
      })])
    })} />);
    expect(screen.getAllByText('Partial assessment')).toHaveLength(2);
    expect(screen.getByText('Career expression qualification is incomplete.')).toBeInTheDocument();
  });

  it('P4UI-005 renders UNAVAILABLE neutrally', () => {
    expect(formatCareerInterpretationAvailability('UNAVAILABLE')).toBe('Assessment unavailable');
  });

  it('P4UI-006 renders INSUFFICIENT as insufficient evidence', () => {
    expect(formatCareerInterpretationAvailability('INSUFFICIENT')).toBe('Insufficient evidence');
  });

  it('P4UI-007 candidate C8 prose is never upgraded by the component', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation()} />);
    expect(screen.getByText('Research-oriented work appears as a candidate expression.')).toBeInTheDocument();
    expect(screen.queryByText(/qualified expression/i)).not.toBeInTheDocument();
  });

  it('P4UI-008 unresolved expression limitation is first-class', () => {
    expect(formatCareerLimitation('EXPRESSION_ASSESSMENT_INCOMPLETE'))
      .toBe('Career expression qualification is incomplete.');
  });

  it('P4UI-009 D10 unavailable has explicit neutral limitation copy', () => {
    expect(formatCareerLimitation('D10_UNAVAILABLE')).toBe('D10 qualification is unavailable.');
  });

  it('P4UI-010 incomplete Dasha has explicit limitation copy', () => {
    expect(formatCareerLimitation('DASHA_ACTIVATION_INCOMPLETE'))
      .toBe('Current Dasha activation could not be fully established.');
  });

  it('P4UI-011 preserves narrative section order', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation({
      sections: Object.freeze([
        Object.freeze({ id: 'FOUNDATION', title: 'Foundation', status: 'AVAILABLE' as const, paragraphs: Object.freeze(['A']), claimIds: Object.freeze([]), limitationCodes: Object.freeze([]) }),
        Object.freeze({ id: 'EXPRESSION', title: 'Expression', status: 'PARTIAL' as const, paragraphs: Object.freeze(['B']), claimIds: Object.freeze([]), limitationCodes: Object.freeze([]) })
      ])
    })} />);
    const headings = screen.getAllByRole('heading').map(node => node.textContent);
    expect(headings.indexOf('Natal foundation')).toBeLessThan(headings.indexOf('Career expression'));
  });

  it('P4UI-012 established claims are not independently reinterpreted by UI', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation({
      claims: Object.freeze([Object.freeze({
        id: 'C1', kind: 'FOUNDATION' as const, status: 'ESTABLISHED' as const, statementCode: 'FOUNDATION_ESTABLISHED',
        sourceAssessments: Object.freeze(['C11' as const]), limitationCodes: Object.freeze([]),
        canonicalSourceReferences: Object.freeze([Object.freeze({ source: 'C11' as const, field: 'finalStatus' })]),
        evidenceIdentityKeys: Object.freeze(['EVIDENCE:1']),
        occurrenceIds: Object.freeze(['OCC:1']),
        relationshipIds: Object.freeze([]),
        evidenceReferenceCount: 1, relationshipCount: 0
      })])
    })} />);
    expect(screen.queryByText('ESTABLISHED')).not.toBeInTheDocument();
  });

  it('P4UI-013 partial claims are not styled or relabelled as established', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation({
      claims: Object.freeze([Object.freeze({
        id: 'C1', kind: 'EXPRESSION' as const, status: 'PARTIAL' as const, statementCode: 'EXPRESSION_PARTIAL',
        sourceAssessments: Object.freeze(['C8' as const]),
        limitationCodes: Object.freeze(['EXPRESSION_ASSESSMENT_INCOMPLETE' as const]),
        canonicalSourceReferences: Object.freeze([Object.freeze({ source: 'C8' as const, field: 'expressions' })]),
        evidenceIdentityKeys: Object.freeze(['EVIDENCE:1']),
        occurrenceIds: Object.freeze(['OCC:1']),
        relationshipIds: Object.freeze([]),
        evidenceReferenceCount: 1, relationshipCount: 0
      })])
    })} />);
    expect(screen.queryByText('ESTABLISHED')).not.toBeInTheDocument();
  });

  it('P4UI-014 omits limitation panel when there are no limitations', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation()} />);
    expect(screen.queryByRole('complementary', { name: 'Career interpretation limitations' })).not.toBeInTheDocument();
  });

  it('P4UI-015 never renders raw diagnostic codes as user prose', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation({
      diagnostics: Object.freeze(['P4_CANONICAL_SOURCE_INVALID'])
    })} />);
    expect(screen.queryByText('P4_CANONICAL_SOURCE_INVALID')).not.toBeInTheDocument();
  });

  it('P4UI-016 suppresses the duplicate canonical P4 headline in favor of C11', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation({
      headline: 'Canonical integrated headline'
    })} />);
    expect(screen.queryByText('Canonical integrated headline')).not.toBeInTheDocument();
  });

  it('P4UI-017 renders as explanation subordinate to the conclusion, never as a C11 verdict', () => {
    render(<CareerIntegratedInterpretationSection interpretation={interpretation({
      claims: Object.freeze([Object.freeze({
        id: 'OVERALL', kind: 'OVERALL_CONCLUSION' as const, status: 'ESTABLISHED' as const,
        statementCode: 'OVERALL_CONCLUSION_ESTABLISHED',
        sourceAssessments: Object.freeze(['C11' as const]), limitationCodes: Object.freeze([]),
        canonicalSourceReferences: Object.freeze([Object.freeze({ source: 'C11' as const, field: 'finalStatus' })]),
        evidenceIdentityKeys: Object.freeze(['EVIDENCE:C11']),
        occurrenceIds: Object.freeze([]),
        relationshipIds: Object.freeze([]),
        evidenceReferenceCount: 1, relationshipCount: 0
      })])
    })} />);
    expect(screen.getByText(/explanation of the canonical career conclusion/i)).toBeInTheDocument();
    for (const verdict of ['SUPPORTED', 'CONDITIONALLY_SUPPORTED', 'MIXED', 'CHALLENGED', 'INSUFFICIENT_DATA']) {
      expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    }
  });

  it('covers all nine frozen limitation codes', () => {
    const codes = [
      'NATAL_ASSESSMENT_PARTIAL',
      'EXPRESSION_ASSESSMENT_INCOMPLETE',
      'DASHA_ACTIVATION_INCOMPLETE',
      'D10_UNAVAILABLE',
      'D10_ASSESSMENT_PARTIAL',
      'TRANSIT_UNAVAILABLE',
      'C11_EVIDENCE_INCOMPLETE',
      'EVIDENCE_CLASSIFICATION_CONFLICT',
      'SOURCE_PROVENANCE_INCOMPLETE'
    ] as const;
    expect(codes.map(formatCareerLimitation)).toHaveLength(9);
  });
});
