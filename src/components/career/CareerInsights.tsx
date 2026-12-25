import React from 'react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';
import type { CareerInsightsViewModel, CareerInsightFactor } from '../../product/analysis/careerInsightsViewModel';

export interface CareerInsightsProps {
  readonly model: CareerInsightsViewModel;
  readonly onOpenDetailedAnalysis: () => void;
  readonly onOpenTechnicalEvidence: () => void;
  readonly onOpenReasoning?: () => void;
}

const Panel: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5 sm:p-6 space-y-4">
    <h2 className="text-base font-semibold text-ca-text">{title}</h2>
    {children}
  </section>
);

const FactorList: React.FC<{ items: readonly CareerInsightFactor[]; empty: string; partial: string }> = ({ items, empty, partial }) => (
  items.length ? <ul className="grid gap-3 sm:grid-cols-2">
    {items.map(({ evidence, eligibility }) => <li key={evidence.id} className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-2">
      <h3 className="text-sm font-semibold text-ca-text">{evidence.title}</h3>
      <p className="text-sm leading-relaxed text-ca-text-muted">{evidence.explanation}</p>
      {eligibility === 'PARTIAL' && <p className="text-xs text-ca-text-muted">{partial}</p>}
    </li>)}
  </ul> : <p className="text-sm text-ca-text-muted">{empty}</p>
);

