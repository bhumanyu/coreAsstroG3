import React from 'react';
import { useTranslation } from 'react-i18next';
import { CurrentTransitSection as CurrentTransitSectionType } from '../../types';
import { EmptyState } from './EmptyState';
import { PartialStateNotice } from './PartialStateNotice';

interface CurrentTransitSectionProps {
  readonly section: CurrentTransitSectionType;
}

export const CurrentTransitSection: React.FC<CurrentTransitSectionProps> = ({ section }) => {
  const { t } = useTranslation('reports');
  if (section.status === 'UNAVAILABLE') {
    return (
      <EmptyState
        title={t('fullNatal.components.currentTransit.unavailableTitle')}
        message={section.reason || t('fullNatal.components.currentTransit.unavailableMessage')}
      />
    );
  }

  return (
    <div className="space-y-3">
      {section.status === 'PARTIAL' && <PartialStateNotice message={t('fullNatal.components.partial.transit')} />}
      <div className="bg-ca-bg/60 p-4 rounded-xl border border-ca-border text-xs text-ca-text-muted leading-relaxed font-mono-code">
        {section.reason}
      </div>
    </div>
  );
};
