import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningVargaViewModel } from '../../product/analysis/reasoningViewModel';
import { getVargaRelationshipBadgeClass } from './reasoningFormat';
import { Layers, CheckCircle2, AlertCircle, Briefcase, Coins } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface ReasoningDivisionalComparisonProps {
  readonly d10?: ReasoningVargaViewModel;
  readonly d2?: ReasoningVargaViewModel;
}

export const ReasoningDivisionalComparison: React.FC<ReasoningDivisionalComparisonProps> = ({
  d10,
  d2
}) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  void d2; // Incoming D2 declarations are ignored while the validation gate is closed.
  const d10Rel = d10?.relationship ?? 'UNAVAILABLE';
  const isD10Available = d10Rel !== 'UNAVAILABLE';
  const d10BadgeClass = getVargaRelationshipBadgeClass(d10Rel);

  const d2Rel = 'UNAVAILABLE';
  const isD2Available = false;
  const d2Statement = t('reasoning.detail.d2Unavailable');
  const d2BadgeClass = getVargaRelationshipBadgeClass(d2Rel);

  return (
    <section
      id="section-divisional-confirmation"
      aria-label={t('reasoning.detail.divisionalAria')}
      className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('reasoning.detail.divisionalTitle')}</h2>
            <p className="text-xs text-ca-text-muted">
              {t('reasoning.detail.divisionalDescription')}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
          {t('reasoning.detail.harmonicAlignment')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Career D10 Cell */}
        <div
          id="divisional-cell-d10"
          className="bg-ca-bg/40 border border-ca-border/80 rounded-xl p-5 space-y-3.5 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-ca-border/60">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-ca-primary" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-ca-text">
                    {t('reasoning.detail.d10Title')}
                  </h3>
                  <span className="text-[11px] font-mono-code text-ca-text-muted block">
                    {t('reasoning.detail.careerConcordance')}
                  </span>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${d10BadgeClass}`}
              >
                {enumLabel(tEnum, 'divisionalRelationship', d10Rel)}
              </span>
            </div>

            {isD10Available ? (
              <div className="space-y-2.5">
                {d10?.statement ? (
                  <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
                    {d10.statement}
                  </p>
                ) : (
                  <p className="text-xs text-ca-text-muted italic">
                    {t('reasoning.detail.d10NoStatement')}
                  </p>
                )}
                <div className="flex items-center gap-2 text-[11px] text-ca-text-muted bg-ca-surface/60 p-2.5 rounded-lg border border-ca-border/60">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" aria-hidden="true" />
                  <span>
                    {t('reasoning.detail.d10Evaluated')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-surface/60 p-3 rounded-lg border border-ca-border/60">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>
                  {d10?.statement || t('reasoning.detail.d10Unavailable')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Wealth D2 Cell */}
        <div
          id="divisional-cell-d2"
          className="bg-ca-bg/40 border border-ca-border/80 rounded-xl p-5 space-y-3.5 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-ca-border/60">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-ca-text">
                    {t('reasoning.detail.d2Title')}
                  </h3>
                  <span className="text-[11px] font-mono-code text-ca-text-muted block">
                    {t('reasoning.detail.wealthConcordance')}
                  </span>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${d2BadgeClass}`}
              >
                {enumLabel(tEnum, 'divisionalRelationship', d2Rel)}
              </span>
            </div>

            {isD2Available ? (
              <div className="space-y-2.5">
                {d2Statement ? (
                  <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
                    {d2Statement}
                  </p>
                ) : (
                  <p className="text-xs text-ca-text-muted italic">
                    {t('reasoning.detail.d2NoStatement')}
                  </p>
                )}
                <div className="flex items-center gap-2 text-[11px] text-ca-text-muted bg-ca-surface/60 p-2.5 rounded-lg border border-ca-border/60">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" aria-hidden="true" />
                  <span>
                    {t('reasoning.detail.d2Evaluated')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-surface/60 p-3 rounded-lg border border-ca-border/60">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>
                  {d2Statement}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
