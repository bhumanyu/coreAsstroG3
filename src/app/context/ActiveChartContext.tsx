import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import type { BirthDetails, Horoscope } from '../../types';
import type { AppPage } from '../navigation/navigationTypes';
import type { RouteParams } from '../routing/routes';
import type { AppState, ProductAnalysisState } from '../AppState';
import {
  ChartProfileService,
  type ChartProfileOperationError
} from '../../features/chart-profiles/chartProfileService';

export type SaveBirthDetailsOrigin = 'create' | 'edit' | 'analyze';

export type ActivateProfileResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: ChartProfileOperationError };

/**
 * Single authoritative owner of the active chart: which profile is active,
 * which birth details are loaded, the resulting horoscope, and the
 * calculation status. Every chart-switch path must go through
 * `activateProfile` so persisted state and the rendered chart never diverge.
 */
export interface ActiveChartContextValue {
  readonly activeProfileId: string | null;
  readonly birthDetails?: BirthDetails;
  readonly horoscope?: Horoscope;
  readonly analysisStatus: ProductAnalysisState['status'];
  /** Stable identity of the currently displayed chart inputs. */
  readonly chartIdentity: string;
  /** Last profile-store failure (e.g. migration CORRUPT/QUOTA), if any. */
  readonly profileError: ChartProfileOperationError | null;
  /**
   * Validates the profile, persists it as active, loads its birth details,
   * and triggers recalculation. On recalculation failure the profile stays
   * active and the existing ERROR analysis state is shown.
   */
  readonly activateProfile: (profileId: string) => Promise<ActivateProfileResult>;
  /** Loads arbitrary birth details (form save, share link, export import). */
  readonly applyBirthDetails: (details: BirthDetails, origin?: SaveBirthDetailsOrigin) => void;
  readonly retryAnalysis: () => void;
  /** Re-reads the active profile marker from the profile store. */
  readonly refreshActiveProfile: () => void;
}

const ActiveChartContext = createContext<ActiveChartContextValue | undefined>(undefined);

export function useActiveChart(): ActiveChartContextValue | undefined {
  return useContext(ActiveChartContext);
}

export interface ActiveChartProviderProps {
  readonly state: AppState;
  readonly setState: Dispatch<SetStateAction<AppState>>;
  readonly analyze: (birthDetails: BirthDetails) => Promise<void>;
  readonly navigatePage: (page: AppPage, params?: RouteParams) => void;
  readonly profileService?: ChartProfileService;
  readonly children: React.ReactNode;
}

function sameBirthDetails(a: BirthDetails | undefined, b: BirthDetails | undefined): boolean {
  if (!a || !b) return a === b;
  return a.name === b.name
    && a.placeOfBirth === b.placeOfBirth
    && a.dateTimeStr === b.dateTimeStr
    && a.timeZone === b.timeZone
    && a.latitude === b.latitude
    && a.longitude === b.longitude
    && a.ayanamsa === b.ayanamsa;
}

const LOADING_ANALYSIS_RESET = {
  productAnalysis: { status: 'LOADING' } as const,
  lifeAnalysisState: { status: 'LOADING' } as const,
  horoscope: undefined,
  selectionState: { status: 'IDLE' } as const,
  dashaTimingViewModel: undefined,
  dashaTimingProjectionError: undefined,
  dashaTimingProjectionState: { status: 'IDLE' } as const
};

