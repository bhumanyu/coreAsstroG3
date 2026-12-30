import React from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { makeTimelineFixture } from '../test/fixtures/dashaTimelinePresentation';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ProductPageRouter } from './ProductPageRouter';
import { INITIAL_APP_STATE, type AppState } from './AppState';
import type { AppPage } from './navigation/navigationTypes';
import { calculateHoroscope } from '../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../test/fixtures/canonicalChart';
import type { Horoscope } from '../types';
import { createProductAnalysis } from '../product/analysis/__tests__/testHelpers';

let readyHoroscope: Horoscope;

beforeAll(() => {
  readyHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
});

function renderResearchPage(
  activePage: AppPage,
  onNavigate: (page: AppPage) => void = () => undefined,
  onOpenBirthForm: () => void = () => undefined
) {
  const state: AppState = {
    ...INITIAL_APP_STATE,
    activePage,
    birthDetails: CANONICAL_BIRTH_DETAILS,
    horoscope: readyHoroscope,
    productAnalysis: { status: 'READY', horoscope: readyHoroscope },
    lifeAnalysisState: { status: 'READY' }
  };
  return render(
    <ProductPageRouter
      state={state}
      horoscope={readyHoroscope}
      dashaTimingViewModel={undefined}
      lifeAnalysisState={state.lifeAnalysisState}
      onNavigate={onNavigate}
      onOpenBirthForm={onOpenBirthForm}
      onRetry={() => undefined}
      onSelectPeriod={async () => undefined}
    />
  );
}

const LAZY_LOAD_TIMEOUT = { timeout: 10_000 };

describe('ProductPageRouter lazy research pages', () => {
  it('renders OverviewPage for the overview route', () => {
    const state: AppState = {
      ...INITIAL_APP_STATE,
      activePage: 'overview',
      birthDetails: CANONICAL_BIRTH_DETAILS,
      productAnalysis: {
        status: 'READY',
        analysis: createProductAnalysis()
      }
    };

    render(
      <ProductPageRouter
        state={state}
        onNavigate={() => undefined}
        onOpenBirthForm={() => undefined}
        onRetry={() => undefined}
      />
    );

    expect(screen.getByTestId('overview-page')).toBeInTheDocument();
  });

  it.each(['ai', 'ai-explanation'] as const)(
    'falls through to the default branch for the retired %s page',
    (activePage) => {
      const state: AppState = {
        ...INITIAL_APP_STATE,
        activePage,
        birthDetails: CANONICAL_BIRTH_DETAILS,
        lifeAnalysisState: { status: 'READY' }
      };

      render(
        <ProductPageRouter
          state={state}
          onNavigate={() => undefined}
          onOpenBirthForm={() => undefined}
          onRetry={() => undefined}
        />
      );

      expect(screen.getByText('Life Analysis Unavailable')).toBeInTheDocument();
    }
  );

  it('renders LifeAnalysisPage for an unhandled page value', () => {
    const state: AppState = {
      ...INITIAL_APP_STATE,
      activePage: 'unhandled-page' as AppPage,
      lifeAnalysisState: { status: 'READY' }
    };

    render(
      <ProductPageRouter
        state={state}
        onNavigate={() => undefined}
        onOpenBirthForm={() => undefined}
        onRetry={() => undefined}
      />
    );

    expect(screen.getByText('Life Analysis Unavailable')).toBeInTheDocument();
  });

  it('prompts for birth details on a chart-dependent page when no chart exists', () => {
    const onOpenBirthForm = vi.fn();
    const state: AppState = {
      ...INITIAL_APP_STATE,
      activePage: 'overview'
    };
    render(
      <ProductPageRouter
        state={state}
        onNavigate={() => undefined}
        onOpenBirthForm={onOpenBirthForm}
        onRetry={() => undefined}
      />
    );
    expect(screen.getByText('Enter your birth details to calculate your horoscope')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Enter Birth Details' }));
    expect(onOpenBirthForm).toHaveBeenCalledOnce();
  });

  it('renders the home dashboard and wires birth editing', () => {
    const onNavigate = vi.fn();
    const onOpenBirthForm = vi.fn();
    renderResearchPage('home', onNavigate, onOpenBirthForm);
    expect(screen.getByRole('heading', { name: 'Daily Snapshot' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Explore Your Chart' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'General Rashi forecast' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Browse another Rashi' })).toBeInTheDocument();
    expect(onNavigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Birth Details' }));
    expect(onOpenBirthForm).toHaveBeenCalledOnce();
  });

  it('loads Nakshatra Explorer on direct navigation', async () => {
    renderResearchPage('nakshatras');
    expect(await screen.findByText(
      'Calculate Nakshatra & Pada by Longitude',
      {},
      LAZY_LOAD_TIMEOUT
    )).toBeInTheDocument();
  });

  it('loads Engine Validator on direct navigation', async () => {
    renderResearchPage('validator');
    expect(await screen.findByText('Golden Vector Engine Validation', {}, LAZY_LOAD_TIMEOUT)).toBeInTheDocument();
  });

  it('loads Relationship Matrix on direct navigation', async () => {
    renderResearchPage('relationships');
    expect(await screen.findByText('Natural Relationships (Naisargika Sambandha)', {}, LAZY_LOAD_TIMEOUT)).toBeInTheDocument();
  });

  it('loads Divisional Charts on direct navigation', async () => {
    renderResearchPage('divisional');
    expect(await screen.findByText('Divisional Vargas Inspection (D1, D3, D9, D10)', {}, LAZY_LOAD_TIMEOUT)).toBeInTheDocument();
  });

  it('loads Transit Analysis on direct navigation', async () => {
    renderResearchPage('transit');
    expect(await screen.findByText('Vedic Planetary Gochara (Transit Analysis)', {}, LAZY_LOAD_TIMEOUT)).toBeInTheDocument();
  });
});

it('forwards the dedicated timing view model to DashaPage', () => {
  const state: AppState = { ...INITIAL_APP_STATE, activePage: 'dasha', birthDetails: CANONICAL_BIRTH_DETAILS, productAnalysis: { status: 'READY', analysis: createProductAnalysis() } };
  render(<ProductPageRouter state={state} dashaTimingViewModel={makeTimelineFixture()} onNavigate={vi.fn()} onOpenBirthForm={vi.fn()} onRetry={vi.fn()} />);
  expect(within(screen.getByRole('region', { name: 'Dasha timeline' })).getByRole('button', { name: 'Mahadasha — Jupiter' })).toBeInTheDocument();
});
