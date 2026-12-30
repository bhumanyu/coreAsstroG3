/**
 * ARCHITECTURAL CONSTRAINT:
 * Do NOT expand ProductPageRouter.tsx further. It is already approaching monolith territory.
 * Future page wiring, views, or secondary concerns must be extracted into per-page
 * modules/components rather than adding new branches or inline markup here.
 * Do not add new routing responsibilities in this file.
 */

import React, { Suspense, lazy } from 'react';
import { Compass, Sun, Moon, Sparkles, FlaskConical } from 'lucide-react';
import type { AppState } from './AppState';
import type { AppPage } from './navigation/navigationTypes';
import type { RouteParams } from './routing/routes';
import type { ChartProfile } from '../features/chart-profiles/chartProfileSchema';
import { RESEARCH_NAVIGATION } from './navigation/navigation';
import { LifeAnalysisPage } from '../components/lifeAnalysis/LifeAnalysisPage';
import { OverviewPage } from '../pages/OverviewPage';
import { DashaPage } from '../pages/DashaPage';
import { FullNatalReportView } from '../components/fullNatalReport/FullNatalReportView';
import { CareerPage } from '../pages/CareerPage';
import { WealthPage } from '../pages/WealthPage';
import { ReasoningPage } from '../pages/ReasoningPage';
import { KundaliChart, getVargottamaPlanets } from '../components/KundaliChart';
import { PlanetFactsTable } from '../components/PlanetFactsTable';
import { LifeAnalysisLoading } from '../components/lifeAnalysis/LifeAnalysisLoading';
import { ResearchChunkFallback } from './ResearchChunkFallback';
import { DignityStatus, ChartType, Planet } from '../types';
import type { calculateHoroscope } from '../engine/astroEngine';
import type { buildDashaTimingViewModel } from '../product/dasha-timing';
import type { LifeAnalysisProductState } from '../product/life-analysis/lifeAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../i18n/useAstrologyNames';
import { HomePage } from '../components/home/HomePage';
import { buildBirthContext } from './birthContext';
import { NoChartEmptyState } from '../components/NoChartEmptyState';
import { ResearchLabHub } from '../components/ResearchLabHub';
import { ChartWorkspacePage } from '../pages/ChartWorkspacePage';
import { RouteStatusPage } from '../pages/RouteStatusPage';
import { evaluateRouteGuard, isDevBuild } from './routing/routeGuards';
import { getRouteForPage, matchRoute } from './routing/routes';
import { getLastVisitedPath } from './routing/useAppRouter';

const DivisionalChartsView = lazy(() =>
  import('../components/DivisionalChartsView').then((module) => ({ default: module.DivisionalChartsView }))
);
const NakshatraExplorer = lazy(() =>
  import('../components/NakshatraExplorer').then((module) => ({ default: module.NakshatraExplorer }))
);
const RelationshipMatrix = lazy(() =>
  import('../components/RelationshipMatrix').then((module) => ({ default: module.RelationshipMatrix }))
);
const EngineValidator = lazy(() =>
  import('../components/EngineValidator').then((module) => ({ default: module.EngineValidator }))
);
const GocharaTransitView = lazy(() =>
  import('../components/GocharaTransitView').then((module) => ({ default: module.GocharaTransitView }))
);

export interface ProductPageRouterProps {
  readonly state: AppState;
  /** URL-derived active page. Falls back to `state.activePage` when omitted. */
  readonly activePage?: AppPage;
  readonly horoscope?: ReturnType<typeof calculateHoroscope>;
  readonly dashaTimingViewModel?: ReturnType<typeof buildDashaTimingViewModel>;
  readonly lifeAnalysisState?: LifeAnalysisProductState;
  readonly onNavigate: (page: AppPage, params?: RouteParams) => void;
  readonly onOpenBirthForm: () => void;
  readonly onRetry: () => void;
  readonly onRetryDashaTiming?: () => Promise<void>;
  readonly onSelectPeriod?: (mahadashaId: string, antardashaId: string) => Promise<void>;
  /** URL-derived route parameters (e.g. `{ varga: 'D10' }` for divisional). */
  readonly params?: RouteParams;
  /** UX-18: activates a saved profile as the displayed chart. */
  readonly onOpenProfile?: (profile: ChartProfile) => void;
}

