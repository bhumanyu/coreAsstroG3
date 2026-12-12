import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Dispatch, SetStateAction } from 'react';
import { AppShellContent } from './AppShell';
import { createAppController, type AppController } from './AppController';
import { DEFAULT_BIRTH_DETAILS, INITIAL_APP_STATE, type AppState } from './AppState';
import { ProductAnalysisService, type ProductAnalysisRun } from '../product/analysis';
import { createProductAnalysis } from '../product/analysis/__tests__/testHelpers';
import { ChartProfileService } from '../features/chart-profiles/chartProfileService';
import { encodeChartShare } from '../features/chart-sharing/chartShareCodec';

vi.mock('../components/Header', () => ({ Header: () => null }));
vi.mock('./AppFooter', () => ({ AppFooter: () => null }));
vi.mock('./ProductPageRouter', () => ({
  ProductPageRouter: ({ state, onRetry }: { state: AppState; onRetry: () => void }) => (
    <div>
      <div data-testid="analysis-status">{state.productAnalysis.status}</div>
      <div data-testid="life-analysis-state">{state.lifeAnalysisState.status}</div>
      <div data-testid="dasha-view-model">{state.dashaTimingViewModel ? 'present' : 'absent'}</div>
      {state.productAnalysis.status === 'ERROR' && (
        <div role="alert">{state.productAnalysis.error}</div>
      )}
      {state.productAnalysis.status === 'LOADING' && <div role="status">Loading analysis</div>}
      <button type="button" onClick={onRetry}>Retry analysis</button>
    </div>
  )
}));

