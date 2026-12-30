import React, { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DashaTimingViewModel } from '../../product/dasha-timing';
import type { DashaTimingProjectionStatus } from '../../app/AppState';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';
import { formatNumber } from '../../i18n/localeUtils';
import { childLevel, createTimelineDateFormatter, findSuppliedPeriod, initialExpansion, isCurrentPeriod, periodRelation, suppliedChildren, togglePeriodId, type TimelineLevel, type TimelinePeriod } from './dashaTimelineUtils';

export interface DashaTimelineProps {
  readonly viewModel?: DashaTimingViewModel;
  readonly projectionStatus?: DashaTimingProjectionStatus;
  readonly onRetry?: () => Promise<void>;
}

function TimelineContent({ viewModel }: { viewModel: DashaTimingViewModel }) {
  const { t } = useTranslation('dasha');
  const { planetName, language } = useAstrologyNames();
  const prefix = useId();
  const dates = useMemo(() => createTimelineDateFormatter(language, t('common:notAvailable')), [language, t]);
  const [expandedMahadashaIds, setExpandedMahadashaIds] = useState<ReadonlySet<string>>(() => initialExpansion(viewModel).expandedMahadashaIds);
  const [expandedAntardashaIds, setExpandedAntardashaIds] = useState<ReadonlySet<string>>(() => initialExpansion(viewModel).expandedAntardashaIds);
  const [expandedLowerIds, setExpandedLowerIds] = useState<ReadonlySet<string>>(new Set());
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);
  const selected = selectedPeriodId ? findSuppliedPeriod(viewModel.timeline.periods, selectedPeriodId) : undefined;
  const active = (period: TimelinePeriod, level: TimelineLevel) => isCurrentPeriod(period,
    level === 'MD' ? viewModel.current?.mahadasha : level === 'AD' ? viewModel.current?.antardasha : level === 'PD' ? viewModel.current?.pratyantardasha : undefined,
    viewModel.asOf);
  const label = (period: TimelinePeriod, level: TimelineLevel) => t('timeline.periodLabel', { level: t(`timeline.level.${level}`), planet: planetName(period.planet) });
  const status = (period: TimelinePeriod, level: TimelineLevel) => {
    const relation = periodRelation(period, level, viewModel.asOf);
    return relation ? t(`timeline.relation.${relation}`) : t('common:notAvailable');
  };
  const renderPeriods = (periods: readonly TimelinePeriod[], level: TimelineLevel): React.ReactNode => (
    <ol className="space-y-2 min-w-0">
      {periods.map((period, index) => {
        const id = period.id;
        const children = suppliedChildren(period, level);
        const next = childLevel[level];
        const expanded = !!id && (level === 'MD' ? expandedMahadashaIds : level === 'AD' ? expandedAntardashaIds : expandedLowerIds).has(id);
        const controls = id ? `${prefix}-${encodeURIComponent(id)}` : undefined;
        const toggle = () => {
          if (!id) return;
          const setter = level === 'MD' ? setExpandedMahadashaIds : level === 'AD' ? setExpandedAntardashaIds : setExpandedLowerIds;
          setter(previous => togglePeriodId(previous, id));
        };
        return <li key={id ?? JSON.stringify([level, period.planet, period.start, period.end, index])}
          className={`min-w-0 border rounded-lg p-2 sm:p-3 space-y-2 ${active(period, level) ? 'border-ca-primary bg-ca-primary/10' : 'border-ca-border bg-ca-bg/40'}`}>
          <div className="flex flex-wrap items-center gap-2">
            {id && next && children.length > 0 && <button type="button" aria-expanded={expanded} aria-controls={controls}
              aria-label={t(expanded ? 'timeline.collapse' : 'timeline.expand', { period: label(period, level) })}
              className="border border-ca-border rounded px-2 py-1 focus-visible:ring-2 focus-visible:ring-ca-primary" onClick={toggle}>{expanded ? '−' : '+'}</button>}
            {id ? <button type="button" aria-pressed={selectedPeriodId === id} aria-current={active(period, level) ? 'true' : undefined}
              className="font-semibold break-words min-w-0 text-left focus-visible:ring-2 focus-visible:ring-ca-primary"
              onClick={() => setSelectedPeriodId(id)}>{label(period, level)}</button> :
              <span aria-current={active(period, level) ? 'true' : undefined} className="font-semibold break-words">{label(period, level)}</span>}
            <span className="text-xs text-ca-text-muted">{status(period, level)}</span>
          </div>
          <p className="text-xs text-ca-text-muted break-words">{dates(period.start)} – {dates(period.end)}</p>
          {period.durationYears !== undefined && Number.isFinite(period.durationYears) && <p className="text-xs">{t('timeline.duration', { years: formatNumber(period.durationYears, language, { maximumFractionDigits: 6 }) })}</p>}
          {'index' in period && period.index !== undefined && <p className="text-xs">{t('timeline.index', { index: period.index })}</p>}
          {(level === 'MD' || level === 'AD') && children.length === 0 && <p className="text-xs text-ca-text-muted">{t('timeline.noChildren', { level: t(`timeline.level.${next}`) })}</p>}
          {next && children.length > 0 && <div id={controls} hidden={!!id && !expanded} className="ml-1 sm:ml-3 pl-2 sm:pl-3 border-l border-ca-border">
            {(!id || expanded) && renderPeriods(children, next)}
          </div>}
        </li>;
      })}
    </ol>
  );
  return <>
    <p className="text-xs text-ca-text-muted">{t('timeline.asOf', { date: dates(viewModel.asOf) })} · {t('timeline.utcConvention')}</p>
    {renderPeriods(viewModel.timeline.periods, 'MD')}
    {selected && <section aria-label={t('timeline.details')} className="border border-ca-border rounded-lg p-3 space-y-2 break-words">
      <h3 className="font-semibold">{t('timeline.details')}</h3>
      <p>{label(selected.period, selected.level)}</p>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
        <div><dt>{t('timeline.start')}</dt><dd>{dates(selected.period.start)}</dd></div>
        <div><dt>{t('timeline.end')}</dt><dd>{dates(selected.period.end)}</dd></div>
        <div><dt>{t('timeline.status')}</dt><dd>{status(selected.period, selected.level)}</dd></div>
        <div><dt>{t('timeline.active')}</dt><dd>{t(active(selected.period, selected.level) ? 'timeline.yes' : 'timeline.no')}</dd></div>
        {selected.period.durationYears !== undefined && Number.isFinite(selected.period.durationYears) && <div><dt>{t('timeline.durationLabel')}</dt><dd>{t('timeline.duration', { years: formatNumber(selected.period.durationYears, language, { maximumFractionDigits: 6 }) })}</dd></div>}
      </dl>
      <button type="button" className="text-sm underline focus-visible:ring-2 focus-visible:ring-ca-primary" onClick={() => setSelectedPeriodId(null)}>{t('timeline.clear')}</button>
    </section>}
  </>;
}

