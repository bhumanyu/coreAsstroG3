import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AiExplanationResult } from '../../ai/product/aiExplanationTypes';
import { AI04_DEFAULT_PREFERENCES, createAi04Presentation, type Ai04Preferences } from '../../ai/experience/ai04Presentation';
import { evaluateAi04Result } from '../../ai/experience/ai04Evaluation';
import { createAi04FeedbackEvent } from '../../ai/experience/ai04Feedback';
import type { Ai04FeedbackRating, Ai04FeedbackSink } from '../../ai/experience/ai04Feedback';
import { AiExplanationEvidenceList } from './AiExplanationEvidenceList';

export interface Ai04ExplanationExperienceProps {
  readonly result: AiExplanationResult;
  readonly feedbackSink?: Ai04FeedbackSink;
}
export const Ai04ExplanationExperience: React.FC<Ai04ExplanationExperienceProps> = ({ result, feedbackSink }) => {
  const { t } = useTranslation('reports');
  const [preferences, setPreferences] = useState<Ai04Preferences>(() => ({
    ...AI04_DEFAULT_PREFERENCES,
    detail: result.kind === 'SUCCESS' && (result.status === 'PARTIAL' ||
      (result.supportingEvidence.length > 0 && result.challengingEvidence.length > 0))
      ? 'COMPLETE' : AI04_DEFAULT_PREFERENCES.detail
  }));
  const [rating, setRating] = useState<Ai04FeedbackRating | null>(null);
  const submitted = useRef(false);
  const submitting = useRef(false);
  const [submittingState, setSubmittingState] = useState(false);
  const [feedbackFailed, setFeedbackFailed] = useState(false);
  const evidenceId = React.useId();
  const titleId = React.useId();
  const p = createAi04Presentation(result, preferences);
  const q = evaluateAi04Result(result);
  const count = q.supportingEvidenceCount + q.challengingEvidenceCount;
  const badge = !q.grounded ? 'ai04.ungrounded' : q.claimValidationOutcome === 'PARTIAL' ? 'ai04.partiallyValidated' : q.claimValidationOutcome === 'PASS' ? 'ai04.validated' : 'ai04.evidenceGrounded';
  const submit = async (value: Ai04FeedbackRating) => {
    if (!feedbackSink || submitted.current || submitting.current) return;
    submitting.current = true;
    setSubmittingState(true);
    setFeedbackFailed(false);
    // Acknowledge only a successful host callback; no client persistence.
    try {
      await feedbackSink(createAi04FeedbackEvent(result, value));
      submitted.current = true;
      setRating(value);
    } catch {
      setFeedbackFailed(true);
    } finally {
      submitting.current = false;
      setSubmittingState(false);
    }
  };
  return (
    <section data-testid="ai04-explanation-experience" aria-labelledby={titleId} className="mt-4 rounded-xl border border-ca-border bg-ca-bg/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="font-semibold text-ca-text">{t(p.titleKey)}</h3>
        <span className={q.grounded ? 'text-xs text-emerald-300' : 'text-xs text-amber-300'}>{t(badge)}</span>
      </div>
      <p className="text-xs text-ca-text-muted">{t('ai04.authorityNote')}</p>
      {result.kind === 'SUCCESS' && (
        <div role="group" aria-label={t('ai04.detailPreference')} className="flex gap-2">
          {(['CONCISE', 'COMPLETE'] as const).map(detail => (
            <button key={detail} type="button" aria-pressed={preferences.detail === detail} onClick={() => setPreferences(previous => ({ ...previous, detail }))} className="rounded-lg border border-ca-border px-3 py-1 text-xs text-ca-text aria-pressed:border-ca-primary">
              {t(detail === 'CONCISE' ? 'ai04.concise' : 'ai04.complete')}
            </button>
          ))}
        </div>
      )}
      {p.hasCompleteDetail && preferences.detail === 'CONCISE' && (
        <p role="status" className="text-xs font-medium text-amber-300">{t('ai04.summaryOnly')}</p>
      )}
      <p data-testid="ai04-explanation-text" className="whitespace-pre-wrap text-sm leading-relaxed text-ca-text">{p.text}</p>
      {result.kind === 'SUCCESS' && count > 0 && (
        <>
          <button type="button" aria-expanded={preferences.showEvidence} aria-controls={evidenceId} onClick={() => setPreferences(previous => ({ ...previous, showEvidence: !previous.showEvidence }))} className="text-sm font-medium text-ca-primary">
            {t(preferences.showEvidence ? 'ai04.hideEvidence' : 'ai04.showEvidence', { count })}
          </button>
          <div id={evidenceId} hidden={!preferences.showEvidence} className="space-y-3">
            {preferences.showEvidence && p.supportingEvidence.length > 0 && <AiExplanationEvidenceList title={t('lifeAnalysis.supportingFactors')} items={p.supportingEvidence} variant="supporting" />}
            {preferences.showEvidence && p.challengingEvidence.length > 0 && <AiExplanationEvidenceList title={t('lifeAnalysis.challengingFactors')} items={p.challengingEvidence} variant="challenging" />}
          </div>
        </>
      )}
      <details className="text-xs text-ca-text-muted">
        <summary className="cursor-pointer">{t('ai04.technicalDetails')}</summary>
        <dl className="mt-2 space-y-1">
          <div><dt className="inline">{t('ai04.claimValidation')}: </dt><dd data-testid="ai04-claim-validation" data-outcome={q.claimValidationOutcome} className="inline">{t('ai04.validation.' + q.claimValidationOutcome)}</dd></div>
          <div><dt className="inline">{t('ai04.acceptedClaims')}: </dt><dd data-testid="ai04-accepted-claims" className="inline">{q.acceptedClaimCount}</dd></div>
          <div><dt className="inline">{t('ai04.rejectedClaims')}: </dt><dd className="inline">{q.rejectedClaimCount}</dd></div>
          <div><dt className="inline">{t('ai04.unresolvedEvidence')}: </dt><dd className="inline">{q.unresolvedEvidenceCount}</dd></div>
        </dl>
        {q.codes.length > 0 && <ul className="mt-2 list-disc pl-4">{q.codes.map(code => <li key={code}>{code}</li>)}</ul>}
      </details>
      {result.kind === 'SUCCESS' && feedbackSink && (
        <div role="group" aria-label={t('ai04.feedback')} className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-ca-text-muted">{t('ai04.feedback')}</span>
          <button type="button" disabled={rating !== null || submittingState} aria-pressed={rating === 'HELPFUL'} onClick={() => submit('HELPFUL')} className="rounded-lg border border-ca-border px-3 py-1 text-xs text-ca-text">{t('ai04.helpful')}</button>
          <button type="button" disabled={rating !== null || submittingState} aria-pressed={rating === 'NOT_HELPFUL'} onClick={() => submit('NOT_HELPFUL')} className="rounded-lg border border-ca-border px-3 py-1 text-xs text-ca-text">{t('ai04.notHelpful')}</button>
          {rating !== null && <span role="status" className="text-xs text-ca-text-muted">{t('ai04.feedbackThanks')}</span>}
          {feedbackFailed && <span role="alert" className="text-xs text-amber-300">{t('ai04.feedbackFailed')}</span>}
        </div>
      )}
    </section>
  );
};
