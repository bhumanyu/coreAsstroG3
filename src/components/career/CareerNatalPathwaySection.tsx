import { careerScopedStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { careerFallback } from '../../product/analysis/careerPresentation/careerFallback';
import React from 'react';
import { CAREER_NATAL_PATHWAY_BOUNDARY_DIAGNOSTICS } from '../../domain/career/careerPathway/careerNatalPathwayTypes';
import { useTranslation } from 'react-i18next';
import type { ProductCareerNatalPathwayAssessment } from '../../product/analysis/productAnalysisTypes';

interface Props {
  readonly assessment: ProductCareerNatalPathwayAssessment;
  readonly technical?: boolean;
  readonly compact?: boolean;
}

/** Renders producer status and provenance; never derives arrangement from labels or dates. */
export const CareerNatalPathwaySection: React.FC<Props> = ({ assessment, technical = false, compact = false }) => {
  const { t } = useTranslation('career');
  const key = 'ui.natalPathways';
  const list = compact
    ? assessment.modes.filter(mode => mode.status === 'HYPOTHESIS_IDENTIFIED' || mode.status === 'CONTEXT_ONLY' || mode.sourceLinkageStatus === 'UNRESOLVED')
    : assessment.modes;
  const remaining = assessment.modes.length - list.length;
  const boundaryNotices = assessment.diagnostics.filter(item => CAREER_NATAL_PATHWAY_BOUNDARY_DIAGNOSTICS.has(item.code));
  const sourceDiagnostics = assessment.diagnostics.filter(item => !CAREER_NATAL_PATHWAY_BOUNDARY_DIAGNOSTICS.has(item.code));
  return (
    <div className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-ca-text">{t(`${key}.title`)}</h3>
      <p className="text-xs text-ca-text-muted">{t(`${key}.boundary`)}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ca-text-muted">
        <span>{t(`${key}.sourceCoverage`)}: {careerScopedStatusLabel(t, 'natalPathwayCoverage', assessment.sourceCoverage)}</span>
        <span>{t(`${key}.qualification`)}: {t(`${key}.notAssessed`)}</span>
        <span>{t(`${key}.confidence`)}: {t(`${key}.notAssessed`)}</span>
      </div>
      {assessment.employmentAndIndependentHypothesesPresent &&
        <p className="text-xs text-ca-text-muted">{t(`${key}.coexisting`)}</p>}
      <ul className={compact ? 'space-y-2' : 'grid gap-2 sm:grid-cols-2'}>
        {list.map(mode => <li key={mode.mode} className="rounded-lg border border-ca-border p-3 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ca-text">{careerScopedStatusLabel(t, 'natalPathwayMode', mode.mode)}</span>
            <span className="text-xs text-ca-text-muted">{careerScopedStatusLabel(t, 'natalPathwayStatus', mode.status)}</span>
          </div>
          <p className="text-xs text-ca-text-muted">{careerFallback(t, 'career', `${key}.reasons.${mode.reason}`)}</p>
          {(mode.sourceLinkageStatus === 'PARTIAL' || mode.sourceLinkageStatus === 'UNRESOLVED') && <p className="text-xs text-ca-text-muted">
            {t(`${key}.${mode.sourceLinkageStatus === 'PARTIAL' ? 'partialLinkage' : 'unresolvedLinkage'}`)}
          </p>}
          {mode.evidence.length > 0 && <ul className="space-y-2">
            {mode.evidence.map(item => <li key={item.mechanismCandidateId} className="text-xs text-ca-text-muted">
              <p>{careerFallback(t, 'career', `${key}.mechanisms.${item.mechanismType}`)}{item.scopedHouseIds.length > 0
                ? ` · ${t(`${key}.scopedHouses`, { houses: item.scopedHouseIds.join(', ') })}`
                : ''} · {careerScopedStatusLabel(t, 'natalPathwayRole', item.role)}</p>
              {technical && <details className="mt-1 break-all">
                <summary className="cursor-pointer">{t(`${key}.evidenceTrace`)}</summary>
                <dl className="space-y-1 mt-1">
                  <dt>{t(`${key}.candidateId`)}</dt><dd>{item.mechanismCandidateId}</dd>
                  <dt>{t(`${key}.patternId`)}</dt><dd>{item.patternId} · {item.patternIdentityKey}</dd>
                  <dt>{t(`${key}.patternQualification`)}</dt><dd>{careerScopedStatusLabel(t, 'natalPathwayPatternStatus', item.patternQualificationStatus)}</dd>
                  <dt>{t(`${key}.patternHouses`)}</dt><dd>{item.patternHouseIds.join(', ') || '—'}</dd>
                  <dt>{t(`${key}.${item.structuralEvidenceIds === undefined ? 'legacyEvidenceIds' : 'evidenceIds'}`)}</dt><dd>{item.establishingEvidenceIds.join(', ')}</dd>
                  {item.structuralEvidenceIds !== undefined && <>
                    <dt>{t(`${key}.structuralEvidenceIds`)}</dt><dd>{item.structuralEvidenceIds.join(', ') || '—'}</dd>
                  </>}
                  <dt>{t(`${key}.relationshipIds`)}</dt><dd>{item.establishingRelationshipIds.join(', ')}</dd>
                  <dt>{t(`${key}.classificationEvidenceIds`)}</dt><dd>{item.patternClassificationEvidenceIds.join(', ') || '—'}</dd>
                  <dt>{t(`${key}.ruleIds`)}</dt><dd>{item.patternClassificationRuleIds.join(', ') || '—'}</dd>
                  <dt>{t(`${key}.participants`)}</dt><dd>{item.participantIds.join(', ') || '—'}</dd>
                </dl>
              </details>}
            </li>)}
          </ul>}
        </li>)}
      </ul>
      {compact && remaining > 0 && <p className="text-xs text-ca-text-muted">{t(`${key}.otherModes`, { count: remaining })}</p>}
      <p className="text-xs text-ca-text-muted">{t(`${key}.corroboration`)}</p>
      <p className="text-xs text-ca-text-muted">{t(`${key}.practical`)}</p>
      {technical && <details className="text-xs break-all text-ca-text-muted">
        <summary className="cursor-pointer">{t(`${key}.diagnostics`)}</summary>
        <p>{assessment.methodVersion}</p>
        {boundaryNotices.length > 0 && <div className="mt-2 space-y-1">
          <h4 className="font-semibold">{t(`${key}.boundaryNotices`)}</h4>
          <ul aria-label={t(`${key}.boundaryNotices`)} className="list-disc pl-4 space-y-1">
            {boundaryNotices.map(item => <li key={JSON.stringify([item.code, item.sourceId])}>{t(`${key}.diagnosticCopy.${item.code}`)}</li>)}
          </ul>
        </div>}
        {sourceDiagnostics.length > 0 && <div className="mt-2 space-y-1">
          <h4 className="font-semibold">{t(`${key}.sourceDiagnostics`)}</h4>
          <ul aria-label={t(`${key}.sourceDiagnostics`)} className="list-disc pl-4 space-y-1">
            {sourceDiagnostics.map(item => <li key={JSON.stringify([item.code, item.sourceId, item.normalizationCode, item.normalizationEvidenceId])}>
              {t(`${key}.diagnosticCopy.${item.code}`)}
              {item.sourceId ? ` · ${item.sourceId}` : ''}
              {item.normalizationCode ? ` · ${item.normalizationCode}` : ''}
              {item.normalizationEvidenceId ? ` · ${item.normalizationEvidenceId}` : ''}
            </li>)}
          </ul>
        </div>}
      </details>}
    </div>
  );
};
