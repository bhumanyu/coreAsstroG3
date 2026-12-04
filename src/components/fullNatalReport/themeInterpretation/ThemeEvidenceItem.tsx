import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ThemeInterpretationEvidence
} from '../../../engine/themeInterpretation/themeInterpretationTypes';
import {
  getEffectStyle
} from './themeUiUtils';
import { Award, AlertTriangle, HelpCircle, ChevronRight } from 'lucide-react';
import { enumLabel } from '../../../i18n/enumLabels';

interface ThemeEvidenceItemProps {
  readonly evidence: ThemeInterpretationEvidence<any>;
  readonly id?: string;
}

export const ThemeEvidenceItem: React.FC<ThemeEvidenceItemProps> = ({
  evidence,
  id
}) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const effectStyle = getEffectStyle(evidence.effect);
  const effectLabel = enumLabel(tEnum, 'themeEvidenceEffect', evidence.effect);
  const priorityLabel = enumLabel(tEnum, 'themeEvidencePriority', evidence.priority);
  const strengthLabel = enumLabel(tEnum, 'themeEvidenceStrength', evidence.strength);

  const getEffectIcon = () => {
    switch (evidence.effect) {
      case 'SUPPORT':
        return <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'CHALLENGE':
        return <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      case 'NEUTRAL':
      default:
        return <HelpCircle className="w-3.5 h-3.5 text-ca-text-muted shrink-0" />;
    }
  };

  return (
    <div
      id={id}
      className="bg-ca-surface/70 border border-ca-border rounded-lg p-3 space-y-2 text-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2 flex-1">
          <div className="mt-0.5">{getEffectIcon()}</div>
          <div className="space-y-1">
            <p className="text-ca-text font-medium leading-relaxed font-sans">
              {evidence.statement}
            </p>
            {evidence.conditional && (
              <span className="inline-block text-[10px] font-mono-code text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                {t('fullNatal.components.themeEvidence.conditionalActivation')}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            aria-label={t('fullNatal.components.themeEvidence.effect', { value: effectLabel })}
            className={`px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase border ${effectStyle.bg} ${effectStyle.text} ${effectStyle.border}`}
          >
            {effectLabel}
          </span>
          <span
            aria-label={t('fullNatal.components.themeEvidence.strength', { value: strengthLabel })}
            className="px-2 py-0.5 rounded text-[10px] font-mono-code bg-ca-surface-raised text-ca-text-muted border border-ca-border uppercase"
          >
            {strengthLabel}
          </span>
          <span
            aria-label={t('fullNatal.components.themeEvidence.priority', { value: priorityLabel })}
            className="px-2 py-0.5 rounded text-[10px] font-mono-code bg-ca-primary-soft/40 text-ca-primary border border-ca-primary/20 uppercase"
          >
            {priorityLabel}
          </span>
        </div>
      </div>

      {/* Planets and Houses */}
      {((evidence.planets && evidence.planets.length > 0) ||
        (evidence.houses && evidence.houses.length > 0)) && (
        <div className="flex flex-wrap gap-2 text-[11px] pt-1 text-ca-text-muted font-mono-code">
          {evidence.planets && evidence.planets.length > 0 && (
            <span>
              {t('fullNatal.components.themeEvidence.planets')} <span className="text-ca-text font-semibold">{evidence.planets.join(', ')}</span>
            </span>
          )}
          {evidence.houses && evidence.houses.length > 0 && (
            <span>
              {t('fullNatal.components.themeEvidence.houses')} <span className="text-ca-text font-semibold">{evidence.houses.map((h) => `${h}H`).join(', ')}</span>
            </span>
          )}
        </div>
      )}

      {/* Factors */}
      {evidence.factors && evidence.factors.length > 0 && (
        <div className="space-y-1 pt-1 border-t border-ca-border/80">
          <div className="text-[10px] font-mono-code text-ca-text-muted uppercase tracking-wider font-semibold">
            {t('fullNatal.components.themeEvidence.contributingFactors')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {evidence.factors.map((factor, idx) => (
              <div
                key={idx}
                className="bg-ca-bg/60 rounded px-2 py-1 border border-ca-border/80 text-[11px] flex items-start justify-between gap-1"
              >
                <div className="space-y-0.5">
                  <span className="text-ca-text-muted font-medium block">{factor.label}:</span>
                  <span className="text-ca-text">{factor.value}</span>
                </div>
                <span
                  className={`text-[9px] font-mono-code uppercase px-1 py-0.2 rounded shrink-0 ${
                    factor.role === 'PRIMARY'
                      ? 'bg-ca-primary/20 text-ca-primary border border-ca-primary/30'
                      : factor.role === 'CONFIRMATION'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : factor.role === 'CONFLICT'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-ca-surface-raised text-ca-text-muted'
                  }`}
                >
                  {factor.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Technical Evidence */}
      <details
        id={`${id || evidence.id}-technical`}
        className="pt-1 text-[11px] text-ca-text-muted group"
      >
        <summary className="cursor-pointer font-mono-code text-[10px] text-ca-text-muted hover:text-ca-text-muted flex items-center gap-1 select-none">
          <ChevronRight className="w-3 h-3 group-open:rotate-90 transition-transform" />
          {t('fullNatal.components.themeEvidence.technicalRuleDetails', { ruleId: evidence.ruleId })}
        </summary>
        <div className="mt-1.5 p-2 bg-ca-bg/80 rounded border border-ca-border font-mono-code text-[10px] space-y-1 text-ca-text-muted">
          <div>{t('fullNatal.components.themeEvidence.ruleId')} <span className="text-ca-text">{evidence.ruleId}</span></div>
          <div>{t('fullNatal.components.themeEvidence.evidenceId')} <span className="text-ca-text">{evidence.id}</span></div>
          <div>{t('fullNatal.components.themeEvidence.family')} <span className="text-ca-text">{evidence.evidenceFamily}</span></div>
          {evidence.dimension && <div>{t('fullNatal.components.themeEvidence.dimension')} <span className="text-ca-text">{evidence.dimension}</span></div>}
        </div>
      </details>
    </div>
  );
};
