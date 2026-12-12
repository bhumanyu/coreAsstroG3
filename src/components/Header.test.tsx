import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Header } from './Header';
import { CANONICAL_BIRTH_DETAILS } from '../test/fixtures/canonicalChart';

describe('Header Component', () => {
  it('renders brand, birth context action, and no top-nav dropdowns', () => {
    const handleOpenModal = vi.fn();

    render(
      <Header
        activePage="overview"
        onNavigate={vi.fn()}
        onOpenBirthForm={handleOpenModal}
      />
    );

    expect(screen.getByText('CoreAstro')).toBeInTheDocument();
    expect(screen.getByText('Vedic Astrology')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enter Birth Details' })).toBeInTheDocument();

    // UX-06: top-nav dropdowns are retired; navigation lives in sidebar/drawer/breadcrumbs.
    expect(screen.queryByRole('navigation', { name: 'Product Views' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Chart' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Insights' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();

    // Ensure version and engine wording stayed out of the header
    expect(screen.queryByText(/v0\.1\.0-TS/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Calculation System/)).not.toBeInTheDocument();

    // Ensure standalone AI Explanation is NOT present
    expect(screen.queryByRole('button', { name: 'AI Explanation' })).not.toBeInTheDocument();
  });

  it('supports legacy birthDetails prop for backwards compatibility', () => {
    render(
      <Header
        birthDetails={CANONICAL_BIRTH_DETAILS}
        onOpenBirthForm={vi.fn()}
      />
    );

    expect(screen.getByText('Birth Chart')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Birth Details & Ayanamsa' })).toBeInTheDocument();
    expect(screen.getByTestId('birth-context')).toBeInTheDocument();
  });

  it('invokes onOpenBirthForm when the birth details action is clicked', () => {
    const handleOpenModal = vi.fn();
    render(
      <Header
        onNavigate={vi.fn()}
        onOpenBirthForm={handleOpenModal}
      />
    );

    screen.getByRole('button', { name: 'Enter Birth Details' }).click();
    expect(handleOpenModal).toHaveBeenCalledOnce();
  });
});
