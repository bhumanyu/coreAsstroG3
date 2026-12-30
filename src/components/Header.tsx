import React, { useMemo } from 'react';
import { Compass, Sparkles, Calendar, MapPin } from 'lucide-react';
import type { AppPage } from '../app/navigation/navigationTypes';
import type { BirthDetails } from '../types';
import type { AppTab } from '../types/appTabs';
import { BirthContext, buildBirthContext } from '../app/birthContext';
import { ThemeToggle } from './ui/ThemeToggle';
import { LanguageSwitcher } from './language/LanguageSwitcher';
import { useTranslation } from 'react-i18next';

export type { BirthContext };

export interface HeaderProps {
  /** @deprecated Navigation is owned by the app shell (sidebar/drawer/breadcrumbs). */
  activePage?: AppPage;
  /** @deprecated Navigation is owned by the app shell (sidebar/drawer/breadcrumbs). */
  onNavigate?: (page: AppPage) => void;
  birthContext?: BirthContext;
  onOpenBirthForm?: () => void;
  birthDetails?: BirthDetails;
  /** @deprecated Legacy tab compatibility; unused by the shell header. */
  activeTab?: AppTab;
  /** @deprecated Legacy tab compatibility; unused by the shell header. */
  setActiveTab?: (tab: AppTab) => void;
  /** Optional leading control (e.g. the mobile navigation drawer toggle). */
  leading?: React.ReactNode;
}

export const Brand: React.FC<{ onNavigate?: (page: AppPage) => void }> = ({ onNavigate }) => {
  const { t } = useTranslation('common');
  const content = <>
    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 p-0.5 shadow-lg shadow-indigo-500/25">
      <div className="w-full h-full bg-ca-bg light:bg-ca-surface rounded-[10px] flex items-center justify-center">
        <Compass className="w-5 h-5 text-ca-primary" aria-hidden="true" />
      </div>
    </div>
    <div>
      <h1 className="text-xl font-bold tracking-wide font-serif-astro text-ca-text ">CoreAstro</h1>
      <p className="text-xs text-ca-text-muted ">{t('brandDescriptor')}</p>
    </div>
  </>;
  const className = 'flex items-center space-x-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary';
  if (!onNavigate) return <div className={className}>{content}</div>;
  return (
    <button type="button" onClick={() => onNavigate('home')} aria-label={t('appName')} className={className}>
      {content}
    </button>
  );
};

export interface BirthContextButtonProps {
  birthContext?: BirthContext;
  birthDetails?: BirthDetails;
  onOpenBirthForm?: () => void;
}

export const BirthContextButton: React.FC<BirthContextButtonProps> = ({ birthContext, birthDetails, onOpenBirthForm }) => {
  const { t: tSettings } = useTranslation('settings');
  const { t: tCommon } = useTranslation('common');
  return (
    <button
      type="button"
      data-testid="birth-context"
      data-chart-name={birthDetails?.name ?? birthContext?.name ?? ''}
      data-place-of-birth={birthDetails?.placeOfBirth ?? birthContext?.placeOfBirth ?? ''}
      data-birth-date-time={birthDetails?.dateTimeStr}
      data-birth-time-zone={birthDetails?.timeZone}
      data-latitude={birthDetails?.latitude}
      data-longitude={birthDetails?.longitude}
      data-ayanamsa={birthDetails?.ayanamsa ?? birthContext?.ayanamsa}
      onClick={onOpenBirthForm}
      className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-ca-border/80 bg-ca-surface-raised/80 px-3 py-1.5 text-xs text-ca-text-muted shadow-sm transition-all hover:border-ca-primary/50 hover:bg-ca-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary light:border-ca-border light:bg-ca-surface-raised "
      title={tSettings('editBirthDetails')}>
      <Calendar className="w-3.5 h-3.5 text-ca-primary shrink-0" aria-hidden="true" />
      <span className="font-medium text-ca-text ">{birthContext?.name || tCommon('birthChart')}</span>
      {birthContext?.placeOfBirth && <><span className="text-ca-text-muted" aria-hidden="true">•</span><span className="text-emerald-400 flex items-center gap-1 font-medium"><MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />{birthContext.placeOfBirth}</span></>}
      {birthContext?.formattedDate && <><span className="text-ca-text-muted" aria-hidden="true">•</span><span className="font-mono-code text-ca-text-muted">{birthContext.formattedDate} {birthContext.zoneLabel}</span></>}
      {birthContext?.ayanamsa && <><span className="text-ca-text-muted" aria-hidden="true">•</span><span className="text-purple-400 font-semibold">{birthContext.ayanamsa}</span></>}
    </button>
  );
};

export const Header: React.FC<HeaderProps> = ({ birthContext: propBirthContext, onOpenBirthForm, birthDetails, leading, onNavigate }) => {
  const { t: tSettings } = useTranslation('settings');
  const resolvedBirthContext: BirthContext | undefined = useMemo(() => {
    if (propBirthContext) return propBirthContext;
    if (!birthDetails) return undefined;
    return buildBirthContext(birthDetails);
  }, [propBirthContext, birthDetails]);
  const birthDetailsLabel = resolvedBirthContext ? tSettings('editBirthDetails') : tSettings('enterBirthDetails');

  return <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)] backdrop-blur-xl bg-ca-bg/85 light:bg-ca-surface/90 border-b border-ca-primary/15 light:border-ca-border/90 shadow-sm transition-colors duration-200">
    <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {leading}
          <Brand onNavigate={onNavigate} />
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-2 sm:gap-2.5">
        {resolvedBirthContext && <BirthContextButton birthContext={resolvedBirthContext} birthDetails={birthDetails} onOpenBirthForm={onOpenBirthForm} />}
        <LanguageSwitcher className="hidden lg:inline-flex" />
        <div className="hidden lg:block"><ThemeToggle /></div>
        {onOpenBirthForm && <button type="button" onClick={onOpenBirthForm} className="flex shrink-0 items-center space-x-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-medium text-xs px-3.5 py-2 rounded-xl transition-all shadow-md shadow-indigo-600/25 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"><Sparkles className="w-3.5 h-3.5" aria-hidden="true" /><span>{birthDetailsLabel}</span></button>}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-2 lg:hidden">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
    </div>
  </header>;
};