function createController(analyze: AppController['analyze']): AppController {
  return {
    analyze,
    navigate: vi.fn(),
    openBirthForm: vi.fn(),
    closeBirthForm: vi.fn(),
    selectPeriod: vi.fn().mockResolvedValue(undefined),
    retryDashaTiming: vi.fn().mockResolvedValue(undefined)
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

const successAnalysis = createProductAnalysis({ analysisId: 'retry-success' });
const successRun: ProductAnalysisRun = {
  analysis: successAnalysis,
  snapshot: {
    birthDetails: {
      ...DEFAULT_BIRTH_DETAILS,
      name: 'Retry Test'
    },
    context: {
      asOf: successAnalysis.asOf,
      methodology: successAnalysis.methodology,
      engineVersion: successAnalysis.engineVersion,
      rulesVersion: successAnalysis.rulesVersion
    }
  }
};

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('AppShellContent analysis safety wrapper', () => {
  it('restores a saved profile through the birth form modal and reruns analysis', async () => {
    window.localStorage.clear();
    const restoredBirth = {
      ...DEFAULT_BIRTH_DETAILS,
      name: 'Restored chart',
      dateTimeStr: '2001-02-03T04:05:00Z',
      latitude: 35,
      longitude: -110
    };
    new ChartProfileService(window.localStorage, () => new Date(), () => 'restore-profile')
      .saveProfile('Restored', restoredBirth);
    const analyze = vi.fn<AppController['analyze']>().mockResolvedValue(undefined);
    const baseController = createController(analyze);
    let setStateRef: Dispatch<SetStateAction<AppState>> | undefined;
    const controllerFactory = (setState: Dispatch<SetStateAction<AppState>>) => {
      setStateRef = setState;
      return {
        ...baseController,
        openBirthForm: () => setState((prev) => ({ ...prev, isBirthFormOpen: true }))
      };
    };
    render(<AppShellContent controllerFactory={controllerFactory} />);
    expect(analyze).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry analysis' }));
    expect(analyze).not.toHaveBeenCalled();

    act(() => {
      setStateRef?.((prev) => ({ ...prev, isBirthFormOpen: true }));
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Restored' }));
    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));

    await waitFor(() => expect(analyze).toHaveBeenCalledTimes(1));
    const restoredCall = analyze.mock.calls[0][0];
    expect(restoredCall).toEqual(expect.objectContaining({
      name: 'Restored chart',
      placeOfBirth: restoredBirth.placeOfBirth,
      timeZone: restoredBirth.timeZone,
      latitude: 35,
      longitude: -110
    }));
    expect(restoredCall.dateTimeStr).toContain('2001-02-03T04:05');
    window.localStorage.clear();
  });

  it('offers a valid share fragment and loads it through the existing birth-details seam', async () => {
    const restoredBirth = {
      ...DEFAULT_BIRTH_DETAILS,
      name: 'Shared chart',
      dateTimeStr: '2001-02-03T04:05:00Z',
      latitude: 35,
      longitude: -110
    };
    const encoded = encodeChartShare(restoredBirth);
    if (!encoded.ok) throw new Error(encoded.error);
    window.history.replaceState(null, '', `/#chart=${encoded.value}`);
    const analyze = vi.fn<AppController['analyze']>().mockResolvedValue(undefined);
    let setStateRef: Dispatch<SetStateAction<AppState>> | undefined;
    const controllerFactory = (setState: Dispatch<SetStateAction<AppState>>) => {
      setStateRef = setState;
      return createController(analyze);
    };
    render(<AppShellContent controllerFactory={controllerFactory} />);
    expect(analyze).not.toHaveBeenCalled();
    act(() => {
      setStateRef?.((prev) => ({ ...prev, activePage: 'overview' }));
    });
    expect(await screen.findByRole('button', { name: 'Load shared chart inputs' })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Load shared chart inputs' }));
    await waitFor(() => expect(analyze).toHaveBeenCalledTimes(1));
    expect(analyze.mock.calls[0][0]).toEqual({
      dateTimeStr: restoredBirth.dateTimeStr,
      timeZone: restoredBirth.timeZone,
      latitude: restoredBirth.latitude,
      longitude: restoredBirth.longitude,
      ayanamsa: restoredBirth.ayanamsa
    });
    window.history.replaceState(null, '', '/');
  });

  it('renders chart utility controls through the page header on chart pages', async () => {
    window.localStorage.clear();
    const sharedBirth = {
      ...DEFAULT_BIRTH_DETAILS,
      name: 'Shared chart',
      dateTimeStr: '2001-02-03T04:05:00Z',
      latitude: 35,
      longitude: -110
    };
    const encoded = encodeChartShare(sharedBirth);
    if (!encoded.ok) throw new Error(encoded.error);
    window.history.replaceState(null, '', `/#chart=${encoded.value}`);

    let setStateRef: Dispatch<SetStateAction<AppState>> | undefined;
    const analyze = vi.fn<AppController['analyze']>().mockResolvedValue(undefined);
    const baseController = createController(analyze);
    const controllerFactory = (setState: Dispatch<SetStateAction<AppState>>) => {
      setStateRef = setState;
      return baseController;
    };

    render(<AppShellContent controllerFactory={controllerFactory} />);

    // The share-link banner is global so shared charts load from any page.
    expect(await screen.findByRole('button', { name: 'Load shared chart inputs' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export chart and report JSON' })).not.toBeInTheDocument();

    act(() => {
      setStateRef?.((prev) => ({
        ...prev,
        birthDetails: DEFAULT_BIRTH_DETAILS,
        productAnalysis: { status: 'READY', analysis: createProductAnalysis() }
      }));
    });

    // Home has no PageHeader, so the export control stays hidden there.
    expect(screen.queryByRole('button', { name: 'Export chart and report JSON' })).not.toBeInTheDocument();

    act(() => {
      window.location.hash = '#/analysis';
    });
    expect(await screen.findByRole('button', { name: 'Export chart and report JSON' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load shared chart inputs' })).toBeInTheDocument();

    act(() => {
      window.location.hash = '#/insights/career';
    });
    expect(await screen.findByRole('button', { name: 'Export chart and report JSON' })).toBeInTheDocument();

    window.history.replaceState(null, '', '/');
  });

  it('handles an unexpected initial rejection without an unhandled rejection or duplicate error', async () => {
    const controller = createController(vi.fn().mockRejectedValue(new Error('unexpected failure')));
    let setStateRef: Dispatch<SetStateAction<AppState>> | undefined;
    const controllerFactory = (setState: Dispatch<SetStateAction<AppState>>) => {
      setStateRef = setState;
      return controller;
    };
    render(<AppShellContent controllerFactory={controllerFactory} />);
    act(() => {
      setStateRef?.((previous) => ({ ...previous, birthDetails: DEFAULT_BIRTH_DETAILS }));
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('unexpected failure');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByTestId('analysis-status')).toHaveTextContent('ERROR');
  });

  it('keeps the wrapper in LOADING until a mocked-controller retry resolves READY', async () => {
    let completeRetry: (() => void) | undefined;
    let setStateRef: Dispatch<SetStateAction<AppState>> | undefined;
    const analyze = vi.fn<AppController['analyze']>()
      .mockRejectedValueOnce(new Error('initial failure'))
      .mockImplementationOnce(() => {
        setStateRef?.((previous) => ({
          ...previous,
          productAnalysis: { status: 'LOADING' },
          lifeAnalysisState: { status: 'LOADING' }
        }));
        return new Promise<void>((resolve) => {
          completeRetry = () => {
            setStateRef?.((previous) => ({
              ...previous,
              productAnalysis: { status: 'READY' },
              lifeAnalysisState: { status: 'LOADING' }
            }));
            resolve();
          };
        });
      });
    const controller = createController(analyze);
    const controllerFactory = (setState: Dispatch<SetStateAction<AppState>>) => {
      setStateRef = setState;
      return controller;
    };

    render(<AppShellContent controllerFactory={controllerFactory} />);
    act(() => {
      setStateRef?.((previous) => ({ ...previous, birthDetails: DEFAULT_BIRTH_DETAILS }));
    });
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Retry analysis' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Loading analysis');

    await act(async () => {
      completeRetry?.();
    });
    await waitFor(() => expect(screen.getByTestId('analysis-status')).toHaveTextContent('READY'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('recovers from ERROR to READY through the real AppController on retry', async () => {
    const service = new ProductAnalysisService();
    const retryRun = deferred<ProductAnalysisRun>();
    const analyzeRun = vi.spyOn(service, 'analyzeRun')
      .mockRejectedValueOnce(new Error('initial analysis failure'))
      .mockReturnValueOnce(retryRun.promise);
    let setStateRef: Dispatch<SetStateAction<AppState>> | undefined;
    const controllerFactory = (setState: Dispatch<SetStateAction<AppState>>) => {
      setStateRef = setState;
      return createAppController(setState, service);
    };

    render(<AppShellContent controllerFactory={controllerFactory} />);
    act(() => {
      setStateRef?.((previous) => ({ ...previous, birthDetails: DEFAULT_BIRTH_DETAILS }));
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('initial analysis failure');
    expect(screen.getByTestId('analysis-status')).toHaveTextContent('ERROR');

    fireEvent.click(screen.getByRole('button', { name: 'Retry analysis' }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading analysis');
    expect(analyzeRun).toHaveBeenCalledTimes(2);

    await act(async () => {
      retryRun.resolve(successRun);
      await retryRun.promise;
    });

    await waitFor(() => expect(screen.getByTestId('analysis-status')).toHaveTextContent('READY'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('analysis-status')).toHaveTextContent('READY');
    expect(screen.getByTestId('life-analysis-state')).toHaveTextContent('READY');
    expect(screen.getByTestId('dasha-view-model')).toHaveTextContent('absent');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('does not add a second error notification for a controller-handled failure', async () => {
    let setStateRef: Dispatch<SetStateAction<AppState>> | undefined;
    const analyze = vi.fn<AppController['analyze']>().mockImplementation(async () => {
      setStateRef?.((previous) => ({
        ...previous,
        productAnalysis: { status: 'ERROR', error: 'handled failure' },
        lifeAnalysisState: { status: 'ERROR', errorMessage: 'handled failure' }
      }));
    });
    const controller = createController(analyze);
    const controllerFactory = (setState: Dispatch<SetStateAction<AppState>>) => {
      setStateRef = setState;
      return controller;
    };

    render(<AppShellContent controllerFactory={controllerFactory} />);
    act(() => {
      setStateRef?.((previous) => ({ ...previous, birthDetails: DEFAULT_BIRTH_DETAILS }));
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('handled failure');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

});
