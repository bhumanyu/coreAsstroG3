import React from 'react';
import type {
  CareerEvidenceDiagnostic,
  CareerEvidenceViewModel
} from '../../product/analysis/careerViewModel';
import { getEvidenceRoleBadgeClass, getDirectionBadgeClass } from './careerFormat';
import { Network, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { TechnicalEvidenceDetails } from '../reasoning/TechnicalEvidenceDetails';
import { CareerTechnicalEvidenceExplorer } from './CareerTechnicalEvidenceExplorer';

export interface CareerEvidenceSectionProps {
  readonly semanticGroups?: readonly import('../../domain/career/careerFinalSynthesis/careerSemanticEvidenceGroups').CareerSemanticEvidenceGroup[];
  readonly evidence: readonly CareerEvidenceViewModel[];
  readonly evidenceDiagnostics?: readonly CareerEvidenceDiagnostic[];
  readonly onOpenReasoning?: () => void;
}

export const CareerEvidenceSection: React.FC<CareerEvidenceSectionProps> = ({
  evidence,
  evidenceDiagnostics = [],
  semanticGroups,
  onOpenReasoning
}) => {
  const { t, i18n } = useTranslation('career');
  const copy = resolveUserFacingCopy(i18n.language);

  const diagnosticsByEvidenceId = new Map<string, CareerEvidenceDiagnostic[]>();
  for (const diagnostic of evidenceDiagnostics) {
    const existing = diagnosticsByEvidenceId.get(diagnostic.evidenceId);
    if (existing) {
      existing.push(diagnostic);
    } else {
      diagnosticsByEvidenceId.set(diagnostic.evidenceId, [diagnostic]);
    }
  }
  const renderedEvidenceIds = new Set(evidence.map(item => item.id));
  const unmatchedDiagnostics = evidenceDiagnostics.filter(
    diagnostic => !renderedEvidenceIds.has(diagnostic.evidenceId)
  );

  const renderDiagnosticFields = (diagnostic: CareerEvidenceDiagnostic) => (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px]">
      <dt className="font-medium text-ca-text-muted">{t('ui.evidence.identityConflictCodeLabel')}</dt>
      <dd className="break-all font-mono-code text-ca-text">{diagnostic.code}</dd>
      <dt className="font-medium text-ca-text-muted">{t('ui.evidence.conflictingFieldsLabel')}</dt>
      <dd className="break-all font-mono-code text-ca-text">
        {diagnostic.conflictingFields.length > 0
          ? diagnostic.conflictingFields.join(', ')
          : t('ui.evidence.conflictingFieldsEmpty')}
      </dd>
      <dt className="font-medium text-ca-text-muted">{t('ui.evidence.evidenceIdLabel')}</dt>
      <dd className="break-all font-mono-code text-ca-text-muted">{diagnostic.evidenceId}</dd>
    </dl>
  );

  const renderDiagnostic = (diagnostic: CareerEvidenceDiagnostic, key: string) => (
    <div
      key={key}
      data-evidence-diagnostic={diagnostic.code}
      className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
        <span className="px-2 py-0.5 rounded text-[10px] font-semibold border bg-amber-950/60 border-amber-800/80 text-amber-300">
          {t('ui.evidence.identityConflictBadge')}
        </span>
      </div>
      {renderDiagnosticFields(diagnostic)}
    </div>
  );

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
          {evidence.map(item => {
            const itemDiagnostics = diagnosticsByEvidenceId.get(item.id) ?? [];
            const conflicted = itemDiagnostics.length > 0;
            return (
              <article
                key={item.id}
                data-evidence-conflict={conflicted ? 'true' : undefined}
                className={`bg-ca-bg/60 rounded-xl p-4 space-y-2.5 ${conflicted ? 'border border-amber-500/60' : 'border border-ca-border/80'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-ca-text-muted shrink-0" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-ca-text">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {conflicted && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border bg-amber-950/60 border-amber-800/80 text-amber-300">
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        {t('ui.evidence.identityConflictBadge')}
                      </span>
                    )}
                    {conflicted ? (
                      <span className="flex flex-col items-end gap-0.5">
                        <span className="text-[9px] font-medium uppercase tracking-wide text-amber-300/90">
                          {t('ui.evidence.survivingProjectionLabel')}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getEvidenceRoleBadgeClass(item.role)}`}>{copy.evidenceRoleLabels[item.role] ?? copy.unknownEvidenceRoleLabel}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getDirectionBadgeClass(item.direction)}`}>{copy.evidenceDirectionLabels[item.direction] ?? copy.unknownEvidenceDirectionLabel}</span>
                        </span>
                      </span>
                    ) : (
                      <>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getEvidenceRoleBadgeClass(item.role)}`}>{copy.evidenceRoleLabels[item.role] ?? copy.unknownEvidenceRoleLabel}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getDirectionBadgeClass(item.direction)}`}>{copy.evidenceDirectionLabels[item.direction] ?? copy.unknownEvidenceDirectionLabel}</span>
                      </>
                    )}
                  </div>
                </div>
                <p className="text-sm text-ca-text-muted leading-relaxed font-sans">{item.explanation}</p>
                <div className="text-xs text-ca-text-muted">{item.sourceLabel || copy.unknownEvidenceSourceLabel}</div>
                {itemDiagnostics.map((diagnostic, index) =>
                  renderDiagnostic(diagnostic, `${item.id}-diagnostic-${index}`)
                )}
                <TechnicalEvidenceDetails evidence={item} />
              </article>
            );
          })}
        </div>
      )}

      {evidence.length > 0 && (
        <CareerTechnicalEvidenceExplorer evidence={evidence} evidenceDiagnostics={evidenceDiagnostics} semanticGroups={semanticGroups} />
      )}

      {unmatchedDiagnostics.length > 0 && (
        <div className="space-y-3" aria-label={t('ui.evidence.unmatchedDiagnosticsLabel')}>
          <p className="text-xs text-amber-300">{t('ui.evidence.unmatchedDiagnosticsNote')}</p>
          {unmatchedDiagnostics.map((diagnostic, index) => (
            <article
              key={`${diagnostic.evidenceId}-unmatched-${index}`}
              data-evidence-diagnostic={diagnostic.code}
              className="bg-ca-bg/60 border border-dashed border-amber-500/60 rounded-xl p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-ca-text">{t('ui.evidence.unmatchedDiagnosticTitle')}</h3>
              </div>
              {renderDiagnostic(diagnostic, `${diagnostic.evidenceId}-unmatched-${index}-detail`)}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
