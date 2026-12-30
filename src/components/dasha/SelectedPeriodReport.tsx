/**
 * Selected Period Report (P-UI-07)
 *
 * Displays the selected-period synthesis result.
 * Shows resolved period (IDs, canonical interval, temporalRelation),
 * then career and wealth sections rendering all four Wealth dimensions independently,
 * evidence, missingInputs, provenance, diagnostics.
 */

import React, { useState, useEffect, useRef } from 'react';
import type {
  ProductSelectedPeriodSynthesis,
  ProductSynthesisCareerExpressionRow,
  ProductSynthesisWealthDimensionRow,
  ProductSynthesisEvidenceReference,
  ProductSynthesisMissingInput,
  ProductSynthesisDiagnostic,
  ActivationEffect,
  ProductQualificationStatus
} from '../../product/analysis/productAnalysisTypes';
import { Calendar, Clock, AlertTriangle, CheckCircle2, FileText, Activity, ChevronDown, ChevronRight, Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';
import { AiExplanationEvidenceList } from '../ai/AiExplanationEvidenceList';
import { AiExplanationStatusAxes } from '../ai/AiExplanationStatusAxes';
import { AiExplanationSupportingReasons } from '../ai/AiExplanationSupportingReasons';
import {
  AI_MALFORMED_STRUCTURED_OUTPUT_WARNING,
  AI_UNGROUNDED_TEXT_WARNING,
  AI_UNRESOLVED_EVIDENCE_WARNING,
  AI_UNRESOLVED_REASON_EVIDENCE_WARNING
} from '../../ai/product/aiExplanationTypes';
import i18n from '../../i18n/i18n';
import { formatNumber, getLocale } from '../../i18n/localeUtils';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';

export interface SelectedPeriodReportProps {
  readonly synthesis: ProductSelectedPeriodSynthesis;
  readonly domainToggle?: 'CAREER' | 'WEALTH' | 'BOTH';
  readonly onDomainToggle?: (domain: 'CAREER' | 'WEALTH' | 'BOTH') => void;
}

const ACTIVATION_EFFECT_CLASSES: Record<ActivationEffect | string, string> = {
  ACTIVATES: 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300',
  PARTIALLY_ACTIVATES: 'bg-amber-950/60 border-amber-800/80 text-amber-300',
  DOES_NOT_ACTIVATE: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted',
  CHALLENGES: 'bg-rose-950/60 border-rose-800/80 text-rose-300',
  UNKNOWN: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted',
  INSUFFICIENT_DATA: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted',
  UNAVAILABLE: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted'
};

const TEMPORAL_BADGE_CLASSES: Record<'PAST' | 'CURRENT' | 'FUTURE' | 'UNKNOWN', string> = {
  PAST: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted',
  CURRENT: 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300',
  FUTURE: 'bg-blue-950/60 border-blue-800/80 text-blue-300',
  UNKNOWN: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted'
};

const QUALIFICATION_BADGE_CLASSES: Record<ProductQualificationStatus, string> = {
  CANONICAL: 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300',
  PROVISIONAL: 'bg-amber-950/60 border-amber-800/80 text-amber-300',
  UNAVAILABLE: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted'
};

// Display-only elapsed duration: the canonical interval's timestamp difference
// (interval.end − interval.start), rendered for information only. It is not a
// calculated astrological period length and never feeds back into period
// identity, validation, or synthesis. Equal bounds yield 0; reversed or
// unparseable bounds yield undefined so the caller shows the invalid-date copy.
function elapsedDays(start: string, end: string): number | undefined {
  const from = Date.parse(start);
  const to = Date.parse(end);
  return Number.isFinite(from) && Number.isFinite(to) && to >= from ? (to - from) / 86400000 : undefined;
}

export const SelectedPeriodReport: React.FC<SelectedPeriodReportProps> = ({
  synthesis,
  domainToggle = 'BOTH',
  onDomainToggle
}) => {
  const { t } = useTranslation('dasha');
  const { t: tReports } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const qualificationDescription = synthesis.qualificationStatus === 'CANONICAL'
    ? t('selectedPeriodReport.qualificationCanonical')
    : synthesis.qualificationStatus === 'PROVISIONAL'
      ? t('selectedPeriodReport.qualificationProvisional')
      : t('selectedPeriodReport.qualificationUnavailable');
  const language: 'en' | 'hi' = i18n.language.startsWith('hi') ? 'hi' : 'en';
  const { planetName } = useAstrologyNames();
  const formatDate = (value: string, locale: 'en' | 'hi') => {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return t('selectedPeriodReport.invalidDate');
    return date.toLocaleDateString(getLocale(locale), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
      numberingSystem: 'latn'
    });
  };
  const duration = elapsedDays(synthesis.period.interval.start, synthesis.period.interval.end);
  const selectedPeriodId = synthesis.period.selectedPeriodId;
  const canCopyPeriodId = typeof selectedPeriodId === 'string' && selectedPeriodId.length > 0;
  const localizeWarning = (warning: string): string => {
    const localizedWarnings: Record<string, string> = {
      [AI_UNRESOLVED_EVIDENCE_WARNING]: tReports('ai.unresolvedEvidenceWarning'),
      [AI_UNRESOLVED_REASON_EVIDENCE_WARNING]: tReports('ai.unresolvedReasonEvidenceWarning'),
      [AI_MALFORMED_STRUCTURED_OUTPUT_WARNING]: tReports('ai.malformedStructuredOutputWarning'),
      [AI_UNGROUNDED_TEXT_WARNING]: tReports('ai.ungroundedTextWarning')
    };
    return localizedWarnings[warning] ?? warning;
  };
  const showCareer = domainToggle === 'CAREER' || domainToggle === 'BOTH';
  const showWealth = domainToggle === 'WEALTH' || domainToggle === 'BOTH';
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const noCanonicalMechanismsDiagnostic = synthesis.career.diagnostics.find(
    diagnostic => diagnostic.code === 'CAREER_UNAVAILABLE_NO_CANONICAL_MECHANISMS'
  );

  const [copyStatus, setCopyStatus] = useState<'IDLE' | 'COPIED' | 'FAILED' | 'UNAVAILABLE'>('IDLE');
  const copyRequest = useRef(0);
  useEffect(() => {
    setCopyStatus('IDLE');
    return () => { copyRequest.current += 1; };
  }, [selectedPeriodId]);
  const copyPeriodId = async () => {
    if (!canCopyPeriodId) return;
    const request = ++copyRequest.current;
    setCopyStatus('IDLE');
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard?.writeText) {
      if (request === copyRequest.current) setCopyStatus('UNAVAILABLE');
      return;
    }
    try {
      await clipboard.writeText(selectedPeriodId);
      if (request === copyRequest.current) setCopyStatus('COPIED');
    } catch {
      if (request === copyRequest.current) setCopyStatus('FAILED');
    }
  };

  return (
    <div className="space-y-6">
      {/* Period Header */}
      <div className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-ca-border/80 pb-3">
          <Calendar className="w-4 h-4 text-ca-primary" aria-hidden="true" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
            {t('selectedPeriodReport.title')}
          </span>
        </div>

        <div className="space-y-3">
          {/* Primary information: MD/AD planets, interval, temporal relation, qualification */}
          <div className="text-lg font-semibold text-ca-text break-words">
            {planetName(synthesis.period.mahadashaPlanet.toUpperCase())} MD → {planetName(synthesis.period.antardashaPlanet.toUpperCase())} AD
          </div>
          <div className="text-xs text-ca-text-muted space-y-1">
            <p>{t('selectedPeriodReport.interval')}: {formatDate(synthesis.period.interval.start, language)} – {formatDate(synthesis.period.interval.end, language)} UTC</p>
            <p>{duration === undefined ? t('selectedPeriodReport.invalidDate') : t('selectedPeriodReport.duration', { days: formatNumber(duration, language, { maximumFractionDigits: 1 }) })}</p>
          </div>
                      <div className="flex flex-wrap items-center gap-2">
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono-code ${TEMPORAL_BADGE_CLASSES[synthesis.period.temporalRelation]}`}
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{enumLabel(tEnum, 'temporalRelation', synthesis.period.temporalRelation)}</span>
              </div>
              <div
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-mono-code ${QUALIFICATION_BADGE_CLASSES[synthesis.qualificationStatus]}`}
                title={qualificationDescription}
              >
                <span>{enumLabel(tEnum, 'productQualificationStatus', synthesis.qualificationStatus)}</span>
              </div>
            </div>
          <div className="text-xs text-ca-text-muted font-mono-code">
            {t('selectedPeriodReport.analysisAsOf')}: {formatDate(synthesis.period.analysisAsOf, language)} UTC
          </div>

          {/* Expandable Technical Details */}
          <div className="pt-2 border-t border-ca-border/60">
            <button
              type="button"
              onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
              aria-expanded={showTechnicalDetails}
              className="flex items-center gap-1.5 text-xs text-ca-text-muted hover:text-ca-text transition-colors"
            >
              {showTechnicalDetails ? (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{t('selectedPeriodReport.technicalEvidence')}</span>
            </button>

            {showTechnicalDetails && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between gap-2 bg-ca-bg/40 border border-ca-border rounded-lg p-2">
                  <div className="text-xs text-ca-text-muted font-mono-code flex-shrink-0">{t('selectedPeriodReport.periodId')}</div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="text-xs text-ca-text-muted font-mono-code truncate"
                      title={canCopyPeriodId ? selectedPeriodId : undefined}
                    >
                      {selectedPeriodId}
                    </span>
                    <button
                      type="button"
                      aria-label={t('selectedPeriodReport.copyId')}
                      onClick={() => void copyPeriodId()}
                      disabled={!canCopyPeriodId}
                      className="p-1 hover:bg-ca-surface-raised rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                      title={t('selectedPeriodReport.copyId')}
                    >
                      <Copy className="w-3 h-3 text-ca-text-muted" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p
                  aria-live="polite"
                  role="status"
                  className={`text-xs ${
                    copyStatus === 'COPIED'
                      ? 'text-emerald-300'
                      : copyStatus === 'FAILED' || copyStatus === 'UNAVAILABLE'
                        ? 'text-rose-300'
                        : 'text-ca-text-muted'
                  }`}
                >
                  {copyStatus === 'COPIED'
                    ? t('selectedPeriodReport.copied')
                    : copyStatus === 'FAILED'
                      ? t('selectedPeriodReport.copyFailed')
                      : copyStatus === 'UNAVAILABLE'
                        ? t('selectedPeriodReport.clipboardUnavailable')
                        : ''}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Domain Toggle */}
        {onDomainToggle && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-ca-border/60">
            <span className="text-xs font-mono-code text-ca-text-muted">{t('selectedPeriodReport.show')}</span>
            {(['CAREER', 'WEALTH', 'BOTH'] as const).map(d => (
              <button
                key={d}
                type="button"
                aria-pressed={domainToggle === d}
                onClick={() => onDomainToggle(d)}
                className={`px-2.5 py-1 rounded text-xs font-mono-code transition-colors ${domainToggle === d
                  ? 'bg-ca-primary text-white border border-ca-primary/30'
                  : 'bg-ca-surface-raised text-ca-text-muted hover:bg-ca-surface-hover border border-ca-border/60'
                  }`}
              >
                {enumLabel(tEnum, 'analysisDomain', d)}
              </button>
            ))}
          </div>
        )}
      </div>

      <SelectedPeriodSummary synthesis={synthesis} showCareer={showCareer} showWealth={showWealth} />

      {showTechnicalDetails && (
      <div data-testid="selected-period-technical-evidence" className="space-y-6">
      {/* Career Section */}
      {showCareer && (
        <div className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-ca-border/80 pb-3">
            <Activity className="w-4 h-4 text-ca-primary" aria-hidden="true" />
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
              {t('selectedPeriodReport.careerSynthesis')}
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-ca-text-muted font-mono-code">
                {t('selectedPeriodReport.basis')}: {enumLabel(tEnum, 'synthesisQualificationBasis', synthesis.career.qualificationBasis)}
              </span>
            </div>
          </div>

          {/* Career unavailable state */}
          {synthesis.provenance.career.status === 'MISSING' && (
            <div className="bg-ca-surface-raised/60 border border-ca-border/80 rounded-lg p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-ca-text-muted flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1">
                <span className="font-mono-code text-ca-text-muted">{t('selectedPeriodReport.careerActivationUnavailable')}</span>
                <span className="text-ca-text-muted block">
                  {t('selectedPeriodReport.domainActivationFailed', { domain: enumLabel(tEnum, 'analysisDomain', 'CAREER') })}
                </span>
                {synthesis.career.diagnostics.length > 0 && (
                  <DiagnosticsList diagnostics={synthesis.career.diagnostics} compact />
                )}
              </div>
            </div>
          )}

          {/* Career limitation warning */}
          {synthesis.provenance.career.status !== 'MISSING' && (synthesis.career.qualificationBasis === 'PROXY_DIRECTION' || synthesis.career.qualificationBasis === 'UNAVAILABLE') && (
            <div className="bg-amber-950/40 border border-amber-800/60 rounded-lg p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs">
                <span className="font-mono-code text-amber-400">{t('selectedPeriodReport.careerQualificationUnavailable')}</span>
                <span className="text-ca-text-muted ml-2">
                  {synthesis.career.qualificationBasis === 'PROXY_DIRECTION'
                    ? t('selectedPeriodReport.proxyDirectionNote')
                    : noCanonicalMechanismsDiagnostic?.message
                      ?? t('selectedPeriodReport.noCanonicalMechanisms')}
                </span>
              </div>
            </div>
          )}

          {synthesis.provenance.career.status !== 'MISSING' && (
            <div className="space-y-3">
              {synthesis.career.expressions.map(expr => (
                <ExpressionRow key={expr.expressionRefKey} expression={expr} />
              ))}
            </div>
          )}

          {synthesis.career.diagnostics.length > 0 && synthesis.provenance.career.status !== 'MISSING' && (
            <DiagnosticsList
              diagnostics={
                // These diagnostics are already rendered in the friendly unavailable warning.
                (synthesis.career.qualificationBasis === 'PROXY_DIRECTION' || synthesis.career.qualificationBasis === 'UNAVAILABLE')
                  ? synthesis.career.diagnostics.filter(d =>
                      d.code !== 'CAREER_QUALIFICATION_UNAVAILABLE' &&
                      d.code !== 'CAREER_UNAVAILABLE_NO_CANONICAL_MECHANISMS'
                    )
                  : synthesis.career.diagnostics
              }
            />
          )}
        </div>
      )}

      {/* Wealth Section */}
      {showWealth && (
        <div className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-ca-border/80 pb-3">
            <Activity className="w-4 h-4 text-ca-primary" aria-hidden="true" />
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
              {t('selectedPeriodReport.wealthSynthesis')}
            </span>
          </div>

          {/* Wealth unavailable state */}
          {synthesis.provenance.wealth.status === 'MISSING' && (
            <div className="bg-ca-surface-raised/60 border border-ca-border/80 rounded-lg p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-ca-text-muted flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1">
                <span className="font-mono-code text-ca-text-muted">{t('selectedPeriodReport.wealthActivationUnavailable')}</span>
                <span className="text-ca-text-muted block">
                  {t('selectedPeriodReport.domainActivationFailed', { domain: enumLabel(tEnum, 'analysisDomain', 'WEALTH') })}
                </span>
                {synthesis.wealth.diagnostics.length > 0 && (
                  <DiagnosticsList diagnostics={synthesis.wealth.diagnostics} compact />
                )}
              </div>
            </div>
          )}

          {synthesis.provenance.wealth.status !== 'MISSING' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(synthesis.wealth.dimensions).map(([key, dimension]) => (
                <WealthDimensionRow key={key} dimension={dimension} />
              ))}
            </div>
          )}

          {synthesis.wealth.diagnostics.length > 0 && synthesis.provenance.wealth.status !== 'MISSING' && (
            <DiagnosticsList diagnostics={synthesis.wealth.diagnostics} />
          )}
        </div>
      )}

      {/* Evidence Section */}
      <div className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-ca-border/80 pb-3">
          <FileText className="w-4 h-4 text-ca-primary" aria-hidden="true" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
            {t('selectedPeriodReport.evidenceReferences', { count: synthesis.evidence.length })}
          </span>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {synthesis.evidence.map((ref, idx) => (
            <EvidenceReference key={idx} reference={ref} />
          ))}
        </div>
      </div>

      {/* Missing Inputs */}
      {synthesis.missingInputs.length > 0 && (
        <div className="bg-amber-950/40 border border-amber-800/60 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-amber-300">
              {t('selectedPeriodReport.missingInputs', { count: synthesis.missingInputs.length })}
            </span>
          </div>

          <div className="space-y-2">
            {synthesis.missingInputs.map((input, idx) => (
              <div key={idx} className="bg-ca-bg/40 border border-ca-border rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono-code text-ca-text-muted">{enumLabel(tEnum, 'analysisDomain', input.domain)}</span>
                  <span className="text-xs font-mono-code text-amber-400">{input.code}</span>
                </div>
                <div className="text-xs text-ca-text-muted">{input.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Provenance */}
      <div className="bg-ca-surface/80 border border-ca-border rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 border-b border-ca-border/80 pb-3">
          <CheckCircle2 className="w-4 h-4 text-ca-primary" aria-hidden="true" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
            {t('selectedPeriodReport.provenance')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-ca-bg/40 border border-ca-border rounded-lg p-3">
            <div className="text-xs font-mono-code text-ca-text-muted mb-1">{enumLabel(tEnum, 'analysisDomain', 'CAREER')}</div>
            <div className="text-xs text-ca-text-muted">
              {t('selectedPeriodReport.status')}: {enumLabel(tEnum, 'synthesisProvenanceStatus', synthesis.provenance.career.status)}
              {synthesis.provenance.career.version && (
                <span className="ml-2 font-mono-code">v{synthesis.provenance.career.version}</span>
              )}
            </div>
            <div className="text-xs text-ca-text-muted mt-1">
              {t('selectedPeriodReport.qualificationBasis')}: {enumLabel(tEnum, 'synthesisQualificationBasis', synthesis.provenance.career.qualificationBasis)}
            </div>
            {synthesis.aiExplanation && (
              <div className="border-t border-ca-border/60 pt-3 space-y-1">
                <div className="text-xs text-ca-text-muted">
                  {t('selectedPeriodReport.aiStatus')}: {enumLabel(
                    tEnum,
                    'selectedPeriodAiStatus',
                    synthesis.aiExplanation.status
                  )}
                </div>
                {synthesis.aiExplanation.kind === 'SUCCESS' ? (
                  <>
                    <div className="text-xs text-ca-text-muted">
                      {t('selectedPeriodReport.aiTask')}: {synthesis.aiExplanation.task}
                    </div>
                    <div className="text-xs text-ca-text-muted">
                      {t('selectedPeriodReport.aiProvider')}: {synthesis.aiExplanation.providerName} ({synthesis.aiExplanation.providerKind})
                    </div>
                    {synthesis.aiExplanation.providerKind === 'LOCAL_RULES' && (
                      <div className="text-xs text-amber-300/90">
                        {t('selectedPeriodReport.aiPreliminaryNote')}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <AiExplanationStatusAxes
                      explanation={synthesis.aiExplanation}
                      deterministicAnalysisAvailable
                    />
                    <div className="text-xs text-ca-text-muted">{synthesis.aiExplanation.message}</div>
                  </>
                )}
                {synthesis.aiExplanation.warnings.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-ca-text-muted">
                    {synthesis.aiExplanation.warnings.map((warning, index) => (
                      <li key={`${index}:${warning}`}>
                        {localizeWarning(warning)}
                      </li>
                    ))}
                  </ul>
                )}
                {synthesis.aiExplanation.kind === 'SUCCESS' && synthesis.aiExplanation.unresolvedQuestions.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-ca-text-muted">
                    {synthesis.aiExplanation.unresolvedQuestions.map((question, index) => <li key={`${index}:${question}`}>{question}</li>)}
                  </ul>
                )}
                {synthesis.aiExplanation.kind === 'SUCCESS' && (
                  <>
                    {synthesis.aiExplanation.triggeredRuleIds.length > 0 && (
                      <div className="text-xs text-ca-text-muted">
                        {t('selectedPeriodReport.triggeredRules')}: {synthesis.aiExplanation.triggeredRuleIds.join(', ')}
                      </div>
                    )}
                    {[...synthesis.aiExplanation.supportingEvidence, ...synthesis.aiExplanation.challengingEvidence].length > 0 && (
                      <div className="text-xs text-ca-text-muted">
                        {t('selectedPeriodReport.aiEvidenceReferences')}: {[...synthesis.aiExplanation.supportingEvidence, ...synthesis.aiExplanation.challengingEvidence]
                          .map((item) => item.referenceId ?? item.evidence.id)
                          .join(', ')}
                      </div>
                    )}

                  </>
                )}
              </div>
            )}
          </div>

          <div className="bg-ca-bg/40 border border-ca-border rounded-lg p-3">
            <div className="text-xs font-mono-code text-ca-text-muted mb-1">{enumLabel(tEnum, 'analysisDomain', 'WEALTH')}</div>
            <div className="text-xs text-ca-text-muted">
              {t('selectedPeriodReport.status')}: {enumLabel(tEnum, 'synthesisProvenanceStatus', synthesis.provenance.wealth.status)}
              {synthesis.provenance.wealth.version && (
                <span className="ml-2 font-mono-code">v{synthesis.provenance.wealth.version}</span>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
};

// This report is the sole mounted AI presentation owner on DashaPage.
 // SelectedPeriodAiExplanation remains exported for compatibility, not mounted here.
 // Successful evidence factors are resolved against the canonical synthesis references.
const SelectedPeriodSummary: React.FC<{
  readonly synthesis: ProductSelectedPeriodSynthesis;
  readonly showCareer: boolean;
  readonly showWealth: boolean;
}> = ({ synthesis, showCareer, showWealth }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const explanation = synthesis.aiExplanation?.kind === 'SUCCESS'
    ? synthesis.aiExplanation
    : undefined;
  const supportingReferenceIds = new Set(
    synthesis.evidence
      .filter((reference) => reference.classification === 'SUPPORTING')
      .flatMap((reference) => reference.evidenceId ? [reference.evidenceId] : [])
  );
  const challengingReferenceIds = new Set(
    synthesis.evidence
      .filter((reference) => reference.classification === 'CHALLENGING')
      .flatMap((reference) => reference.evidenceId ? [reference.evidenceId] : [])
  );
  const supportingFactors = explanation?.supportingEvidence
    .filter((item) => supportingReferenceIds.has(item.evidence.id))
    .slice(0, 3) ?? [];
  const challengingFactors = explanation?.challengingEvidence
    .filter((item) => challengingReferenceIds.has(item.evidence.id))
    .slice(0, 3) ?? [];
  const supportingReasons = explanation?.supportingReasons ?? [];

  return (
    <section
      aria-label={t(explanation ? 'selectedPeriodAi.explanationLabel' : 'selectedPeriodReport.summary')}
      className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-4"
    >
      <h2 className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
        {explanation
          ? t('selectedPeriodAi.explanationLabel')
          : t('selectedPeriodReport.summary')}
      </h2>
      {explanation && (
        <p className="text-xs text-ca-text-muted">
          {t('selectedPeriodReport.aiPreliminaryNote')}
        </p>
      )}
      {synthesis.aiExplanation && synthesis.aiExplanation.kind !== 'SUCCESS' && (
        <div role="status" className="space-y-1 text-xs text-ca-text-muted">
          <p>{t('selectedPeriodAi.unavailableDescription')}</p>
          <AiExplanationStatusAxes explanation={synthesis.aiExplanation} deterministicAnalysisAvailable />
        </div>
      )}
      {explanation && (
        <AiExplanationStatusAxes
          explanation={explanation}
          deterministicAnalysisAvailable
        />
      )}
      <div className="text-sm text-ca-text leading-relaxed">
        {explanation?.conclusion ?? t('selectedPeriodReport.conclusionUnavailable')}
      </div>

      {explanation?.likelyThemes && explanation.likelyThemes.length > 0 && (
        <SummaryList title={t('selectedPeriodReport.likelyThemes')} items={explanation.likelyThemes} />
      )}
      {supportingReasons.length > 0 && (
        <AiExplanationSupportingReasons reasons={supportingReasons} />
      )}
      {supportingFactors.length > 0 && (
        <AiExplanationEvidenceList
          title={t('selectedPeriodReport.supportingFactors')}
          items={supportingFactors}
          variant="supporting"
        />
      )}
      {challengingFactors.length > 0 && (
        <AiExplanationEvidenceList
          title={t('selectedPeriodReport.challengingFactors')}
          items={challengingFactors}
          variant="challenging"
        />
      )}
      {explanation?.risks && explanation.risks.length > 0 && (
        <SummaryList title={t('selectedPeriodReport.risks')} items={explanation.risks} />
      )}
      {explanation?.uncertainties && explanation.uncertainties.length > 0 && (
        <SummaryList title={t('selectedPeriodReport.uncertainties')} items={explanation.uncertainties} />
      )}
      {explanation?.practicalFocus && explanation.practicalFocus.length > 0 && (
        <SummaryList title={t('selectedPeriodReport.practicalFocus')} items={explanation.practicalFocus} />
      )}

      {(showCareer || showWealth) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-ca-border/60 pt-3">
          {showCareer && (
            <div>
              <div className="text-xs text-ca-text-muted font-mono-code">
                {t('selectedPeriodReport.careerActivation')}
              </div>
              <div className="text-xs text-ca-text-muted">
                {synthesis.career.expressions.length > 0
                  ? [...new Set(synthesis.career.expressions.map((expression) =>
                    enumLabel(tEnum, 'activationEffect', expression.status)
                  ))].join(', ')
                  : t('selectedPeriodReport.noActivationStatus')}
              </div>
            </div>
          )}
          {showWealth && (
            <div>
              <div className="text-xs text-ca-text-muted font-mono-code">
                {t('selectedPeriodReport.wealthActivation')}
              </div>
              <ul className="text-xs text-ca-text-muted space-y-1">
                {Object.values(synthesis.wealth.dimensions).map((dimension) => (
                  <li key={dimension.dimension}>
                    {enumLabel(tEnum, 'wealthDimension', dimension.dimension)}: {enumLabel(tEnum, 'activationEffect', dimension.effect)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

const SummaryList: React.FC<{ readonly title: string; readonly items: readonly string[] }> = ({ title, items }) => (
  <div className="space-y-1">
    <h3 className="text-xs font-mono-code text-ca-text-muted">{title}</h3>
    <ul className="list-disc pl-5 space-y-1 text-xs text-ca-text-muted">
      {items.map((item, index) => <li key={`${index}:${item}`}>{item}</li>)}
    </ul>
  </div>
);

const ExpressionRow: React.FC<{ readonly expression: ProductSynthesisCareerExpressionRow }> = ({ expression }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const effectClass = ACTIVATION_EFFECT_CLASSES[expression.status] || ACTIVATION_EFFECT_CLASSES.UNAVAILABLE;

  return (
    <div className="bg-ca-bg/40 border border-ca-border rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono-code text-ca-text-muted">{expression.expressionRefKey}</span>
        <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-mono-code ${effectClass}`}>
          <span>{enumLabel(tEnum, 'activationEffect', expression.status)}</span>
        </div>
      </div>

      <div className="text-xs text-ca-text-muted">
        {t('selectedPeriodReport.levels')}: {expression.linkedLevels.map((level) => enumLabel(tEnum, 'dashaLevel', level)).join(' → ')}
      </div>

      <div className="text-xs text-ca-text-muted">
        {t('selectedPeriodReport.qualification')}: {enumLabel(tEnum, 'synthesisQualificationBasis', expression.qualificationBasis)}
        {expression.matchBasis && ` • ${t('selectedPeriodReport.matchBasis', { basis: enumLabel(tEnum, 'selectedPeriodMatchBasis', expression.matchBasis) })}`}
      </div>

      {expression.diagnostics.length > 0 && (
        <DiagnosticsList diagnostics={expression.diagnostics} compact />
      )}
    </div>
  );
};

const WealthDimensionRow: React.FC<{ readonly dimension: ProductSynthesisWealthDimensionRow }> = ({ dimension }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const effectClass = dimension.effect
    ? ACTIVATION_EFFECT_CLASSES[dimension.effect] || ACTIVATION_EFFECT_CLASSES.UNAVAILABLE
    : ACTIVATION_EFFECT_CLASSES.UNAVAILABLE;

  return (
    <div className="bg-ca-bg/40 border border-ca-border rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono-code text-ca-text-muted">{enumLabel(tEnum, 'wealthDimension', dimension.dimension)}</span>
        <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-mono-code ${effectClass}`}>
          <span>
            {dimension.effect
              ? enumLabel(tEnum, 'activationEffect', dimension.effect)
              : dimension.resolutionStatus && ['RESOLVED', 'PARTIAL', 'UNAVAILABLE', 'NOT_ASSESSED'].includes(dimension.resolutionStatus) ? t(`selectedPeriodReport.resolution.${dimension.resolutionStatus}`) : t('selectedPeriodReport.resolution.NOT_ASSESSED')}
          </span>
        </div>
      </div>

      <div className="text-xs text-ca-text-muted">
        {t('selectedPeriodReport.levels')}: {dimension.linkedLevels.map((level) => enumLabel(tEnum, 'dashaLevel', level)).join(' → ')}
      </div>

      <div className="text-xs text-ca-text-muted">
        {t('selectedPeriodReport.dataStatus')}: {enumLabel(tEnum, 'wealthActivationDataStatus', dimension.dataStatus)}
      </div>

      {dimension.linkageTrace.length > 0 && (
        <ul aria-label={`${enumLabel(tEnum, 'wealthDimension', dimension.dimension)} Wealth activation linkage trace`} className="space-y-1 border-t border-ca-border pt-2">
          {dimension.linkageTrace.map((trace, index) => (
            <li
              key={`${trace.level}:${trace.dashaRuleReference.ruleId}:${trace.promiseEvidenceId}:${trace.matchedHouse}:${index}`}
              className="text-xs text-ca-text-muted"
            >
              {t('selectedPeriodReport.linkedByRule', {
                id: trace.promiseEvidenceId,
                level: enumLabel(tEnum, 'dashaLevel', trace.level),
                ruleId: trace.dashaRuleReference.ruleId,
                source: trace.dashaRuleReference.source,
                house: trace.matchedHouse
              })}
            </li>
          ))}
        </ul>
      )}

      {dimension.diagnostics.length > 0 && (
        <DiagnosticsList diagnostics={dimension.diagnostics} compact />
      )}
    </div>
  );
};

const EvidenceReference: React.FC<{ readonly reference: ProductSynthesisEvidenceReference }> = ({ reference }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  return (
    <div className="bg-ca-bg/40 border border-ca-border rounded-lg p-2.5 space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono-code text-ca-text-muted" title={reference.stage}>{enumLabel(tEnum, 'analysisDomain', reference.stage)}</span>
        {reference.classification && (
          <span className="text-[10px] font-mono-code text-ca-text-muted">{enumLabel(tEnum, 'evidenceClassification', reference.classification)}</span>
        )}
      </div>

      {reference.evidenceId && (
        <div className="text-xs text-ca-text-muted font-mono-code truncate">{reference.evidenceId}</div>
      )}

      {reference.ruleId && (
        <div className="text-xs text-ca-text-muted font-mono-code">{t('selectedPeriodReport.ruleWithId', { id: reference.ruleId })}</div>
      )}

      {reference.source && (
        <div className="text-xs text-ca-text-muted">{reference.source}</div>
      )}

      {reference.provenanceStage && (
        <div className="text-[10px] text-ca-text-muted font-mono-code" title={reference.provenanceStage}>
          {enumLabel(tEnum, 'evidenceProvenanceStage', reference.provenanceStage)}
        </div>
      )}
    </div>
  );
};

const DiagnosticsList: React.FC<{
  readonly diagnostics: readonly ProductSynthesisDiagnostic[];
  readonly compact?: boolean;
}> = ({ diagnostics, compact = false }) => {
  const { t } = useTranslation('dasha');
  if (compact) {
    return (
      <ul aria-label={t('selectedPeriodReport.diagnosticExplanations')} className="space-y-1">
        {diagnostics.map((diag, idx) => (
          <li key={idx} className="flex items-start gap-2 text-xs">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-400" aria-hidden="true" />
            <div>
              <span className="font-mono-code text-amber-400">{diag.code}</span>
              <p className="text-ca-text-muted mt-0.5">{diag.message}</p>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-2">
      {diagnostics.map((diag, idx) => (
        <div key={idx} className="flex items-start gap-2 text-xs text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
          <div>
            <span className="font-mono-code">{diag.code}: </span>
            <span className="text-ca-text-muted">{diag.message}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
