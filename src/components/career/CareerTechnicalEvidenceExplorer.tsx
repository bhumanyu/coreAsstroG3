import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Check, Copy, Search } from 'lucide-react';
import type {
  CareerEvidenceDiagnostic,
  CareerEvidenceViewModel
} from '../../product/analysis/careerViewModel';
import type { ProductDirection, ProductEvidenceRole } from '../../product/analysis/productAnalysisTypes';
import { getDirectionBadgeClass, getEvidenceRoleBadgeClass } from './careerFormat';
import {
  CAREER_EVIDENCE_EXPLORER_STAGES,
  deriveCareerOccurrenceStage,
  type CareerEvidenceExplorerStage
} from './careerEvidenceExplorer';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';

export interface CareerTechnicalEvidenceExplorerProps {
  readonly semanticGroups?: readonly import('../../domain/career/careerFinalSynthesis/careerSemanticEvidenceGroups').CareerSemanticEvidenceGroup[];
  readonly evidence: readonly CareerEvidenceViewModel[];
  readonly evidenceDiagnostics?: readonly CareerEvidenceDiagnostic[];
}

type StageSelection = 'ALL' | CareerEvidenceExplorerStage;

const ALL_DIRECTIONS: readonly ProductDirection[] = ['SUPPORT', 'CHALLENGE', 'NEUTRAL', 'MIXED', 'UNAVAILABLE'];
const ALL_ROLES: readonly ProductEvidenceRole[] = [
  'PRIMARY',
  'SUPPORTING',
  'CHALLENGING',
  'MODIFIER',
  'REFINEMENT',
  'CONFLICTING',
  'NEUTRAL'
];

const displayStageCode = (stage: CareerEvidenceExplorerStage): string =>
  stage === 'C4_C7' ? 'C4–C7' : stage;

