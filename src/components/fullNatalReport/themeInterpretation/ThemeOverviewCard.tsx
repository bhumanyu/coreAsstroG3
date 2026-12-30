import React from 'react';
import { useTranslation } from 'react-i18next';
import { EvidenceConfidence } from '../../../engine/themeInterpretation/themeInterpretationTypes';
import { ThemeStatusBadge } from './ThemeStatusBadge';
import { ThemeConfidenceBadge } from './ThemeConfidenceBadge';
import { Award, AlertTriangle, Compass, Clock } from 'lucide-react';

interface ThemeOverviewCardProps {
  readonly title: string;
  readonly status: string;
  readonly confidence: EvidenceConfidence | string;
  readonly summary: string;
  readonly keySupportingFactors: readonly string[];
  readonly keyChallengingFactors: readonly string[];
  readonly keyConditionalFactors?: readonly string[];
  readonly id?: string;
}

export const ThemeOverviewCard: React.FC<ThemeOverviewCardProps> = ({
  title,
  status,
  confidence,
  summary,
  keySupportingFactors,
  keyChallengingFactors,
  keyConditionalFactors,
  id
}) => {
  const { t } = useTranslation('reports');
  const safeSupport = [...(keySupportingFactors || [])];
  const safeChallenges = [...(keyChallengingFactors || [])];
  const safeConditional = [...(keyConditionalFactors || [])];

  return (
    <div
      id={id}
      className="bg-ca-bg/80 border border-ca-border rounded-xl p-5 space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-ca-primary" />
            <h3 className="text-base font-bold font-serif-astro text-ca-text">
              {title}
            </h3>
          </div>
          <p className="text-xs text-ca-text-muted">
            {t('fullNatal.components.themeOverview.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeConfidenceBadge confidence={confidence} />
          <ThemeStatusBadge status={status} />
        </div>
      </div>

      {/* Synthesis Summary */}
      <div className="bg-ca-surface/60 p-4 rounded-xl border border-ca-border/80">
        <h4 className="text-xs font-mono-code font-bold uppercase text-ca-primary mb-1.5">
          {t('fullNatal.components.themeOverview.synthesisTitle')}
        </h4>
        <p className="text-sm text-ca-text leading-relaxed font-sans font-normal">
          {summary}
        </p>
      </div>

      {/* Key Factors Summary Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-1">
        {/* Supporting Factors */}
        <div className="bg-emerald-950/20 p-3 rounded-lg border border-emerald-500/20 space-y-2">
          <div className="text-xs font-mono-code font-bold uppercase text-emerald-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> {t('fullNatal.components.themeOverview.supportingTitle')}
            </span>
            <span>({safeSupport.length})</span>
          </div>
          {safeSupport.length > 0 ? (
            <ul className="space-y-1 text-ca-text-muted">
              {safeSupport.map((f, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-emerald-400 mt-0.5">•</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ca-text-muted italic text-[11px]">
              {t('fullNatal.components.themeOverview.supportingEmpty')}
            </p>
          )}
        </div>

        {/* Challenging Factors */}
        <div className="bg-rose-950/20 p-3 rounded-lg border border-rose-500/20 space-y-2">
          <div className="text-xs font-mono-code font-bold uppercase text-rose-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> {t('fullNatal.components.themeOverview.challengingTitle')}
            </span>
            <span>({safeChallenges.length})</span>
          </div>
          {safeChallenges.length > 0 ? (
            <ul className="space-y-1 text-ca-text-muted">
              {safeChallenges.map((f, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-rose-400 mt-0.5">•</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ca-text-muted italic text-[11px]">
              {t('fullNatal.components.themeOverview.challengingEmpty')}
            </p>
          )}
        </div>

        {/* Conditional / Timing Factors */}
        <div className="bg-amber-950/20 p-3 rounded-lg border border-amber-500/20 space-y-2 md:col-span-2 lg:col-span-1">
          <div className="text-xs font-mono-code font-bold uppercase text-amber-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {t('fullNatal.components.themeOverview.conditionalTitle')}
            </span>
            <span>({safeConditional.length})</span>
          </div>
          {safeConditional.length > 0 ? (
            <ul className="space-y-1 text-ca-text-muted">
              {safeConditional.map((f, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-amber-400 mt-0.5">•</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ca-text-muted italic text-[11px]">
              {t('fullNatal.components.themeOverview.conditionalEmpty')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
