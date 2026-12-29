import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CareerNatalFoundationSection } from './CareerNatalFoundationSection';
import type { CareerNatalFoundation } from '../../domain/career/natalFoundation/careerNatalFoundationTypes';

describe('CareerNatalFoundationSection technical trace', () => {
  it('moves assessment references and diagnostic codes into copyable trace disclosures', () => {
    const foundation = {
      coverage: { status: 'PARTIAL', assessedDimensionCount: 1, requiredAssessmentCount: 4, applicablePlanetCount: 1, unknownRelevancePlanetCount: 0, incompleteSourceAssessmentCount: 1 },
      planets: [{
        planet: 'JUPITER',
        relevance: 'PRIMARY',
        assessments: [{
          dimension: 'combustion',
          state: 'ASSESSED_NEGATIVE',
          effect: 'CHALLENGE',
          value: 'COMBUST',
          detected: 'DETECTED',
          sourceCoverage: 'COMPLETE',
          sourceReference: { producer: 'C6', path: 'career.condition[].combustion' },
          sourceOccurrenceIds: ['occurrence-1'],
          reportedValue: 'COMBUST',
          correlationIdentityKeys: ['identity-1'],
          diagnosticCodes: ['DIAGNOSTIC-1']
        }],
        modifiers: [],
        relationships: [],
        evidenceOccurrences: []
      }],
      diagnostics: [],
      evidenceCorrelationGroups: [],
      themes: []
    } as unknown as CareerNatalFoundation;
    const { container } = render(<CareerNatalFoundationSection foundation={foundation} technical />);
    const disclosures = [...container.querySelectorAll('details')];
    expect(disclosures).toHaveLength(3);
    for (const id of ['occurrence-1', 'identity-1', 'DIAGNOSTIC-1']) {
      const code = [...container.querySelectorAll('code')].find(node => node.textContent === id);
      expect(code).toBeDefined();
      expect(within(code!.parentElement as HTMLElement).getByRole('button', { name: 'Copy full reference: ' + id })).toBeInTheDocument();
    }
  });
});
