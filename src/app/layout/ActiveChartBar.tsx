import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, MapPin, Sparkles, Star, User, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BirthDetails, Horoscope } from '../../types';
import { Planet } from '../../types';
import type { BirthContext } from '../birthContext';
import { ChartProfileManager } from '../../features/chart-profiles/ChartProfileManager';
import { ChartProfileService } from '../../features/chart-profiles/chartProfileService';
import { useActiveChart } from '../context/ActiveChartContext';

export interface ActiveChartBarProps {
  readonly birthContext?: BirthContext;
  readonly birthDetails?: BirthDetails;
  readonly horoscope?: Horoscope;
  readonly onRestoreBirthDetails: (birthDetails: BirthDetails, profileId?: string) => void;
  readonly onOpenBirthForm: () => void;
  readonly service?: ChartProfileService;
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

export const ActiveChartBar: React.FC<ActiveChartBarProps> = ({
  birthContext,
  birthDetails,
  horoscope,
  onRestoreBirthDetails,
  onOpenBirthForm,
  service: suppliedService
}) => {
  const { t } = useTranslation('settings');
  const { t: tCommon } = useTranslation('common');
  const { t: tProfiles } = useTranslation('profiles');
  const activeChart = useActiveChart();
  const service = useMemo(() => suppliedService ?? new ChartProfileService(), [suppliedService]);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!switcherOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(event.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSwitcherOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [switcherOpen]);

  // Every profile-driven chart switch goes through ActiveChartContext's
  // activateProfile so the persisted active marker and the displayed chart
  // can never diverge.
  const handleRestore = useCallback((details: BirthDetails, profileId?: string) => {
    if (profileId && activeChart) {
      void activeChart.activateProfile(profileId);
      setSwitcherOpen(false);
      return;
    }
    if (profileId) {
      service.setActiveProfile(profileId);
    }
    if (!sameBirthDetails(details, birthDetails)) {
      onRestoreBirthDetails(details, profileId);
    }
    setSwitcherOpen(false);
  }, [activeChart, birthDetails, onRestoreBirthDetails, service]);

  const lagna = horoscope?.rasiChart.ascendantSign;
  const moonSign = horoscope?.planetFacts?.[Planet.MOON]?.sign;

  return (
    <div className="sticky top-16 z-30 w-full px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
      <div className="rounded-xl border border-ca-border/70 bg-ca-surface/85 px-4 py-2.5 shadow-sm backdrop-blur">
        {!birthDetails ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-ca-text-muted">
              <Sparkles className="h-4 w-4 text-ca-primary" aria-hidden="true" />
              <span>{t('chartBar.emptyMessage')}</span>
            </div>
            <button
              type="button"
              onClick={onOpenBirthForm}
              className="rounded-lg bg-ca-primary px-3.5 py-1.5 text-xs font-medium text-ca-bg transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
            >
              {t('chartBar.enterBirthDetails')}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <User className="h-4 w-4 shrink-0 text-ca-primary" aria-hidden="true" />
              <span className="truncate text-sm font-semibold text-ca-text">
                {birthContext?.name || birthDetails.name || t('chartBar.unnamedChart')}
              </span>
            </div>
            {birthContext?.placeOfBirth && (
              <span className="inline-flex items-center gap-1 text-xs text-ca-text-muted">
                <MapPin className="h-3 w-3" aria-hidden="true" />{birthContext.placeOfBirth}
              </span>
            )}
            {birthContext?.formattedDate && (
              <span className="inline-flex items-center gap-1 text-xs text-ca-text-muted">
                <CalendarDays className="h-3 w-3" aria-hidden="true" />{birthContext.formattedDate}
              </span>
            )}
            {lagna && (
              <span className="inline-flex items-center gap-1 text-xs text-ca-text-muted">
                <Star className="h-3 w-3" aria-hidden="true" />{t('chartBar.lagna')}: {lagna}
              </span>
            )}
            {moonSign && (
              <span className="inline-flex items-center gap-1 text-xs text-ca-text-muted">
                <Star className="h-3 w-3" aria-hidden="true" />{t('chartBar.moon')}: {moonSign}
              </span>
            )}
            <div ref={switcherRef} className="relative ml-auto">
              <button
                type="button"
                onClick={() => setSwitcherOpen((prev) => !prev)}
                aria-expanded={switcherOpen}
                aria-haspopup="dialog"
                className="inline-flex items-center gap-1.5 rounded-lg border border-ca-border bg-ca-surface-raised px-3 py-1.5 text-xs font-medium text-ca-text transition-colors hover:bg-ca-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
              >
                {t('chartBar.switchChart')}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${switcherOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {switcherOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-[min(32rem,90vw)] max-h-[70vh] overflow-y-auto rounded-xl border border-ca-border bg-ca-surface p-4 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-ca-text">{t('chartBar.switchChart')}</h2>
                    <button
                      type="button"
                      onClick={() => setSwitcherOpen(false)}
                      aria-label={tCommon('close')}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-ca-text-muted transition-colors hover:bg-ca-surface-raised hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <ChartProfileManager
                    currentBirthDetails={birthDetails}
                    onRestoreBirthDetails={handleRestore}
                    onActiveProfileChanged={activeChart?.refreshActiveProfile}
                    service={service}
                  />
                </div>
              )}
            </div>
          </div>
        )}
        {activeChart?.profileError && (
          <p role="alert" className="mt-2 text-xs text-ca-danger">
            {tProfiles(`errors.${activeChart.profileError}`, { defaultValue: activeChart.profileError })}
          </p>
        )}
      </div>
      </div>
    </div>
  );
};
