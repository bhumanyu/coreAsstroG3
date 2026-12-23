import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CareerJourney } from './CareerJourney';
import type { CareerExperienceJourneyStep } from '../../product/analysis/careerExperienceViewModel';

const steps: readonly CareerExperienceJourneyStep[] = [
  {
    id: 'career-overview',
    layer: 'INSIGHTS',
    titleKey: 'journey.overview',
    descriptionKey: 'journey.overviewDescription',
    navigationIndicator: 'AVAILABLE'
  },
  {
    id: 'career-d10',
    layer: 'DETAILED_ANALYSIS',
    titleKey: 'journey.d10',
    descriptionKey: 'journey.d10Description',
    navigationIndicator: 'ASSESSED'
  },
  {
    id: 'career-evidence',
    layer: 'TECHNICAL_EVIDENCE',
    titleKey: 'journey.evidence',
    descriptionKey: 'journey.evidenceDescription',
    navigationIndicator: 'UNAVAILABLE'
  }
];

describe('CareerJourney indicator icons', () => {
  it('gives ASSESSED a distinct neutral icon and retains its text label', () => {
    const { container } = render(<CareerJourney steps={steps} onNavigate={() => undefined} />);
    const assessedLink = screen.getByRole('link', { name: /D10 qualification/ });
    const availableLink = screen.getByRole('link', { name: /Overview/ });
    const unavailableLink = screen.getByRole('link', { name: /Evidence & confidence/ });
    const assessedIcon = assessedLink.querySelector('svg');

    expect(assessedLink).toHaveTextContent('Assessed');
    expect(assessedIcon?.getAttribute('class')).toContain('lucide-circle-minus');
    expect(assessedIcon?.getAttribute('class')).not.toBe(availableLink.querySelector('svg')?.getAttribute('class'));
    expect(assessedIcon?.getAttribute('class')).not.toBe(unavailableLink.querySelector('svg')?.getAttribute('class'));
    expect(assessedIcon?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(container.querySelector('svg.lucide-circle-dashed')).toBeInTheDocument();
  });
});
