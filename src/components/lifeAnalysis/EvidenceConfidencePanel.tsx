import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldCheck, ChevronRight, GitFork } from 'lucide-react';
import type { ProductEvidenceExperienceViewModel } from '../../product/analysis/productAnalysisTypes';
import { enumLabel } from '../../i18n/enumLabels';

export interface EvidenceConfidencePanelProps {
  readonly model: ProductEvidenceExperienceViewModel;
}

const tone: Record<string, string> = {
  BLOCKED: 'border-rose-500/30 bg-rose-500/5 text-rose-200',
  WARNING: 'border-amber-500/30 bg-amber-500/5 text-amber-200',
  UNAVAILABLE: 'border-ca-border bg-ca-surface text-ca-text-muted',
  CONFLICT: 'border-orange-500/30 bg-orange-500/5 text-orange-200',
  INFO: 'border-ca-border bg-ca-surface text-ca-text-muted'
};

export const EvidenceConfidencePanel: React.FC<EvidenceConfidencePanelProps> = ({ model }) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const conflictIds = new Set(model.conflicts.map(item => item.id));
  const confidenceLabel = enumLabel(tEnum, 'productConfidence', model.confidence);
  const coverageLabel = enumLabel(tEnum, 'confidenceCoverage', model.coverage);
  return (
    <section aria-labelledby={`${model.domain.toLowerCase()}-evidence-confidence-title`}
      className="bg-ca-surface/80 border border-ca-border rounded-2xl p-5 sm:p-6 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ca-border pb-3">
        <div>
          <h2 id={`${model.domain.toLowerCase()}-evidence-confidence-title`} className="text-base font-semibold text-ca-text">
            {t('evidenceConfidence.title')}
          </h2>
          <p className="mt-1 text-xs text-ca-text-muted">
            {t('evidenceConfidence.description')}
          </p>
        </div>
        <span className="text-xs rounded-lg border border-ca-border bg-ca-surface-raised px-2.5 py-1 text-ca-text">
          {coverageLabel}
        </span>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-ca-primary/25 bg-ca-primary/5 p-3" aria-label={t('evidenceConfidence.confidenceAria', { confidence: confidenceLabel })}>
          <p className="text-[11px] text-ca-text-muted">{t('evidenceConfidence.confidence')}</p>
          <p className="mt-1 text-sm font-semibold text-ca-primary">{confidenceLabel}</p>
          <p className="mt-1 text-[11px] text-ca-text-muted">{t('evidenceConfidence.owner', { owner: model.owner })}</p>
        </div>
        <div className="rounded-xl border border-ca-border bg-ca-bg/50 p-3">
          <p className="text-[11px] text-ca-text-muted">{t('evidenceConfidence.promiseStrength')}</p>
          <p className="mt-1 text-sm font-semibold text-ca-text">{model.promiseStrengthLabel}</p>
          <p className="mt-1 text-[11px] text-ca-text-muted">{t('evidenceConfidence.strengthDescription')}</p>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ca-text">{t('evidenceConfidence.coverage')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {model.layers.map(layer => (
            <div key={layer.id} className="rounded-lg border border-ca-border bg-ca-bg/50 p-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-ca-text">{layer.label}</span>
                <span className={`text-[10px] rounded border px-1.5 py-0.5 ${layer.state === 'AVAILABLE' ? 'border-emerald-700/50 text-emerald-300' : layer.state === 'PARTIAL' ? 'border-amber-700/50 text-amber-300' : layer.state === 'BLOCKED' ? 'border-rose-700/50 text-rose-300' : 'border-ca-border text-ca-text-muted'}`}>
                  {enumLabel(tEnum, 'confidenceLayerState', layer.state)}
                </span>
              </div>
              {layer.reason && <p className="mt-2 text-[11px] leading-5 text-ca-text-muted">{layer.reason}</p>}
            </div>
          ))}
        </div>
      </div>

      {model.confidenceReasons.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('evidenceConfidence.whyConfidence')}</h3>
          <ul className="list-disc pl-5 space-y-1 text-xs leading-5 text-ca-text-muted">
            {model.confidenceReasons.map((reason, index) => <li key={index}>{reason}</li>)}
          </ul>
        </div>
      )}

      {model.diagnostics.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('evidenceConfidence.limitations')}</h3>
          <div className="space-y-2">
            {model.diagnostics.map(diagnostic => {
              const Icon = diagnostic.state === 'BLOCKED' ? AlertCircle : diagnostic.state === 'WARNING' ? AlertTriangle : Info;
              return (
                <article key={diagnostic.id} className={`rounded-lg border p-3 ${tone[diagnostic.state] ?? tone.INFO}`}>
                  <div className="flex items-start gap-2">
                    <Icon className="mt-0.5 w-4 h-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold">{diagnostic.title}</h4>
                      <p className="mt-1 text-xs leading-5 opacity-90">{diagnostic.message}</p>
                      {diagnostic.technicalCode && (
                        <details className="mt-2 text-[10px] text-ca-text-muted">
                          <summary className="cursor-pointer select-none">{t('evidenceConfidence.technicalDetail')}</summary>
                          <code className="mt-1 block break-all">{diagnostic.technicalCode}</code>
                        </details>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('evidenceConfidence.occurrences')}</h3>
          <span className="text-[11px] text-ca-text-muted">{t('evidenceConfidence.available', { count: model.evidence.length })}</span>
        </div>
        {model.evidence.length === 0 ? (
          <div className="rounded-lg border border-ca-border bg-ca-bg/50 p-4 text-xs text-ca-text-muted">
            {t('evidenceConfidence.none')}
          </div>
        ) : (
          <div className="space-y-2">
            {model.evidence.map(item => (
              <article key={item.id} id={`d03-evidence-${item.id}`} className="rounded-xl border border-ca-border bg-ca-bg/50 p-3 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-xs font-semibold text-ca-text">{item.title}</h4>
                    <p className="mt-1 text-xs leading-5 text-ca-text-muted">{item.statement}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded border border-ca-border px-2 py-0.5 text-[10px] text-ca-text-muted">{enumLabel(tEnum, 'productEvidenceRole', item.role)}</span>
                    <span className={`rounded border px-2 py-0.5 text-[10px] ${item.direction === 'SUPPORT' ? 'border-emerald-700/50 text-emerald-300' : item.direction === 'CHALLENGE' ? 'border-amber-700/50 text-amber-300' : item.direction === 'MIXED' || item.direction === 'UNAVAILABLE' ? 'border-orange-700/50 text-orange-300' : 'border-ca-border text-ca-text-muted'}`}>{enumLabel(tEnum, 'productDirection', item.direction)}</span>
                    {conflictIds.has(item.id) && <span className="rounded border border-orange-700/50 px-2 py-0.5 text-[10px] text-orange-300">{t('evidenceConfidence.mixedChallenging')}</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-ca-text-muted">
                  <span>{t('evidenceConfidence.source')}: {item.sourceLabel}</span>
                </div>
                <details className="group rounded-lg border border-ca-border/80 px-2.5 py-2">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-medium text-ca-primary">
                    <ChevronRight className="w-3 h-3 transition-transform group-open:rotate-90" aria-hidden="true" />
                    {t('evidenceConfidence.provenance')}
                  </summary>
                  <div className="mt-2 space-y-2 text-[11px] text-ca-text-muted">
                    {item.ruleId && <p>{t('evidenceConfidence.ruleReference')}: <code className="break-all text-ca-text">{item.ruleId}</code></p>}
                    <p>{t('evidenceConfidence.occurrence')}: <code className="break-all text-ca-text">{item.id}</code></p>
                    {item.resolvedRelatedEvidence.length > 0 && (
                      <div>
                        <p className="mb-1 flex items-center gap-1 text-ca-text-muted"><GitFork className="h-3 w-3" aria-hidden="true" /> {t('evidenceConfidence.related')}</p>
                        <ul className="flex flex-wrap gap-1.5">
                          {item.resolvedRelatedEvidence.map(related => (
                            <li key={related.id}>
                              <a href={`#d03-evidence-${encodeURIComponent(related.id)}`} className="rounded border border-ca-border px-2 py-1 text-ca-primary hover:text-ca-primary/80 focus:outline-none focus:ring-2 focus:ring-ca-primary">
                                {related.title}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {item.unresolvedRelatedCount > 0 && (
                      <p className="text-amber-300">{t('evidenceConfidence.relatedUnavailable', { count: item.unresolvedRelatedCount })}</p>
                    )}
                  </div>
                </details>
              </article>
            ))}
          </div>
        )}
      </div>
      {model.conflicts.length > 0 && (
        <div className="rounded-xl border border-orange-700/30 bg-orange-500/5 p-3">
          <h3 className="text-xs font-semibold text-orange-200">{t('evidenceConfidence.conflictsTitle')}</h3>
          <p className="mt-1 text-xs text-ca-text-muted">{t('evidenceConfidence.conflictsMessage', { count: model.conflicts.length })}</p>
        </div>
      )}
    </section>
  );
};
