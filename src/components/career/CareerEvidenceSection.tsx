import React from 'react';
import type { CareerEvidenceViewModel } from '../../product/analysis/careerViewModel';
import { getEvidenceRoleBadgeClass, getDirectionBadgeClass } from './careerFormat';
import { Network, ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { TechnicalEvidenceDetails } from '../reasoning/TechnicalEvidenceDetails';

export interface CareerEvidenceSectionProps {
  readonly evidence: readonly CareerEvidenceViewModel[];
  readonly onOpenReasoning?: () => void;
}

export const CareerEvidenceSection: React.FC<CareerEvidenceSectionProps> = ({ evidence, onOpenReasoning }) => {
  const { t, i18n } = useTranslation('career');
  const copy = resolveUserFacingCopy(i18n.language);

  return (
    <section aria-labelledby="career-evidence-title" className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div>
          <h2 id="career-evidence-title" className="text-base font-semibold text-ca-text">{t('ui.evidence.title')}</h2>
          <p className="text-xs text-ca-text-muted">{t('ui.evidence.careerDescription')}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-lg text-xs bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
            {evidence.length} {t(evidence.length === 1 ? 'ui.evidence.rule' : 'ui.evidence.rules')}
          </span>
          {onOpenReasoning && <button type="button" onClick={onOpenReasoning} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-ca-primary hover:text-ca-primary/80 bg-ca-primary/10 hover:bg-ca-primary/20 border border-ca-primary/30 transition-colors cursor-pointer"><span>{t('ui.evidence.explore')}</span><ArrowRight className="w-3.5 h-3.5" aria-hidden="true" /></button>}
        </div>
      </div>

      {evidence.length === 0 ? (
        <p className="text-sm text-ca-text-muted">{copy.notAssessedExplanation}</p>
      ) : (
        <div className="space-y-3">
          {evidence.map(item => (
            <article key={item.id} className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-ca-text-muted shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-ca-text">{item.title}</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getEvidenceRoleBadgeClass(item.role)}`}>{copy.evidenceRoleLabels[item.role] ?? copy.unknownEvidenceRoleLabel}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getDirectionBadgeClass(item.direction)}`}>{copy.evidenceDirectionLabels[item.direction] ?? copy.unknownEvidenceDirectionLabel}</span>
                </div>
              </div>
              <p className="text-sm text-ca-text-muted leading-relaxed font-sans">{item.explanation}</p>
              <div className="text-xs text-ca-text-muted">{item.sourceLabel || copy.unknownEvidenceSourceLabel}</div>
              <TechnicalEvidenceDetails evidence={item} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