export const CareerInsights: React.FC<CareerInsightsProps> = ({ model, onOpenDetailedAnalysis, onOpenTechnicalEvidence, onOpenReasoning }) => {
  const { t } = useTranslation('career');
  const { t: te } = useTranslation('enums');
  const statusCopy: Record<string, string> = {
    STRONGLY_SUPPORTED: t('insights.verdict.stronglySupported'),
    SUPPORTED: t('insights.verdict.supported'),
    CONDITIONALLY_SUPPORTED: t('insights.verdict.conditionallySupported'),
    MIXED: t('insights.verdict.mixed'),
    CHALLENGED: t('insights.verdict.challenged'),
    INSUFFICIENT_DATA: t('insights.verdict.insufficient')
  };
  const verdict = model.outlook.finalStatus ? statusCopy[String(model.outlook.finalStatus)] ?? t('insights.verdict.unavailable') : t('insights.verdict.unavailable');
  const confidence = enumLabel(te, 'productConfidence', model.outlook.confidence);
  const natalStrength = enumLabel(te, 'promiseStrength', model.outlook.natalStrength);
  const natalConfidence = enumLabel(te, 'productConfidence', model.outlook.natalConfidence);
  const expressionQualified = model.expression.candidates.filter(item => item.qualificationStatus === 'QUALIFIED');
  const professionFamilies = model.profession.candidates.map(item => item.family);
  const periods = model.dasha.periods;
  const timingWindows = model.axes?.timing.result?.candidateWindows ?? [];
  const eventWindows = model.eventTimeline?.genericWindows ?? [];

  return <div className="space-y-5">
    <Panel title={t('insights.outlook.title')}>
      <div className="space-y-3">
        <p className="text-xl font-semibold text-ca-text">{verdict}</p>
        {model.outlook.verdictExists ? <p className="text-sm text-ca-text-muted">{t('insights.outlook.c11Owned')}</p> : <p className="text-sm text-ca-text-muted">{t('insights.outlook.noVerdict')}</p>}
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-lg border border-ca-border px-3 py-2">{t('insights.outlook.confidence')}: {confidence}</span>
          {model.outlook.finalDirection && <span className="rounded-lg border border-ca-border px-3 py-2">{t('insights.outlook.direction')}: {model.outlook.finalDirection}</span>}
          {model.outlook.finalStrength && <span className="rounded-lg border border-ca-border px-3 py-2">{t('insights.outlook.strength')}: {model.outlook.finalStrength}</span>}
        </div>
        <div className="rounded-xl bg-ca-bg/50 p-4 space-y-1">
          <h3 className="text-sm font-semibold text-ca-text">{t('insights.outlook.natalContext')}</h3>
          <p className="text-sm text-ca-text-muted">{t('insights.outlook.natalStrength')}: {natalStrength} · {t('insights.outlook.confidence')}: {natalConfidence}</p>
          {model.outlook.natalHeadline && <p className="text-sm text-ca-text-muted">{model.outlook.natalHeadline}</p>}
        </div>
        {model.outlook.p4Available && (model.outlook.p4Summary || model.outlook.p4Explanation) && <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('insights.outlook.explanation')}</h3>
          {model.outlook.p4Summary && <p className="text-sm text-ca-text-muted">{model.outlook.p4Summary}</p>}
          {model.outlook.p4Explanation && <p className="text-sm text-ca-text-muted">{model.outlook.p4Explanation}</p>}
        </div>}
        <p className="text-xs text-ca-text-muted">{model.outlook.coverageComplete ? t('insights.outlook.coverageComplete') : t('insights.outlook.coverageNotComplete')}</p>
        {model.outlook.p4Limitations.length > 0 && <ul className="list-disc pl-5 text-xs text-ca-text-muted">{model.outlook.p4Limitations.map((item, index) => <li key={index}>{item}</li>)}</ul>}
      </div>
    </Panel>

    <Panel title={t('insights.strengths.title')}>
      <FactorList items={model.strengths} empty={t('insights.strengths.empty')} partial={t('insights.partialAssessment')} />
      {model.manifestations.length > 0 && <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.strengths.natalManifestations')}</h3><ul className="list-disc pl-5 text-sm text-ca-text-muted">{model.manifestations.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
    </Panel>

    <Panel title={t('insights.challenges.title')}>
      <FactorList items={model.challenges} empty={t('insights.challenges.empty')} partial={t('insights.partialAssessment')} />
      <div className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-1">
        <h3 className="text-sm font-semibold text-ca-text">{t('insights.challenges.risk')}</h3>
        <p className="text-sm text-ca-text-muted">{model.riskAssessment ? t('insights.challenges.riskValue', { value: model.riskAssessment }) : t('insights.challenges.riskUnavailable')}</p>
        <p className="text-xs text-ca-text-muted">{t('insights.challenges.riskBoundary')}</p>
      </div>
    </Panel>

    <Panel title={t('insights.direction.title')}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.expression')}</h3>
          {model.expression.primaryStyle && <p className="text-sm text-ca-text-muted">{model.expression.primaryStyle}</p>}
          {model.expression.leadershipPotential && <p className="text-sm text-ca-text-muted">{model.expression.leadershipPotential}</p>}
          {model.expression.secondaryTraits.map((item, i) => <p key={i} className="text-sm text-ca-text-muted">{item}</p>)}
          {model.expression.candidates.length > 0 ? <ul className="list-disc pl-5 text-sm text-ca-text-muted">{model.expression.candidates.map(item => <li key={item.expressionId}>{item.expressionType} — {t('insights.direction.qualification.' + item.qualificationStatus.toLowerCase())}</li>)}</ul> : <p className="text-sm text-ca-text-muted">{model.expression.status === 'EXECUTED_NO_CANDIDATES' ? t('insights.direction.expressionEmpty') : t('insights.direction.unavailable')}</p>}
          {expressionQualified.length > 0 && <p className="text-xs text-ca-text-muted">{t('insights.direction.qualifiedCount', { count: expressionQualified.length })}</p>}
        </div>
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.d10')}</h3>
          <p className="text-sm text-ca-text-muted">{model.d10.relationship === 'UNAVAILABLE' ? t('insights.direction.unavailable') : t('insights.direction.d10Relationship', { value: String(model.d10.relationship) })}</p>
          {model.d10.statement && <p className="text-sm text-ca-text-muted">{model.d10.statement}</p>}
        </div>
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.professions')}</h3>
          {professionFamilies.length ? <ul className="list-disc pl-5 text-sm text-ca-text-muted">{professionFamilies.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p className="text-sm text-ca-text-muted">{t('insights.direction.unavailable')}</p>}
          <p className="text-xs text-ca-text-muted">{t('insights.direction.rankingStatus')}: {model.profession.ranking.status === 'AVAILABLE' ? t('insights.direction.rankingAvailable') : t('insights.direction.rankingUnavailable')}</p>
        </div>
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.pathways')}</h3>
          {model.pathways ? <><p className="text-sm text-ca-text-muted">{model.pathways.statement}</p><p className="text-xs text-ca-text-muted">{t('insights.direction.pathwayStatus')}: {String(model.pathways.status)}</p></> : <p className="text-sm text-ca-text-muted">{t('insights.direction.unavailable')}</p>}
        </div>
      </div>
      <p className="text-xs text-ca-text-muted">{t('insights.direction.candidateBoundary')}</p>
    </Panel>

    <Panel title={t('insights.timing.title')}>
      <div className="space-y-3">
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.dasha')}</h3>
          <p className="text-sm text-ca-text-muted">{model.dasha.currentActivation ?? t('insights.timing.unavailable')}</p>
          {periods.length > 0 && <div className="grid gap-2 sm:grid-cols-3">{periods.map((p, i) => <div key={p.level + String(i)} className="rounded-xl border border-ca-border p-3"><p className="text-xs font-semibold text-ca-text">{t('ui.dasha.levels.' + p.level)} · {p.planet ?? t('ui.dasha.unknownPlanet')}</p><p className="text-xs text-ca-text-muted">{p.start ?? '—'} – {p.end ?? '—'}</p><p className="text-xs text-ca-text-muted">{p.statement ?? String(p.effect)}</p>{p.conditionAssessment === 'PARTIAL' && <p className="text-xs text-ca-text-muted">{t('insights.partialAssessment')}</p>}</div>)}</div>}
        </div>
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.indicative')}</h3>
          {timingWindows.length ? timingWindows.map((w, i) => <p key={i} className="text-sm text-ca-text-muted">{w.level} · {w.planet ?? ''} · {w.dated ? w.start + ' – ' + w.end : t('insights.timing.untimed')}</p>) : <p className="text-sm text-ca-text-muted">{t('insights.timing.noIndicative')}</p>}
        </div>
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.events')}</h3>
          {eventWindows.length ? eventWindows.map((w, i) => <p key={i} className="text-sm text-ca-text-muted">{w.genericType} · {String(w.timing.type)}</p>) : <p className="text-sm text-ca-text-muted">{t('insights.timing.noEvents')}</p>}
        </div>
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.transit')}</h3><p className="text-sm text-ca-text-muted">{model.transit.statement ?? t('insights.timing.unavailable')}</p></div>
        <p className="text-xs text-ca-text-muted">{t('insights.timing.boundary')}</p>
      </div>
    </Panel>

    <nav aria-label={t('insights.navigation')} className="flex flex-wrap gap-3">
      <button type="button" onClick={onOpenDetailedAnalysis} className="rounded-xl border border-ca-border px-4 py-2 text-sm text-ca-text hover:bg-ca-surface-raised">{t('insights.openDetailed')}</button>
      <button type="button" onClick={onOpenTechnicalEvidence} className="rounded-xl border border-ca-border px-4 py-2 text-sm text-ca-text hover:bg-ca-surface-raised">{t('insights.openTechnical')}</button>
      {onOpenReasoning && <button type="button" onClick={onOpenReasoning} className="rounded-xl border border-ca-border px-4 py-2 text-sm text-ca-text hover:bg-ca-surface-raised">{t('ui.conclusion.traceReasoning')}</button>}
    </nav>
  </div>;
};
