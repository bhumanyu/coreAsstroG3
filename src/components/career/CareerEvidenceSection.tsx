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
    <section aria-labelledby="career-evidence-title" className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h2 id="career-evidence-title" className="text-base font-semibold text-slate-100">{t('ui.evidence.title')}</h2>
          <p className="text-xs text-slate-400">{t('ui.evidence.careerDescription')}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-lg text-xs bg-slate-800/60 border border-slate-700/80 text-slate-300">
            {evidence.length} {t(evidence.length === 1 ? 'ui.evidence.rule' : 'ui.evidence.rules')}
          </span>
          {onOpenReasoning && <button type="button" onClick={onOpenReasoning} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-300 hover:text-indigo-200 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 transition-colors cursor-pointer"><span>{t('ui.evidence.explore')}</span><ArrowRight className="w-3.5 h-3.5" aria-hidden="true" /></button>}
        </div>
      </div>

      {evidence.length === 0 ? (
        <p className="text-sm text-slate-400">{copy.notAssessedExplanation}</p>
      ) : (
        <div className="space-y-3">
          {evidence.map(item => (
            <article key={item.id} className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-slate-200">{item.title}</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getEvidenceRoleBadgeClass(item.role)}`}>{copy.evidenceRoleLabels[item.role] ?? copy.unknownEvidenceRoleLabel}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getDirectionBadgeClass(item.direction)}`}>{copy.evidenceDirectionLabels[item.direction] ?? copy.unknownEvidenceDirectionLabel}</span>
                </div>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed font-sans">{item.explanation}</p>
              <div className="text-xs text-slate-400">{copy.evidenceSourceLabels[item.technical.source as keyof typeof copy.evidenceSourceLabels] ?? copy.unknownEvidenceSourceLabel}</div>
              <TechnicalEvidenceDetails evidence={item} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
