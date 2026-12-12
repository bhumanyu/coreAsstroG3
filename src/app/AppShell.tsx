import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Header } from '../components/Header';
import { BirthContext, buildBirthContext } from './birthContext';
import { BirthFormModal } from '../components/BirthFormModal';
import { ProductPageRouter } from './ProductPageRouter';
import { AppFooter } from './AppFooter';
import { AppState, INITIAL_APP_STATE, BirthDetails } from './AppState';
import { createAppController, type AppController } from './AppController';
import { useAppRouter } from './routing';
import { AppSidebar } from './layout/AppSidebar';
import { MobileNavDrawer } from './layout/MobileNavDrawer';
import { ActiveChartBar } from './layout/ActiveChartBar';
import { PageHeader } from './layout/PageHeader';
import { AiExplanationPanel } from '../components/ai/AiExplanationPanel';
import { getRouteForPage } from './routing/routes';
import { Sparkles, MoreHorizontal, Pencil } from 'lucide-react';
import type { AppPage } from './navigation/navigationTypes';
import { AppErrorBoundary } from './AppErrorBoundary';
import { ensureSwissEphemerisAdapter } from '../engine/ephemeris/swissEphemerisAdapter';
import { ThemeProvider } from '../context/ThemeContext';
import { ChartExportControl } from '../features/chart-export/ChartExportControl';
import { ChartShareControls } from '../features/chart-sharing/ChartShareControls';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import '../i18n/i18n';

interface AppShellContentProps {
  readonly controllerFactory?: (setState: React.Dispatch<React.SetStateAction<AppState>>) => AppController;
}

export type SaveBirthDetailsOrigin = 'create' | 'edit' | 'analyze';

