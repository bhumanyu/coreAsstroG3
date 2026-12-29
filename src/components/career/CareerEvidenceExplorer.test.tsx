import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import i18n from '../../i18n/i18n';
import { CareerEvidenceSection } from './CareerEvidenceSection';
import { CareerTechnicalEvidenceExplorer } from './CareerTechnicalEvidenceExplorer';
import { deriveEvidenceStage } from './careerEvidenceExplorer';
import type {
  CareerEvidenceDiagnostic,
  CareerEvidenceViewModel
} from '../../product/analysis/careerViewModel';

const makeEvidence = (
  id: string,
  overrides: Partial<CareerEvidenceViewModel> = {}
): CareerEvidenceViewModel => ({
  id,
  title: `Evidence ${id}`,
  roleLabel: 'Main factor',
  directionLabel: 'Supportive',
  explanation: `Explanation for ${id}.`,
  sourceLabel: 'Chart analysis',
  role: 'PRIMARY',
  direction: 'SUPPORT',
  ruleId: `RULE_${id}`,
  derivedFromIds: [`occ_${id}`],
  technical: {
    id,
    ruleId: `RULE_${id}`,
    source: 'CAREER_ENGINE',
    direction: 'SUPPORT',
    role: 'PRIMARY',
    statement: `Explanation for ${id}.`,
    derivedFromIds: [`occ_${id}`]
  },
  ...overrides
});

const makeDiagnostic = (
  evidenceId: string,
  conflictingFields: CareerEvidenceDiagnostic['conflictingFields'] = ['ruleId']
): CareerEvidenceDiagnostic => ({
  code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT',
  evidenceId,
  conflictingFields
});