export const CareerTechnicalEvidenceExplorer: React.FC<CareerTechnicalEvidenceExplorerProps> = ({
  evidence,
  evidenceDiagnostics = [],
  semanticGroups
}) => {
  const { t, i18n } = useTranslation('career');
  const copy = resolveUserFacingCopy(i18n.language);

  const [stage, setStage] = useState<StageSelection>('ALL');
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState<'ALL' | ProductDirection>('ALL');
  const [role, setRole] = useState<'ALL' | ProductEvidenceRole>('ALL');
  const [conflictsOnly, setConflictsOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailedId, setCopyFailedId] = useState<string | null>(null);

  const tabRefs = useRef<Partial<Record<StageSelection, HTMLButtonElement | null>>>({});
  const copyFeedbackTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimeoutRef.current !== null) {
        window.clearTimeout(copyFeedbackTimeoutRef.current);
      }
    };
  }, []);

  const stageLabel = (stage: CareerEvidenceExplorerStage): string =>
    stage === 'OTHER' ? t('ui.evidence.explorer.otherStage') : displayStageCode(stage);

  const stageOptions: readonly StageSelection[] = useMemo(
    () => ['ALL', ...CAREER_EVIDENCE_EXPLORER_STAGES],
    []
  );

  const diagnosticsByEvidenceId = useMemo(() => {
    const map = new Map<string, CareerEvidenceDiagnostic[]>();
    for (const diagnostic of evidenceDiagnostics) {
      const existing = map.get(diagnostic.evidenceId);
      if (existing) {
        existing.push(diagnostic);
      } else {
        map.set(diagnostic.evidenceId, [diagnostic]);
      }
    }
    return map;
  }, [evidenceDiagnostics]);

  const stageCounts = useMemo(() => {
    const counts = new Map<CareerEvidenceExplorerStage, number>();
    for (const item of evidence) {
      const itemStage = deriveCareerOccurrenceStage(item.technical.source, item.id, semanticGroups);
      counts.set(itemStage, (counts.get(itemStage) ?? 0) + 1);
    }
    return counts;
  }, [evidence, semanticGroups]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return evidence.filter((item) => {
      const itemStage = deriveCareerOccurrenceStage(item.technical.source, item.id, semanticGroups);
      if (stage !== 'ALL' && itemStage !== stage) return false;
      if (direction !== 'ALL' && item.direction !== direction) return false;
      if (role !== 'ALL' && item.role !== role) return false;
      if (conflictsOnly && !diagnosticsByEvidenceId.has(item.id)) return false;
      if (needle) {
        const haystack = [
          item.id,
          item.technical.id,
          item.ruleId,
          item.technical.ruleId,
          ...(item.technical.derivedFromIds ?? []),
          ...(item.derivedFromIds ?? [])
        ]
          .filter((value): value is string => typeof value === 'string' && value.length > 0)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [evidence, stage, query, direction, role, conflictsOnly, diagnosticsByEvidenceId, semanticGroups]);

  const handleStageKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, current: StageSelection) => {
    const currentIndex = stageOptions.indexOf(current);
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % stageOptions.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex + stageOptions.length - 1) % stageOptions.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = stageOptions.length - 1;
    if (nextIndex < 0) return;
    event.preventDefault();
    const next = stageOptions[nextIndex];
    setStage(next);
    tabRefs.current[next]?.focus();
  };

  const scheduleCopyFeedbackReset = () => {
    if (copyFeedbackTimeoutRef.current !== null) {
      window.clearTimeout(copyFeedbackTimeoutRef.current);
    }
    copyFeedbackTimeoutRef.current = window.setTimeout(() => {
      copyFeedbackTimeoutRef.current = null;
      setCopiedId(null);
      setCopyFailedId(null);
    }, 1500);
  };

  const copyValue = async (value: string, key: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      setCopyFailedId(null);
      scheduleCopyFeedbackReset();
    } catch {
      // Clipboard rejected or unavailable (e.g. insecure context); the full ID stays visible.
      setCopyFailedId(key);
      setCopiedId(null);
      scheduleCopyFeedbackReset();
    }
  };

  const renderIdRow = (label: string, value: string, copyKey: string) => (
    <div key={copyKey} className="flex min-w-0 items-start gap-2">
      <dt className="shrink-0 pt-0.5 text-[11px] font-medium text-ca-text-muted">{label}</dt>
      <dd className="flex min-w-0 flex-1 items-center gap-1.5">
        <code className="min-w-0 break-all font-mono-code text-[11px] text-ca-text">{value}</code>
        <button
          type="button"
          onClick={() => void copyValue(value, copyKey)}
          aria-label={t('ui.evidence.explorer.copyButtonLabel', { id: value })}
          className="print-hidden inline-flex shrink-0 items-center gap-1 rounded border border-ca-border/80 px-1.5 py-0.5 text-[10px] font-medium text-ca-text-muted hover:text-ca-text hover:bg-ca-surface-raised/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ca-primary"
        >
          {copiedId === copyKey
            ? <Check className="w-3 h-3" aria-hidden="true" />
            : <Copy className="w-3 h-3" aria-hidden="true" />}
          <span>{copiedId === copyKey ? t('ui.evidence.explorer.copiedLabel') : t('ui.evidence.explorer.copyLabel')}</span>
        </button>
        {copyFailedId === copyKey && (
          <span role="status" className="text-[10px] font-medium text-rose-400">
            {t('ui.evidence.explorer.copyFailedLabel')}
          </span>
        )}
      </dd>
    </div>
  );

  const renderItem = (item: CareerEvidenceViewModel) => {
    const itemDiagnostics = diagnosticsByEvidenceId.get(item.id) ?? [];
    const conflicted = itemDiagnostics.length > 0;
    const itemStage = deriveCareerOccurrenceStage(item.technical.source, item.id, semanticGroups);
    const occurrenceIds = item.technical.derivedFromIds ?? item.derivedFromIds ?? [];
    return (
      <article
        key={item.id}
        data-evidence-explorer-item={item.id}
        data-evidence-conflict={conflicted ? 'true' : undefined}
        className={`rounded-lg border p-3 space-y-2 ${conflicted ? 'border-amber-500/60 bg-amber-500/5' : 'border-ca-border/80 bg-ca-bg/40'}`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="rounded border border-ca-border/80 bg-ca-surface-raised/60 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-ca-text-muted">
            <span>{stageLabel(itemStage)}</span>
          </span>
          <span className="text-[11px] text-ca-text-muted">{t('presentation.scope', { scope: item.sourceLabel || copy.unknownEvidenceSourceLabel })}</span>
          {conflicted ? (
            <span className="flex flex-col items-start gap-0.5">
              <span className="text-[9px] font-medium uppercase tracking-wide text-amber-300/90">
                {t('ui.evidence.survivingProjectionLabel')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getEvidenceRoleBadgeClass(item.role)}`}>
                  {copy.evidenceRoleLabels[item.role] ?? copy.unknownEvidenceRoleLabel}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getDirectionBadgeClass(item.direction)}`}>
                  {copy.evidenceDirectionLabels[item.direction] ?? copy.unknownEvidenceDirectionLabel}
                </span>
              </span>
            </span>
          ) : (
            <>
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getEvidenceRoleBadgeClass(item.role)}`}>
                {copy.evidenceRoleLabels[item.role] ?? copy.unknownEvidenceRoleLabel}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getDirectionBadgeClass(item.direction)}`}>
                {copy.evidenceDirectionLabels[item.direction] ?? copy.unknownEvidenceDirectionLabel}
              </span>
            </>
          )}
          {conflicted && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border bg-amber-950/60 border-amber-800/80 text-amber-300">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              {t('ui.evidence.identityConflictBadge')}
              <span className="sr-only">
                {' '}{t('ui.evidence.explorer.conflictSrDescription', {
                  fields: itemDiagnostics.flatMap(diagnostic => diagnostic.conflictingFields).join(', ')
                })}
              </span>
            </span>
          )}
        </div>
        {conflicted && (
          <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[11px]">
              {itemDiagnostics.map((diagnostic, index) => (
                <React.Fragment key={`${item.id}-explorer-diagnostic-${index}`}>
                  <dt className="font-medium text-ca-text-muted">{t('ui.evidence.identityConflictCodeLabel')}</dt>
                  <dd className="break-all font-mono-code text-ca-text">{diagnostic.code}</dd>
                  <dt className="font-medium text-ca-text-muted">{t('ui.evidence.conflictingFieldsLabel')}</dt>
                  <dd className="break-all font-mono-code text-ca-text">
                    {diagnostic.conflictingFields.length > 0
                      ? diagnostic.conflictingFields.join(', ')
                      : t('ui.evidence.conflictingFieldsEmpty')}
                  </dd>
                </React.Fragment>
              ))}
            </dl>
          </div>
        )}
        <details className="min-w-0"><summary className="cursor-pointer focus-visible:outline focus-visible:outline-2">{t('presentation.trace')}</summary><dl className="space-y-1 pt-2">
          {renderIdRow(t('ui.evidence.evidenceIdLabel'), item.technical.id || item.id, `${item.id}-evidence-id`)}
          {occurrenceIds.map((occurrenceId, index) =>
            renderIdRow(
              t('ui.evidence.explorer.occurrenceIdsLabel'),
              occurrenceId,
              `${item.id}-occurrence-${index}`
            )
          )}
          {(item.technical.ruleId ?? item.ruleId) &&
            renderIdRow(
              t('ui.evidence.explorer.ruleIdLabel'),
              (item.technical.ruleId ?? item.ruleId) as string,
              `${item.id}-rule-id`
            )}
        </dl></details>
      </article>
    );
  };

  return (
    <section
      aria-labelledby="career-evidence-explorer-title"
      className="rounded-xl border border-ca-border/80 bg-ca-bg/30 p-4 space-y-4"
    >
      <div className="space-y-1">
        <h3 id="career-evidence-explorer-title" className="text-sm font-semibold text-ca-text">
          {t('ui.evidence.explorer.title')}
        </h3>
        <p className="text-xs text-ca-text-muted">{t('ui.evidence.explorer.description')}</p>
        <p className="text-[11px] text-ca-text-muted">{t('ui.evidence.explorer.p4Note')}</p>
      </div>

      <div
        role="tablist"
        aria-label={t('ui.evidence.explorer.stageNavigationLabel')}
        className="flex flex-wrap gap-1.5"
      >
        {stageOptions.map((option) => {
          const selected = stage === option;
          const optionStage = option === 'ALL' ? undefined : option;
          const count = option === 'ALL'
            ? evidence.length
            : stageCounts.get(optionStage as CareerEvidenceExplorerStage) ?? 0;
          return (
            <button
              key={option}
              ref={element => { tabRefs.current[option] = element; }}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setStage(option)}
              onKeyDown={event => handleStageKeyDown(event, option)}
              className="rounded-lg border border-ca-border px-2.5 py-1.5 text-xs font-medium text-ca-text-muted hover:text-ca-text hover:bg-ca-surface-raised/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ca-primary aria-selected:border-ca-primary aria-selected:bg-ca-primary/10 aria-selected:text-ca-text"
            >
              {option === 'ALL' ? t('ui.evidence.explorer.allStages') : stageLabel(optionStage as CareerEvidenceExplorerStage)}
              <span className="ml-1.5 font-mono-code text-[10px] text-ca-text-muted">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor="career-evidence-explorer-search" className="mb-1 block text-[11px] font-medium text-ca-text-muted">
            {t('ui.evidence.explorer.searchLabel')}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ca-text-muted" aria-hidden="true" />
            <input
              id="career-evidence-explorer-search"
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={t('ui.evidence.explorer.searchPlaceholder')}
              className="w-full min-w-0 rounded-lg border border-ca-border bg-ca-bg/60 py-1.5 pl-8 pr-3 text-xs text-ca-text placeholder:text-ca-text-muted/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ca-primary"
            />
          </div>
        </div>
        <div>
          <label htmlFor="career-evidence-explorer-direction" className="mb-1 block text-[11px] font-medium text-ca-text-muted">
            {t('ui.evidence.explorer.directionFilterLabel')}
          </label>
          <select
            id="career-evidence-explorer-direction"
            value={direction}
            onChange={event => setDirection(event.target.value as 'ALL' | ProductDirection)}
            className="rounded-lg border border-ca-border bg-ca-bg/60 px-2 py-1.5 text-xs text-ca-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-ca-primary"
          >
            <option value="ALL">{t('ui.evidence.explorer.allOption')}</option>
            {ALL_DIRECTIONS.map(value => (
              <option key={value} value={value}>
                {copy.evidenceDirectionLabels[value] ?? copy.unknownEvidenceDirectionLabel}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="career-evidence-explorer-role" className="mb-1 block text-[11px] font-medium text-ca-text-muted">
            {t('ui.evidence.explorer.roleFilterLabel')}
          </label>
          <select
            id="career-evidence-explorer-role"
            value={role}
            onChange={event => setRole(event.target.value as 'ALL' | ProductEvidenceRole)}
            className="rounded-lg border border-ca-border bg-ca-bg/60 px-2 py-1.5 text-xs text-ca-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-ca-primary"
          >
            <option value="ALL">{t('ui.evidence.explorer.allOption')}</option>
            {ALL_ROLES.map(value => (
              <option key={value} value={value}>
                {copy.evidenceRoleLabels[value] ?? copy.unknownEvidenceRoleLabel}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          aria-pressed={conflictsOnly}
          onClick={() => setConflictsOnly(value => !value)}
          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ca-primary ${
            conflictsOnly
              ? 'border-amber-500/60 bg-amber-500/10 text-amber-300'
              : 'border-ca-border text-ca-text-muted hover:text-ca-text hover:bg-ca-surface-raised/60'
          }`}
        >
          {t('ui.evidence.explorer.conflictsOnlyLabel')}
        </button>
      </div>

      <div aria-live="polite" className="text-[11px] text-ca-text-muted">
        {t('ui.evidence.explorer.resultsLabel', { total: filtered.length })}
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-ca-text-muted">{t('ui.evidence.explorer.noResults')}</p>
      ) : (
        <div className="space-y-2">{filtered.map(renderItem)}</div>
      )}
    </section>
  );
};