export const ResearchToolsPanel: React.FC<{
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
}> = ({ activePage, onNavigate }) => {
  const { t } = useTranslation('navigation');
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-slate-300">
            {t('researchTools')}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {RESEARCH_NAVIGATION.filter((item) => {
          const route = getRouteForPage(item.id);
          return !route?.devOnly || isDevBuild();
        }).map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${isActive
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700/60'
                }`}
            >
              {t(item.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ProductPageRouter: React.FC<ProductPageRouterProps> = ({
  state,
  activePage: routeActivePage,
  horoscope,
  dashaTimingViewModel,
  lifeAnalysisState,
  onNavigate,
  onOpenBirthForm,
  onRetry,
  onRetryDashaTiming,
  onSelectPeriod,
  params,
  onOpenProfile
}) => {
  const { t } = useTranslation('navigation');
  const { t: tAstrology } = useTranslation('astrology');
  const { planetName, signName, nakshatraName } = useAstrologyNames();
  const activePage = routeActivePage ?? state.activePage;
  const effectiveLifeAnalysisState: LifeAnalysisProductState =
    lifeAnalysisState ?? state.lifeAnalysisState ?? { status: 'LOADING' };

  const route = getRouteForPage(activePage);
  const guard = evaluateRouteGuard(route, {
    hasBirthDetails: Boolean(state.birthDetails)
  });
  if (route && !guard.allowed) {
    if (guard.blockedBy === 'NO_CHART') {
      return (
        <NoChartEmptyState
          onOpenBirthForm={onOpenBirthForm}
          subject={t(route.title)}
        />
      );
    }
    if (guard.blockedBy === 'DEV_ONLY') {
      return <RouteStatusPage kind="dev-only" onNavigate={onNavigate} />;
    }
    return null;
  }

  const lastVisitedPath = getLastVisitedPath();
  const lastVisitedRoute = lastVisitedPath ? matchRoute(lastVisitedPath) : undefined;
  const continuePage =
    lastVisitedRoute &&
    lastVisitedRoute.route.page !== 'home' &&
    lastVisitedRoute.route.page !== 'validator' &&
    !lastVisitedRoute.route.devOnly
      ? lastVisitedRoute.route.page
      : undefined;

  switch (activePage) {
    case 'home':
      return (
        <HomePage
          birthContext={buildBirthContext(state.birthDetails)}
          onNavigate={onNavigate}
          onOpenBirthForm={onOpenBirthForm}
          analysisStatus={state.productAnalysis.status}
          horoscope={horoscope}
          continuePage={continuePage}
        />
      );

    case 'overview':
      return (
        <OverviewPage
          analysis={state.productAnalysis?.analysis}
          status={state.productAnalysis?.status}
          errorMessage={state.productAnalysis?.error}
          onNavigate={onNavigate}
          onRetry={onRetry}
          horoscope={horoscope}
          lifeAnalysisState={effectiveLifeAnalysisState}
        />
      );

    case 'career':
      return (
        <CareerPage
          productAnalysisState={state.productAnalysis}
          onRetry={onRetry}
          onNavigate={onNavigate}
        />
      );

    case 'wealth':
      return (
        <WealthPage
          productAnalysisState={state.productAnalysis}
          onRetry={onRetry}
          onNavigate={onNavigate}
        />
      );

    case 'dasha':
      return (
        <DashaPage
          productAnalysisState={state.productAnalysis}
          selectionState={state.selectionState}
          dashaTimingProjectionError={state.dashaTimingProjectionError}
          dashaTimingProjectionState={state.dashaTimingProjectionState}
          dashaTimingViewModel={dashaTimingViewModel}
          onRetry={onRetry}
          onRetryDashaTiming={onRetryDashaTiming}
          onNavigate={onNavigate}
          onSelectPeriod={onSelectPeriod}
        />
      );

    case 'reasoning':
      return (
        <ReasoningPage
          productAnalysisState={state.productAnalysis}
          onRetry={onRetry}
          onNavigate={onNavigate}
        />
      );

    case 'workspace':
      return <ChartWorkspacePage onOpenProfile={onOpenProfile} />;

    case 'detailed':
      if (!horoscope) {
        return <LifeAnalysisLoading />;
      }
      return (
        <div className="space-y-6">
          <FullNatalReportView
            report={horoscope.fullNatalAnalysis}
            productAnalysis={state.productAnalysis.analysis}
            productAnalysisStatus={state.productAnalysis.status}
            productAnalysisError={state.productAnalysis.error}
            onRetryAnalysis={onRetry}
            onNavigateToDashaTiming={() => onNavigate('dasha')}
          />
        </div>
      );

    case 'horoscope': {
      if (!horoscope) {
        return <LifeAnalysisLoading />;
      }
      const exaltedPlanets = Object.values(horoscope.planetFacts).filter(
        (f) => f.dignity.status === DignityStatus.EXALTED
      );
      const combustPlanets = Object.values(horoscope.planetFacts).filter(
        (f) => f.state.condition !== 'NORMAL'
      );
      const vargottamaPlanets = getVargottamaPlanets(
        horoscope.rasiChart,
        horoscope.charts?.[ChartType.NAVAMSA]
      );
      return (
        <div className="space-y-6">
          {/* Quick Summary Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center space-x-3 shadow-md">
              <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono-code text-slate-400">{tAstrology('lagnaAscendant')}</span>
                <p className="text-sm font-bold font-serif-astro text-slate-100">
                  {horoscope.rasiChart.ascendantSign}
                </p>
                <span className="text-[11px] text-slate-400 font-mono-code">
                  {horoscope.rasiChart.ascendantLongitude.toFixed(2)}°
                </span>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center space-x-3 shadow-md">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono-code text-slate-400">{tAstrology('sunSign')}</span>
                <p className="text-sm font-bold font-serif-astro text-slate-100">
                  {signName(horoscope.planetFacts[Planet.SUN].sign)}
                </p>
                <span className="text-[11px] text-slate-400 font-mono-code">
                  {horoscope.planetFacts[Planet.SUN]?.nakshatraResult?.nakshatra
                    ? nakshatraName(horoscope.planetFacts[Planet.SUN].nakshatraResult.nakshatra)
                    : tAstrology('notAvailable')}
                </span>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center space-x-3 shadow-md">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono-code text-slate-400">{tAstrology('moonSignRasi')}</span>
                <p className="text-sm font-bold font-serif-astro text-slate-100">
                  {horoscope.planetFacts[Planet.MOON].sign}
                </p>
                <span className="text-[11px] text-slate-400 font-mono-code">
                  {horoscope.planetFacts[Planet.MOON]?.nakshatraResult
                    ? `${horoscope.planetFacts[Planet.MOON].nakshatraResult.nakshatra} (P${horoscope.planetFacts[Planet.MOON].nakshatraResult.padaNumber})`
                    : tAstrology('notAvailable')}
                </span>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center space-x-3 shadow-md">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono-code text-slate-400">{tAstrology('keyDignities')}</span>
                <p className="text-xs font-semibold text-slate-200">
                  {exaltedPlanets.length > 0 ? (
                    <span className="text-amber-300">
                      {tAstrology('exaltedPrefix')} {exaltedPlanets.map((p) => p.planet).join(', ')}
                    </span>
                  ) : (
                    <span className="text-slate-400">{tAstrology('noExaltedPlanets')}</span>
                  )}
                </p>
                <span className="text-[11px] text-slate-400 font-mono-code block">
                  {tAstrology('combustPlanets', { number: combustPlanets.length })}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Rasi Kundali Chart & Navamsa */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6">
              <KundaliChart
                chart={horoscope.rasiChart}
                title={tAstrology('rasiBirthChart')}
                subtitle={tAstrology('computedAyanamsa', { ayanamsa: state.birthDetails?.ayanamsa })}
                planetFacts={horoscope.planetFacts}
                vargottamaPlanets={vargottamaPlanets}
              />
            </div>
            <div className="lg:col-span-6">
              <KundaliChart
                chart={horoscope.charts[ChartType.NAVAMSA]}
                title={tAstrology('navamsaChart')}
                subtitle={tAstrology('navamsaSubtitle')}
                planetFacts={horoscope.planetFacts}
                vargottamaPlanets={vargottamaPlanets}
              />
            </div>
          </div>

          {/* Full Facts Table */}
          <PlanetFactsTable planetFacts={horoscope.planetFacts} />
        </div>
      );
    }

    case 'planets':
      if (!horoscope) {
        return <LifeAnalysisLoading />;
      }
      return (
        <div className="space-y-6">
          <PlanetFactsTable planetFacts={horoscope.planetFacts} />
        </div>
      );

    case 'transit':
      if (!horoscope) {
        return <LifeAnalysisLoading />;
      }
      return (
        <div className="space-y-6">
          <ResearchToolsPanel
            activePage={activePage}
            onNavigate={onNavigate}
          />
          <Suspense fallback={<ResearchChunkFallback />}>
            <GocharaTransitView horoscope={horoscope} />
          </Suspense>
        </div>
      );

    case 'divisional':
      if (!horoscope) {
        return <LifeAnalysisLoading />;
      }
      return (
        <div className="space-y-6">
          <ResearchToolsPanel
            activePage={activePage}
            onNavigate={onNavigate}
          />
          <Suspense fallback={<ResearchChunkFallback />}>
            <DivisionalChartsView horoscope={horoscope} selectedVarga={params?.varga} />
          </Suspense>
        </div>
      );

    case 'nakshatras':
      return (
        <div className="space-y-6">
          <ResearchToolsPanel
            activePage={activePage}
            onNavigate={onNavigate}
          />
          <Suspense fallback={<ResearchChunkFallback />}>
            <NakshatraExplorer />
          </Suspense>
        </div>
      );

    case 'relationships':
      return (
        <div className="space-y-6">
          <ResearchToolsPanel
            activePage={activePage}
            onNavigate={onNavigate}
          />
          <Suspense fallback={<ResearchChunkFallback />}>
            <RelationshipMatrix />
          </Suspense>
        </div>
      );

    case 'validator':
      return (
        <div className="space-y-6">
          <ResearchToolsPanel
            activePage={activePage}
            onNavigate={onNavigate}
          />
          <ResearchLabHub onNavigate={onNavigate}>
            <Suspense fallback={<ResearchChunkFallback />}>
              <EngineValidator />
            </Suspense>
          </ResearchLabHub>
        </div>
      );

    case 'notfound':
      return <RouteStatusPage kind="not-found" onNavigate={onNavigate} />;

    default:
      return (
        <LifeAnalysisPage
          state={effectiveLifeAnalysisState}
          onRetry={onRetry}
          onNavigateToDashaTiming={() => onNavigate('dasha')}
        />
      );
  }
};
