import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CareerJourney } from './CareerJourney';
import type { CareerExperienceJourneyStep } from '../../product/analysis/careerExperienceViewModel';
import i18n from '../../i18n/i18n';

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

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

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

  it('describes D10 as an available assessment, not confirmation of promise', () => {
    render(<CareerJourney steps={steps} onNavigate={() => undefined} />);

    const d10Step = screen.getByRole('link', { name: /D10 qualification/ });
    expect(d10Step).toHaveTextContent(
      'A D10 assessment is available for an existing expression; it does not create a new promise.'
    );
    expect(d10Step).not.toHaveTextContent(/confirms promise/i);
  });

  it('localizes the D10 assessment description in Hindi without implying confirmation', async () => {
    await i18n.changeLanguage('hi');
    render(<CareerJourney steps={steps} onNavigate={() => undefined} />);

    const d10Step = screen.getByRole('link', { name: /D10 आकलन/ });
    expect(d10Step).toHaveTextContent('मौजूदा अभिव्यक्ति के लिए D10 आकलन उपलब्ध है; यह नया संकेत नहीं बनाता।');
    expect(d10Step).not.toHaveTextContent(/पुष्टि करता है/);
  });
});
