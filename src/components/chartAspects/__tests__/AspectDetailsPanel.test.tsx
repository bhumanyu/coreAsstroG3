import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Planet, Sign } from '../../../types';
import { projectChartAspects } from '../../../engine/chartAspectProjection';
import { buildAspectDetailsModel, resolveVisibleAspects } from '../aspectDetailsModel';
import { AspectDetailsPanel } from '../AspectDetailsPanel';
import { AspectInteractionLayer } from '../AspectInteractionLayer';
import i18n from '../../../i18n/i18n';

const projection = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
  [Planet.MARS]: { longitude: 0 }, [Planet.SUN]: { longitude: 90 }
}});
it('renders incoming target planet names in English and Hindi', async () => {
  const previous = i18n.resolvedLanguage;
  const model = buildAspectDetailsModel(projection, { selectedPlanet: Planet.SUN, selectedHouse: null });
  try {
    await i18n.changeLanguage('en');
    const { rerender } = render(<AspectDetailsPanel model={model} onClear={vi.fn()} />);
    const incoming = screen.getByRole('table', { name: 'Incoming aspects' });
    expect(within(incoming).getByRole('columnheader', { name: 'Target planet' })).toBeInTheDocument();
    expect(within(incoming).getByRole('cell', { name: 'Sun' })).toBeInTheDocument();
    await i18n.changeLanguage('hi');
    rerender(<AspectDetailsPanel model={model} onClear={vi.fn()} />);
    const hindi = screen.getByRole('table', { name: 'प्राप्त दृष्टि' });
    expect(within(hindi).getByRole('columnheader', { name: 'लक्ष्य ग्रह' })).toBeInTheDocument();
    expect(within(hindi).getByRole('cell', { name: 'सूर्य' })).toBeInTheDocument();
  } finally { await i18n.changeLanguage(previous || 'en'); }
});

it('keeps both detail rows but renders a single overlapping arrow', () => {
  const edge = projection.planetToHouseAspects[0];
  const model = { kind: 'HOUSE' as const, house: 1, occupants: [Planet.MARS], partial: false, unavailable: false, outgoing: [edge], incoming: [{ ...edge }] };
  const visible = resolveVisibleAspects(model, 'BOTH');
  render(<><AspectDetailsPanel model={model} onClear={vi.fn()} /><AspectInteractionLayer visible relationships={visible.relationships} coordinates={{ [edge.sourceHouse]: { x: 10, y: 10 }, [edge.targetHouse]: { x: 50, y: 50 } }} /></>);
  expect(screen.getAllByTestId('aspect-line')).toHaveLength(1);
  expect(within(screen.getByRole('table', { name: 'Outgoing aspects' })).getAllByRole('row')).toHaveLength(2);
  expect(within(screen.getByRole('table', { name: 'Incoming aspects' })).getAllByRole('row')).toHaveLength(2);
});

it('distinguishes empty house, valid zero incoming and unavailable evidence', () => {
  const model = { kind: 'HOUSE' as const, house: 2, occupants: [], partial: false, unavailable: false, outgoing: [], incoming: [] };
  const { rerender } = render(<AspectDetailsPanel model={model} onClear={vi.fn()} />);
  expect(screen.getByText('No planets occupy this house')).toBeInTheDocument();
  expect(screen.getByText('No incoming aspects')).toBeInTheDocument();
  rerender(<AspectDetailsPanel model={{ kind: 'NONE', partial: false, unavailable: true }} hasSelection onClear={vi.fn()} />);
  expect(screen.getByText('Aspect relationships unavailable')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Clear aspect selection' })).toBeInTheDocument();
});
