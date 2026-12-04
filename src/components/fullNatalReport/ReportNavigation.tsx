import React from 'react';
import { useTranslation } from 'react-i18next';
import { REPORT_NAVIGATION, ReportSectionId } from './reportUtils';

const navigationLabelKeys: Record<ReportSectionId, string> = {
  'birth-information': 'fullNatal.navigation.birthInformation',
  methodology: 'fullNatal.navigation.methodology',
  'executive-summary': 'fullNatal.navigation.executiveSummary',
  ascendant: 'fullNatal.navigation.ascendant',
  planets: 'fullNatal.navigation.planets',
  houses: 'fullNatal.navigation.houses',
  'functional-roles': 'fullNatal.navigation.functionalRoles',
  yogas: 'fullNatal.navigation.yogas',
  'planetary-strength': 'fullNatal.navigation.planetaryStrength',
  d9: 'fullNatal.navigation.d9',
  d10: 'fullNatal.navigation.d10',
  vimshottari: 'fullNatal.navigation.vimshottari',
  'current-dasha': 'fullNatal.navigation.currentDasha',
  'current-transit': 'fullNatal.navigation.currentTransit',
  'life-themes': 'fullNatal.navigation.lifeThemes',
  'major-life-periods': 'fullNatal.navigation.majorLifePeriods',
  'overall-synthesis': 'fullNatal.navigation.overallSynthesis'
};

interface ReportNavigationProps {
  readonly activeSectionId: string;
}

export const ReportNavigation: React.FC<ReportNavigationProps> = ({ activeSectionId }) => {
  const { t } = useTranslation('reports');
  return (
    <nav
      aria-label={t('fullNatal.navigationAria')}
      className="print-hidden lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto space-y-1 bg-ca-surface/90 border border-ca-border rounded-2xl p-3 shadow-xl backdrop-blur-md"
    >
      <div className="hidden lg:block px-3 py-2 text-xs font-mono-code font-bold uppercase tracking-wider text-ca-primary border-b border-ca-border mb-2">
        {t('fullNatal.navigationCount', { count: REPORT_NAVIGATION.length })}
      </div>

      {/* Desktop List */}
      <div className="hidden lg:flex lg:flex-col space-y-0.5">
        {REPORT_NAVIGATION.map((item) => {
          const isActive = activeSectionId === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-ca-primary ${
                isActive
                  ? 'bg-ca-primary text-white font-semibold shadow-md shadow-indigo-600/30'
                  : 'text-ca-text-muted hover:text-ca-text hover:bg-ca-surface-raised/60'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center font-mono-code text-[10px] shrink-0 ${
                  isActive ? 'bg-ca-primary-soft text-white' : 'bg-ca-surface-raised text-ca-text-muted'
                }`}
              >
                {item.number}
              </span>
              <span className="truncate">{t(navigationLabelKeys[item.id])}</span>
            </a>
          );
        })}
      </div>

      {/* Mobile Horizontal Bar */}
      <div className="lg:hidden flex overflow-x-auto gap-2 no-scrollbar py-1 px-1">
        {REPORT_NAVIGATION.map((item) => {
          const isActive = activeSectionId === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all focus:outline-none focus:ring-2 focus:ring-ca-primary shrink-0 ${
                isActive
                  ? 'bg-ca-primary text-white font-semibold'
                  : 'bg-ca-surface-raised/80 text-ca-text-muted hover:bg-ca-surface-raised'
              }`}
            >
              <span className="font-mono-code text-[10px] opacity-80">{item.number}.</span>
              <span>{t(navigationLabelKeys[item.id])}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
};
