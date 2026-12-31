import React from 'react';
import { useTranslation } from 'react-i18next';
import { Target } from 'lucide-react';
import type {
  CareerTimingProduct,
  CareerDashaProductProjection,
  CareerDashaTimingProjectionState,
  WealthTimingProduct,
  DashaCareerHierarchySynthesis,
  DashaWealthHierarchySynthesis
} from '../../product/dasha-timing/dashaTimingTypes';
import { CareerTimingCard } from './CareerTimingCard';
import { WealthTimingCard } from './WealthTimingCard';

export interface DashaDomainActivationProps {
  readonly career?: CareerTimingProduct;
  readonly wealth?: WealthTimingProduct;
  readonly canonicalCareerDasha?: CareerDashaProductProjection;
  readonly careerDashaState?: CareerDashaTimingProjectionState;
  readonly careerHierarchy?: DashaCareerHierarchySynthesis;
  readonly wealthHierarchy?: DashaWealthHierarchySynthesis;
  readonly onOpenCanonicalEvidence?: (level: 'ALL' | 'MD' | 'AD' | 'PD') => void;
  readonly onOpenEvidence?: (evidenceIds: readonly string[]) => void;
}

export const DashaDomainActivation: React.FC<DashaDomainActivationProps> = ({
  career,
  wealth,
  careerHierarchy,
  canonicalCareerDasha,
  careerDashaState,
  wealthHierarchy,
  onOpenEvidence,
  onOpenCanonicalEvidence
}) => {
  const { t } = useTranslation('dasha');
  return (
    <section aria-labelledby="domain-timing-heading" className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Target className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 id="domain-timing-heading" className="text-base sm:text-lg font-semibold text-slate-100">
              {t('sections.domainActivation.title')}
            </h2>
            <p className="text-xs text-slate-400">
              {t('sections.domainActivation.description')}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CareerTimingCard
          timing={career}
          hierarchy={canonicalCareerDasha ? undefined : careerHierarchy}
          canonical={canonicalCareerDasha}
          projectionState={careerDashaState}
          onOpenCanonicalEvidence={onOpenCanonicalEvidence}
          onOpenEvidence={onOpenEvidence}
        />
        <WealthTimingCard
          timing={wealth}
          hierarchy={wealthHierarchy}
          onOpenEvidence={onOpenEvidence}
        />
      </div>
    </section>
  );
};