export const AppShellContent: React.FC<AppShellContentProps> = ({
  controllerFactory = createAppController
}) => {
  const { t } = useTranslation('errors');
  const { t: tNav } = useTranslation('navigation');
  const { t: tSettings } = useTranslation('settings');
  const [state, setState] = useState<AppState>(INITIAL_APP_STATE);
  const [explainOpen, setExplainOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const router = useAppRouter();

  // Close transient header panels when the route changes.
  useEffect(() => {
    setExplainOpen(false);
    setMoreOpen(false);
  }, [router.page]);

  // Keep AppState.activePage synchronized with the URL-derived route so legacy
  // consumers (Header, share/export controls) observe the same page.
  useEffect(() => {
    setState((prev) =>
      prev.activePage === router.page ? prev : { ...prev, activePage: router.page }
    );
  }, [router.page]);

  const baseController = useMemo(() => controllerFactory(setState), [controllerFactory]);
  const controller = useMemo<AppController>(
    () => ({ ...baseController, navigate: (page: AppPage) => router.navigatePage(page) }),
    [baseController, router.navigatePage]
  );

  // Warm the lazily initialized ephemeris so the first analysis does not pay
  // the WASM/asset load cost. Failures are cached by the adapter and surface
  // as an analysis error state when the user runs an analysis.
  useEffect(() => {
    void ensureSwissEphemerisAdapter().catch(() => undefined);
  }, []);

  const runAnalysisSafely = useCallback(async (birthDetails: BirthDetails) => {
    try {
      await controller.analyze(birthDetails);
    } catch (error) {
      const message = error instanceof Error ? error.message : t('analysisCalculationFailed');
      setState((prev) => ({
        ...prev,
        productAnalysis: { status: 'ERROR', error: message },
        lifeAnalysisState: { status: 'ERROR', errorMessage: message },
        horoscope: undefined,
        selectionState: { status: 'IDLE' },
        dashaTimingViewModel: undefined,
        dashaTimingProjectionError: undefined,
        dashaTimingProjectionState: { status: 'IDLE' }
      }));
    }
  }, [controller, t]);

  useEffect(() => {
    if (state.birthDetails) {
      void runAnalysisSafely(state.birthDetails);
    }
  }, [runAnalysisSafely, state.birthDetails]);

  const handleLifeAnalysisRetry = useCallback(() => {
    if (state.birthDetails) {
      void runAnalysisSafely(state.birthDetails);
    }
  }, [runAnalysisSafely, state.birthDetails]);

  // UX-02: chart creation/analysis flows navigate to the Analysis Hub only
  // after a successful analysis; edits stay on the current page and errors
  // never navigate.
  const pendingAnalysisNavigation = useRef<'create' | 'analyze' | null>(null);

  useEffect(() => {
    const status = state.productAnalysis.status;
    if (status === 'READY' && pendingAnalysisNavigation.current) {
      pendingAnalysisNavigation.current = null;
      router.navigatePage('overview');
    } else if (status === 'ERROR') {
      pendingAnalysisNavigation.current = null;
    }
  }, [state.productAnalysis.status, router.navigatePage]);

  const handleSaveBirthDetails = (newDetails: BirthDetails, origin: SaveBirthDetailsOrigin = 'edit') => {
    pendingAnalysisNavigation.current = origin === 'edit' ? null : origin;
    setState((prev) => ({
      ...prev,
      birthDetails: newDetails,
      isBirthFormOpen: false,
      productAnalysis: { status: 'LOADING' },
      lifeAnalysisState: { status: 'LOADING' },
      horoscope: undefined,
      selectionState: { status: 'IDLE' },
      dashaTimingViewModel: undefined,
      dashaTimingProjectionError: undefined,
      dashaTimingProjectionState: { status: 'IDLE' }
    }));
  };

  // Derive presentational birth context for Header using shared mapper
  const birthContext: BirthContext | undefined = useMemo(() => {
    return buildBirthContext(state.birthDetails);
  }, [state.birthDetails]);

  const hasBirthDetails = Boolean(state.birthDetails);

  // UX-12: "Explain This Result" is offered on Life Insights pages once the
  // deterministic analysis inputs required by AiExplanationPanel are ready.
  const lifeState = state.lifeAnalysisState;
  const aiExplanationReady = Boolean(
    state.horoscope &&
    lifeState?.career &&
    lifeState?.wealth &&
    lifeState?.lifeAnalysis &&
    lifeState?.temporalState &&
    lifeState?.status !== 'ERROR'
  );
  const isInsightsPage = getRouteForPage(router.page)?.navigationGroup === 'insights';
  const analysis = state.productAnalysis.analysis;

  const headerActions = (
    <>
      {isInsightsPage && aiExplanationReady && (
        <button
          type="button"
          onClick={() => setExplainOpen((value) => !value)}
          aria-expanded={explainOpen}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ca-border px-3 py-1.5 text-xs font-medium text-ca-text transition-colors hover:border-ca-primary/50 hover:text-ca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {explainOpen ? tNav('hideExplanation') : tNav('explainThisResult')}
        </button>
      )}
      {analysis && (
        <ChartExportControl
          analysis={analysis}
          selectedPeriod={analysis.selectedPeriod}
          onLoadBirthDetails={(details) => handleSaveBirthDetails(details, 'analyze')}
        />
      )}
      <div className="relative">
        <button
          type="button"
          onClick={() => setMoreOpen((value) => !value)}
          aria-expanded={moreOpen}
          aria-haspopup="menu"
          className="inline-flex items-center gap-1.5 rounded-lg border border-ca-border px-3 py-1.5 text-xs font-medium text-ca-text transition-colors hover:border-ca-primary/50 hover:text-ca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
        >
          <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          {tNav('more')}
        </button>
        {moreOpen && (
          <div
            role="menu"
            className="absolute right-0 z-20 mt-1 w-52 rounded-xl border border-ca-border bg-ca-surface-raised p-1 shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMoreOpen(false);
                controller.openBirthForm();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-ca-text transition-colors hover:bg-ca-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {tSettings('editBirthDetails')}
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-transparent text-ca-text flex font-sans transition-colors duration-200 pb-[env(safe-area-inset-bottom)]">
      <AppSidebar
        activePage={router.page}
        onNavigate={controller.navigate}
        hasBirthDetails={hasBirthDetails}
        onOpenBirthForm={controller.openBirthForm}
      />
      <div className="flex min-w-0 flex-1 flex-col">
      <Header
        leading={
          <MobileNavDrawer
            activePage={router.page}
            onNavigate={controller.navigate}
            hasBirthDetails={hasBirthDetails}
            onOpenBirthForm={controller.openBirthForm}
          />
        }
        birthContext={birthContext}
        birthDetails={state.birthDetails}
        onOpenBirthForm={controller.openBirthForm}
      />

      <ActiveChartBar
        birthContext={birthContext}
        birthDetails={state.birthDetails}
        horoscope={state.horoscope}
        onRestoreBirthDetails={(details) => handleSaveBirthDetails(details, 'edit')}
        onOpenBirthForm={controller.openBirthForm}
      />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {state.productAnalysis.status === 'LOADING' && (
          <div
            role="progressbar"
            aria-label={tNav('analysisInProgress')}
            className="mb-4 h-1 w-full overflow-hidden rounded-full bg-ca-surface-raised"
          >
            <div className="h-full w-1/3 animate-pulse rounded-full bg-ca-primary" />
          </div>
        )}
        {router.page !== 'home' && (
          <PageHeader page={router.page} onNavigate={controller.navigate} actions={headerActions} />
        )}
        <ChartShareControls
          onLoadBirthDetails={(details) => handleSaveBirthDetails(details, 'analyze')}
        />
        {explainOpen && aiExplanationReady && state.horoscope && lifeState?.career && lifeState?.wealth && lifeState?.lifeAnalysis && lifeState?.temporalState && (
          <div className="mb-6">
            <AiExplanationPanel
              analysisId={analysis?.analysisId}
              horoscope={state.horoscope}
              career={lifeState.career}
              wealth={lifeState.wealth}
              lifeAnalysis={lifeState.lifeAnalysis}
              temporalState={lifeState.temporalState}
            />
          </div>
        )}
        <ProductPageRouter
          state={state}
          activePage={router.page}
          horoscope={state.horoscope}
          dashaTimingViewModel={state.dashaTimingViewModel}
          lifeAnalysisState={state.lifeAnalysisState}
          onNavigate={controller.navigate}
          onOpenBirthForm={controller.openBirthForm}
          onRetry={handleLifeAnalysisRetry}
          onRetryDashaTiming={controller.retryDashaTiming}
          onSelectPeriod={controller.selectPeriod}
          onOpenProfile={(details) => handleSaveBirthDetails(details, 'analyze')}
        />
      </main>

      <AppFooter />

      <BirthFormModal
        isOpen={state.isBirthFormOpen}
        onClose={controller.closeBirthForm}
        currentDetails={state.birthDetails}
        onSave={(details) => handleSaveBirthDetails(details, state.birthDetails ? 'edit' : 'create')}
      />
      </div>
    </div>
  );
};

export const AppShell: React.FC = () => {
  const { t } = useTranslation('common');
  return (
    <ThemeProvider>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-ca-text-muted" role="status" aria-live="polite">{t('loadingLanguageResources')}</div>}>
        <AppErrorBoundary>
          <AppShellContent />
        </AppErrorBoundary>
      </Suspense>
    </ThemeProvider>
  );
};
