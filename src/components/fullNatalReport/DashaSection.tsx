import React from 'react';
import { useTranslation } from 'react-i18next';
import { VimshottariSection } from '../../types';
import { DashaMahadashaInterpretation } from '../../engine/dashaInterpretation/dashaInterpretationTypes';
import { EmptyState } from './EmptyState';
import { PartialStateNotice } from './PartialStateNotice';
import { formatPlanetName } from './reportUtils';
import { Calendar, Clock, Anchor } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

interface DashaSectionProps {
  readonly section: VimshottariSection;
}

export const DashaSection: React.FC<DashaSectionProps> = ({ section }) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  if (section.status === 'UNAVAILABLE' || !section.mahadashas || section.mahadashas.length === 0) {
    return <EmptyState title={t('fullNatal.components.dasha.unavailableTitle')} message={t('fullNatal.components.dasha.unavailableMessage')} />;
  }

  return (
    <div className="space-y-4">
      {section.status === 'PARTIAL' && <PartialStateNotice message={t('fullNatal.components.partial.dasha')} />}

      {/* Anchor & Meta */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {section.birthAnchor && (
          <div className="bg-ca-bg/60 p-3.5 rounded-xl border border-ca-border space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted flex items-center gap-1">
              <Anchor className="w-3.5 h-3.5 text-ca-primary" /> {t('fullNatal.components.dasha.birthAnchor')}
            </span>
            <p className="text-xs font-mono-code text-ca-text">
              {t('fullNatal.components.dasha.nakshatra')} <span className="font-bold text-ca-primary">{section.birthAnchor.nakshatra}</span> | {t('fullNatal.components.dasha.lord')} <span className="font-bold text-purple-300">{formatPlanetName(section.birthAnchor.nakshatraLord)}</span>
            </p>
          </div>
        )}
        {section.confidence && (
          <div className="bg-ca-bg/60 p-3.5 rounded-xl border border-ca-border space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-purple-400" /> {t('fullNatal.components.dasha.timelineConfidence')}
            </span>
            <p className="text-xs font-mono-code font-bold text-ca-primary">
              {enumLabel(tEnum, 'productConfidence', section.confidence)}
            </p>
          </div>
        )}
      </div>

      {/* Responsive Mahadasha Timeline */}
      <div className="space-y-3">
        <h4 className="text-xs font-mono-code font-bold uppercase text-ca-text-muted flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-ca-primary" /> {t('fullNatal.components.dasha.sequence', { count: section.mahadashas.length })}
        </h4>

        {/* Desktop Timeline */}
        <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 gap-3">
          {section.mahadashas.map((m: DashaMahadashaInterpretation, idx: number) => (
            <div key={`${m.planet}-${m.start}-${m.end}`} className="bg-ca-bg/70 border border-ca-border rounded-xl p-3 space-y-1.5 hover:border-ca-primary/50 transition-colors font-mono-code text-xs">
              <div className="flex items-center justify-between pb-1 border-b border-ca-border/80">
                <span className="font-bold text-ca-primary font-serif-astro text-sm">
                  {formatPlanetName(m.planet)}
                </span>
                <span className="text-[10px] text-ca-text-muted">#{idx + 1}</span>
              </div>
              <div className="space-y-0.5 text-[11px] text-ca-text-muted">
                <div className="flex justify-between">
                  <span className="text-ca-text-muted">{t('fullNatal.components.dasha.start')}</span>
                  <span>{m.start}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ca-text-muted">{t('fullNatal.components.dasha.end')}</span>
                  <span>{m.end}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Vertical Cards */}
        <div className="md:hidden space-y-2">
          {section.mahadashas.map((m: DashaMahadashaInterpretation, idx: number) => (
            <div key={`${m.planet}-${m.start}-${m.end}`} className="bg-ca-bg/70 border border-ca-border rounded-xl p-3 flex items-center justify-between gap-2 font-mono-code text-xs">
              <div>
                <span className="font-bold text-ca-primary font-serif-astro text-sm block">
                  {formatPlanetName(m.planet)}
                </span>
                <span className="text-[11px] text-ca-text-muted">
                  {m.start} — {m.end}
                </span>
              </div>
              <span className="text-[10px] text-ca-text-muted bg-ca-surface px-2 py-1 rounded border border-ca-border">
                #{idx + 1}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
