import React from 'react';
import { useTranslation } from 'react-i18next';
import { YogaCard } from './YogaCard';
import { EmptyState } from './EmptyState';
import { PartialStateNotice } from './PartialStateNotice';

interface YogaSectionProps {
  readonly section: any;
}

export const YogaSection: React.FC<YogaSectionProps> = ({ section }) => {
  const { t } = useTranslation('reports');
  if (section.status === 'UNAVAILABLE') {
    return <EmptyState title={t('fullNatal.components.yogas.unavailableTitle')} message={t('fullNatal.components.yogas.unavailableMessage')} />;
  }

  const detectedCount = section.detected?.length || 0;
  const strongCount = section.strong?.length || 0;
  const weakenedCount = section.weakened?.length || 0;
  const cancelledCount = section.cancelled?.length || 0;
  const neutralCount = section.neutral?.length || 0;

  const allYogas = section.detected || [];

  return (
    <div className="space-y-4">
      {section.status === 'PARTIAL' && <PartialStateNotice message={t('fullNatal.components.partial.yogas')} />}

      {/* Summary Counts Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
        <div className="bg-ca-bg/60 p-3 rounded-xl border border-ca-border">
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.yogas.status.detected')}</span>
          <span className="text-base font-mono-code font-bold text-ca-text">{detectedCount}</span>
        </div>
        <div className="bg-ca-bg/60 p-3 rounded-xl border border-emerald-500/30">
          <span className="text-[10px] font-mono-code uppercase text-emerald-400">{t('fullNatal.components.yogas.status.strong')}</span>
          <span className="text-base font-mono-code font-bold text-emerald-300">{strongCount}</span>
        </div>
        <div className="bg-ca-bg/60 p-3 rounded-xl border border-amber-500/30">
          <span className="text-[10px] font-mono-code uppercase text-amber-400">{t('fullNatal.components.yogas.status.weakened')}</span>
          <span className="text-base font-mono-code font-bold text-amber-300">{weakenedCount}</span>
        </div>
        <div className="bg-ca-bg/60 p-3 rounded-xl border border-rose-500/30">
          <span className="text-[10px] font-mono-code uppercase text-rose-400">{t('fullNatal.components.yogas.status.cancelled')}</span>
          <span className="text-base font-mono-code font-bold text-rose-300">{cancelledCount}</span>
        </div>
        <div className="bg-ca-bg/60 p-3 rounded-xl border border-ca-border">
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted">{t('fullNatal.components.yogas.status.neutral')}</span>
          <span className="text-base font-mono-code font-bold text-ca-text-muted">{neutralCount}</span>
        </div>
      </div>

      {/* Yogas Grid */}
      {allYogas.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {allYogas.map((yoga: any, idx: number) => (
            <YogaCard key={`${yoga.type}-${idx}`} yoga={yoga} />
          ))}
        </div>
      ) : (
        <EmptyState title={t('fullNatal.components.yogas.noYogasTitle')} message={t('fullNatal.components.yogas.noYogasMessage')} />
      )}
    </div>
  );
};