export const ActiveChartProvider: React.FC<ActiveChartProviderProps> = ({
  state,
  setState,
  analyze,
  navigatePage,
  profileService,
  children
}) => {
  const { t } = useTranslation('errors');
  const service = useMemo(() => profileService ?? new ChartProfileService(), [profileService]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() => {
    const result = service.getActiveProfile();
    return result.ok ? result.value?.id ?? null : null;
  });
  const [profileError, setProfileError] = useState<ChartProfileOperationError | null>(null);

  const runAnalysisSafely = useCallback(async (birthDetails: BirthDetails) => {
    try {
      await analyze(birthDetails);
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
  }, [analyze, setState, t]);

  useEffect(() => {
    if (state.birthDetails) {
      void runAnalysisSafely(state.birthDetails);
    }
  }, [runAnalysisSafely, state.birthDetails]);

  const retryAnalysis = useCallback(() => {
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
      navigatePage('overview');
    } else if (status === 'ERROR') {
      pendingAnalysisNavigation.current = null;
    }
  }, [state.productAnalysis.status, navigatePage]);

  const applyBirthDetails = useCallback((newDetails: BirthDetails, origin: SaveBirthDetailsOrigin = 'edit') => {
    pendingAnalysisNavigation.current = origin === 'edit' ? null : origin;
    // The displayed chart now diverges from any saved profile, so the
    // persisted active marker must be cleared to keep storage consistent.
    if (activeProfileId !== null) {
      const cleared = service.setActiveProfile(null);
      if (cleared.ok) {
        setActiveProfileId(null);
      } else {
        setProfileError(cleared.error);
      }
    }
    setState((prev) => ({
      ...prev,
      birthDetails: newDetails,
      isBirthFormOpen: false,
      ...LOADING_ANALYSIS_RESET
    }));
  }, [activeProfileId, service, setState]);

  const activateProfile = useCallback(async (profileId: string): Promise<ActivateProfileResult> => {
    // (a) Validate the profile and load its birth details.
    const restored = service.restoreProfile(profileId);
    if (!restored.ok) {
      setProfileError(restored.error);
      return { ok: false, error: restored.error };
    }
    // (b) Persist the active marker only after the birth-details load succeeds,
    // so storage can never point at a chart the UI failed to load.
    const activated = service.setActiveProfile(profileId);
    if (!activated.ok) {
      setProfileError(activated.error);
      return { ok: false, error: activated.error };
    }
    setActiveProfileId(profileId);
    setProfileError(null);
    // (c)+(d) Load birth details into state; the analysis effect above
    // triggers recalculation. On failure the ERROR state is shown while the
    // profile remains active.
    const details = restored.value;
    setState((prev) => {
      if (sameBirthDetails(prev.birthDetails, details)) return prev;
      return {
        ...prev,
        birthDetails: details,
        isBirthFormOpen: false,
        ...LOADING_ANALYSIS_RESET
      };
    });
    return { ok: true };
  }, [service, setState]);

  const refreshActiveProfile = useCallback(() => {
    const result = service.getActiveProfile();
    if (result.ok) {
      setActiveProfileId(result.value?.id ?? null);
      setProfileError(null);
    } else {
      setProfileError(result.error);
    }
  }, [service]);

  // Session restore: on launch, activate the persisted profile once. Genuine
  // store failures (e.g. failed legacy migration) surface via profileError.
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const result = service.getActiveProfile();
    if (!result.ok) {
      setProfileError(result.error);
      return;
    }
    const profile = result.value;
    if (!profile) return;
    setActiveProfileId(profile.id);
    void activateProfile(profile.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service]);

  const chartIdentity = useMemo(() => {
    const details = state.birthDetails;
    if (!details) return 'none';
    return [
      details.name ?? '',
      details.placeOfBirth ?? '',
      details.dateTimeStr,
      details.timeZone,
      details.latitude,
      details.longitude,
      details.ayanamsa
    ].join('|');
  }, [state.birthDetails]);

  const value = useMemo<ActiveChartContextValue>(() => ({
    activeProfileId,
    birthDetails: state.birthDetails,
    horoscope: state.horoscope,
    analysisStatus: state.productAnalysis.status,
    chartIdentity,
    profileError,
    activateProfile,
    applyBirthDetails,
    retryAnalysis,
    refreshActiveProfile
  }), [
    activeProfileId,
    state.birthDetails,
    state.horoscope,
    state.productAnalysis.status,
    chartIdentity,
    profileError,
    activateProfile,
    applyBirthDetails,
    retryAnalysis,
    refreshActiveProfile
  ]);

  return <ActiveChartContext.Provider value={value}>{children}</ActiveChartContext.Provider>;
};