export function DashaTimeline({ viewModel, projectionStatus, onRetry }: DashaTimelineProps) {
  const { t } = useTranslation('dasha');
  const completeness = viewModel?.timeline.completeness?.status;
  const failed = projectionStatus === 'ERROR';
  const retrying = projectionStatus === 'RETRYING';
  const hasPeriods = !!viewModel && viewModel.timeline.availability !== 'UNAVAILABLE' &&
    viewModel.timeline.periods.length > 0;
  const invalidCompleteness = completeness === 'INVALID_HORIZON' || completeness === 'INVALID_TIMELINE';
  // The builder emits INVALID_TIMELINE only when isCompleteDashaTimeline rejects the
  // supplied sequence, so those periods are not trustworthy data; INVALID_HORIZON
  // invalidates only the requested range and keeps supplied periods displayable.
  const periodsRejected = invalidCompleteness && completeness === 'INVALID_TIMELINE';
  const displayablePeriods = hasPeriods && !periodsRejected;
  return <section aria-label={t('timeline.title')} className="bg-ca-surface/70 border border-ca-border rounded-2xl p-3 sm:p-6 space-y-3 min-w-0 text-ca-text">
    <h2 className="font-semibold text-base">{t('timeline.title')}</h2>
    {(failed || retrying) && <div aria-live="polite" className="space-y-2 text-sm text-ca-text-muted">
      {failed && <p>{t('timeline.failed')}</p>}
      {retrying && <p role="status" aria-live="polite">{t('timeline.retrying')}</p>}
      {onRetry && <button type="button" disabled={retrying} onClick={() => void onRetry()} className="border border-ca-border rounded px-3 py-2 focus-visible:ring-2 focus-visible:ring-ca-primary disabled:opacity-50">{t('timeline.retry')}</button>}
    </div>}
    {completeness && <p className="text-sm text-ca-text-muted">{t(`timeline.completeness.${completeness}`)}</p>}
    {!viewModel ? <p className="text-sm text-ca-text-muted">{t('timeline.missing')}</p> : !displayablePeriods ?
      <p className="text-sm text-ca-text-muted">{t(periodsRejected ? 'timeline.invalidTimeline' : 'timeline.unavailable')}</p> : <>
        {(viewModel.timeline.availability === 'PARTIAL' || viewModel.availability === 'PARTIAL') && <p className="text-sm text-ca-text-muted">{t('timeline.partial')}</p>}
        <TimelineContent key={viewModel.asOf} viewModel={viewModel} />
      </>}
  </section>;
}