const explorerCard = (id: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-evidence-explorer-item="${id}"]`);

const expectExplorerCard = (id: string): HTMLElement => {
  const card = explorerCard(id);
  if (!card) throw new Error(`Explorer card ${id} not rendered`);
  return card;
};

const expectNoExplorerCard = (id: string) => {
  expect(explorerCard(id)).toBeNull();
};

const explorerEvidence: CareerEvidenceViewModel[] = [
  makeEvidence('ev_c9', {
    direction: 'CHALLENGE',
    technical: {
      id: 'ev_c9',
      ruleId: 'RULE_C9_A',
      source: 'C9_DASHA',
      direction: 'CHALLENGE',
      role: 'PRIMARY',
      statement: 'Dasha activation evidence.',
      derivedFromIds: ['occ_c9_alpha']
    }
  }),
  makeEvidence('ev_c10', {
    role: 'SUPPORTING',
    direction: 'NEUTRAL',
    technical: {
      id: 'ev_c10',
      ruleId: 'RULE_C10_B',
      source: 'C10_D10',
      direction: 'NEUTRAL',
      role: 'SUPPORTING',
      statement: 'D10 qualification evidence.',
      derivedFromIds: ['occ_c10_beta']
    }
  }),
  makeEvidence('ev_b02', {
    role: 'MODIFIER',
    technical: {
      id: 'ev_b02',
      source: 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION',
      direction: 'SUPPORT',
      role: 'MODIFIER',
      statement: 'Outcome qualification evidence.'
    }
  }),
  makeEvidence('ev_unstaged')
];

describe('Career evidence explorer helpers', () => {
  it('derives stage buckets from existing technical.source provenance only', () => {
    expect(deriveEvidenceStage('C4_STRUCTURAL_REASONING')).toBe('C4_C7');
    expect(deriveEvidenceStage('C7')).toBe('C4_C7');
    // Literal producer source strings: canonicalCareerEvidenceMapper natal layer,
    // careerDashaLinkage context evidence ('C8'), careerDashaIntegration canonical
    // evidence ('C9_DASHA'), careerD10Integration canonical evidence ('C10_D10'),
    // C11 synthesis reasoningVersion, and B-series presentation layers.
    expect(deriveEvidenceStage('C8')).toBe('C8');
    expect(deriveEvidenceStage('C9_DASHA')).toBe('C9');
    expect(deriveEvidenceStage('CAREER_C9_DASHA_RESULT')).toBe('C9');
    expect(deriveEvidenceStage('C10_D10')).toBe('C10');
    expect(deriveEvidenceStage('D10')).toBe('C10');
    expect(deriveEvidenceStage('D10_OTHER')).toBe('OTHER');
    expect(deriveEvidenceStage('C10_D10_NATAL_PROMISE_CHECK')).toBe('C10');
    expect(deriveEvidenceStage('C11')).toBe('C11');
    expect(deriveEvidenceStage('B01-AXIS-PROJECTION-v1')).toBe('B01');
    expect(deriveEvidenceStage('B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION')).toBe('B01');
    expect(deriveEvidenceStage('B02_NATAL_PROMISE_AND_LINKED_ACTIVATION')).toBe('B02');
    expect(deriveEvidenceStage('B02-OUTCOME-QUALIFICATION-01')).toBe('B02');
    expect(deriveEvidenceStage('B04-PROFESSION-RANKING-v1')).toBe('B04');
    expect(deriveEvidenceStage('B04')).toBe('B04');
    expect(deriveEvidenceStage('B05-DUAL-POTENTIAL-v1')).toBe('B05');
    expect(deriveEvidenceStage('B06-EVENT-SPECIFIC-TIMELINE-v1')).toBe('B06');
    expect(deriveEvidenceStage('B06')).toBe('B06');
    // Non-stage provenance literals emitted onto DomainEvidence.source stay in OTHER.
    expect(deriveEvidenceStage('D1')).toBe('OTHER');
    expect(deriveEvidenceStage('D10_QUALIFICATION')).toBe('OTHER');
    expect(deriveEvidenceStage('DASHA')).toBe('OTHER');
    expect(deriveEvidenceStage('TRANSIT')).toBe('OTHER');
    expect(deriveEvidenceStage('CAREER_ENGINE')).toBe('OTHER');
    expect(deriveEvidenceStage('USER_REPORTED')).toBe('OTHER');
    expect(deriveEvidenceStage(undefined)).toBe('OTHER');
    expect(deriveEvidenceStage('')).toBe('OTHER');
  });
});

describe('CareerEvidenceSection surviving projection qualifier', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('labels role/direction badges as a surviving projection only on conflicted records', () => {
    const evidence = [makeEvidence('ev_conflict'), makeEvidence('ev_clean')];
    const diagnostics = [makeDiagnostic('ev_conflict', ['direction', 'role'])];

    const { container } = render(
      <CareerEvidenceSection evidence={evidence} evidenceDiagnostics={diagnostics} />
    );

    const conflictedArticle = screen.getByText('Evidence ev_conflict').closest('article');
    const cleanArticle = screen.getByText('Evidence ev_clean').closest('article');
    expect(conflictedArticle).not.toBeNull();
    expect(cleanArticle).not.toBeNull();

    expect(within(conflictedArticle as HTMLElement).getByText('Surviving projection')).toBeInTheDocument();
    expect(within(cleanArticle as HTMLElement).queryByText('Surviving projection')).not.toBeInTheDocument();

    // Raw identity values remain available for technical inspection.
    const details = within(conflictedArticle as HTMLElement).getByText('Technical evidence details').closest('details');
    expect(details).not.toBeNull();
    fireEvent.click(within(conflictedArticle as HTMLElement).getByText('Technical evidence details'));
    expect(within(details as HTMLElement).getByText('PRIMARY')).toBeInTheDocument();
    expect(within(details as HTMLElement).getByText('SUPPORT')).toBeInTheDocument();
    expect(container.querySelectorAll('article[data-evidence-conflict="true"]:not([data-evidence-explorer-item])')).toHaveLength(1);
  });
});

describe('CareerTechnicalEvidenceExplorer', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('groups evidence by pipeline stage without listing P4 as a stage', () => {
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);

    const tablist = screen.getByRole('tablist', { name: 'Evidence pipeline stages' });
    const tabs = within(tablist).getAllByRole('tab');
    const labels = tabs.map(tab => tab.textContent ?? '');
    expect(labels[0]).toContain('All stages');
    for (const stage of ['C4–C7', 'C8', 'C9', 'C10', 'C11', 'B01', 'B02', 'B04', 'B05', 'B06']) {
      expect(
        within(tablist).getByRole('tab', { name: new RegExp(`^${stage.replace('–', '–')}`) }),
        stage
      ).toBeInTheDocument();
    }
    expect(labels.some(label => label.includes('P4'))).toBe(false);
    expect(screen.getByText(/P4 is the narrative interpretation layer/)).toBeInTheDocument();

    // Stage counts reflect derived provenance buckets.
    expect(within(tablist).getByRole('tab', { name: /C9/ })).toHaveTextContent('1');
    expect(within(tablist).getByRole('tab', { name: /C10/ })).toHaveTextContent('1');
    expect(within(tablist).getByRole('tab', { name: /B02/ })).toHaveTextContent('1');
  });

  it('filters evidence by stage tab with keyboard navigation', () => {
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);

    const allTab = screen.getByRole('tab', { name: /All stages/ });
    allTab.focus();
    // ALL → C4–C7 → C8 → C9
    for (let i = 0; i < 3; i += 1) {
      const focused = document.activeElement as HTMLElement;
      fireEvent.keyDown(focused, { key: 'ArrowRight' });
    }

    const c47Tab = screen.getByRole('tab', { name: /C4–C7/ });
    expect(c47Tab).toHaveAttribute('aria-selected', 'false');
    const c9Tab = screen.getByRole('tab', { name: /C9/ });
    expect(c9Tab).toHaveAttribute('aria-selected', 'true');
    expectExplorerCard('ev_c9');
    expectNoExplorerCard('ev_c10');
    expectNoExplorerCard('ev_unstaged');
  });

  it('searches by evidence ID, occurrence ID, and rule ID', () => {
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);
    const search = screen.getByLabelText('Search evidence');

    fireEvent.change(search, { target: { value: 'ev_b02' } });
    expectExplorerCard('ev_b02');
    expectNoExplorerCard('ev_c9');

    fireEvent.change(search, { target: { value: 'occ_c10_beta' } });
    expectExplorerCard('ev_c10');
    expectNoExplorerCard('ev_b02');

    fireEvent.change(search, { target: { value: 'rule_c9_a' } });
    expectExplorerCard('ev_c9');
    expectNoExplorerCard('ev_c10');

    fireEvent.change(search, { target: { value: 'no-such-id' } });
    expect(screen.getByText('No evidence records match the current stage, search, or filters.')).toBeInTheDocument();
  });

  it('filters by direction and role', () => {
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);

    fireEvent.change(screen.getByLabelText('Direction'), { target: { value: 'CHALLENGE' } });
    expectExplorerCard('ev_c9');
    expectNoExplorerCard('ev_c10');

    fireEvent.change(screen.getByLabelText('Direction'), { target: { value: 'ALL' } });
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'MODIFIER' } });
    expectExplorerCard('ev_b02');
    expectNoExplorerCard('ev_c9');
    expectNoExplorerCard('ev_c10');
    expectNoExplorerCard('ev_unstaged');
  });

  it('lists conflicted records distinctly in the diagnostic filter view', () => {
    const diagnostics = [makeDiagnostic('ev_c9', ['ruleId', 'direction'])];
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} evidenceDiagnostics={diagnostics} />);

    const toggle = screen.getByRole('button', { name: 'Conflicted records only' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    expectExplorerCard('ev_c9');
    expectNoExplorerCard('ev_c10');
    expectNoExplorerCard('ev_b02');
    expectNoExplorerCard('ev_unstaged');

    const conflictedCard = expectExplorerCard('ev_c9');
    expect(conflictedCard).toHaveAttribute('data-evidence-conflict', 'true');
    // Semantic (non-color-only) conflict state for screen readers.
    expect(within(conflictedCard as HTMLElement).getByText(/Conflicting producer fields/)).toBeInTheDocument();
    expect(within(conflictedCard as HTMLElement).getByText('CAREER_EVIDENCE_IDENTITY_CONFLICT')).toBeInTheDocument();
    expect(within(conflictedCard as HTMLElement).getByText('ruleId, direction')).toBeInTheDocument();
  });

  it('displays full identifiers with copy-to-clipboard controls', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });

    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);

    const idButton = screen.getByRole('button', { name: 'Copy ev_c9 to clipboard' });
    fireEvent.click(idButton);
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith('ev_c9'));

    const card = document.querySelector('[data-evidence-explorer-item="ev_c9"]') as HTMLElement;
    expect(card).not.toBeNull();

    // Full IDs are rendered untruncated for narrow-viewport inspection.
    const idCode = within(card).getByText('ev_c9', { selector: 'code' });
    expect(idCode.className).toContain('break-all');
    expect(within(card).getByText('RULE_C9_A', { selector: 'code' }).className).toContain('break-all');
    expect(within(card).getByText('occ_c9_alpha', { selector: 'code' }).className).toContain('break-all');
  });

  it('labels role/direction badges as a surviving projection only on conflicted explorer cards', () => {
    const diagnostics = [makeDiagnostic('ev_c9', ['ruleId'])];
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} evidenceDiagnostics={diagnostics} />);

    const conflictedCard = expectExplorerCard('ev_c9');
    const cleanCard = expectExplorerCard('ev_c10');
    expect(within(conflictedCard).getByText('Surviving projection')).toBeInTheDocument();
    expect(within(cleanCard).queryByText('Surviving projection')).not.toBeInTheDocument();
  });

  it('keeps the raw technical.source string inspectable via the overview Technical evidence details', () => {
    render(<CareerEvidenceSection evidence={explorerEvidence} />);

    // The explorer card centers on stage/identifiers/diagnostics; the raw source
    // remains available once per record in the narrative overview card.
    const narrativeDetails = screen.getAllByText('Technical evidence details');
    expect(narrativeDetails).toHaveLength(explorerEvidence.length);
    const firstDetails = narrativeDetails[0].closest('details') as HTMLElement;
    fireEvent.click(narrativeDetails[0]);
    expect(within(firstDetails).getByText('C9_DASHA')).toBeInTheDocument();
    const lastDetails = narrativeDetails[narrativeDetails.length - 1].closest('details') as HTMLElement;
    fireEvent.click(narrativeDetails[narrativeDetails.length - 1]);
    expect(within(lastDetails).getByText('CAREER_ENGINE')).toBeInTheDocument();
  });

  it('shows a localized failure state when clipboard writeText rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });

    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy ev_c9 to clipboard' }));
    await vi.waitFor(() =>
      expect(screen.getAllByText('Copy failed').length).toBeGreaterThan(0)
    );
    expect(screen.queryByText('Copied')).not.toBeInTheDocument();
  });

  it('shows a localized failure state when the clipboard API is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true
    });

    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy ev_c9 to clipboard' }));
    await vi.waitFor(() =>
      expect(screen.getAllByText('Copy failed').length).toBeGreaterThan(0)
    );
  });

  it('groups unknown or unstaged provenance under the OTHER stage bucket', () => {
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} />);

    const otherTab = screen.getByRole('tab', { name: /Other \/ unstaged provenance/ });
    expect(otherTab).toHaveTextContent('1');
    fireEvent.click(otherTab);

    expect(otherTab).toHaveAttribute('aria-selected', 'true');
    const card = expectExplorerCard('ev_unstaged');
    expect(within(card).getByText('Other / unstaged provenance')).toBeInTheDocument();
    // The raw source string remains visible inside Technical evidence details.
    expect(within(card).queryByText('Technical evidence details')).not.toBeInTheDocument();
    expectNoExplorerCard('ev_c9');
    expectNoExplorerCard('ev_c10');
    expectNoExplorerCard('ev_b02');
  });

  it('renders the empty state for an empty evidence array', () => {
    render(<CareerTechnicalEvidenceExplorer evidence={[]} />);

    expect(screen.getByText('0 matching evidence records')).toBeInTheDocument();
    expect(screen.getByText('No evidence records match the current stage, search, or filters.')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-evidence-explorer-item]')).toHaveLength(0);
  });

  it('shows no results when the conflicts-only filter has zero diagnostics', () => {
    render(<CareerTechnicalEvidenceExplorer evidence={explorerEvidence} evidenceDiagnostics={[]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Conflicted records only' }));

    expect(screen.getByText('0 matching evidence records')).toBeInTheDocument();
    expect(screen.getByText('No evidence records match the current stage, search, or filters.')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-evidence-explorer-item]')).toHaveLength(0);
  });
});
