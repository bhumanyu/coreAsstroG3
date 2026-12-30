import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  WealthSubthemeKey,
  WealthSubthemeSummary
} from '../../../engine/themeInterpretation/wealthThemeInterpretationTypes';
import { Award, AlertTriangle, Coins, TrendingUp, Sparkles, Flame } from 'lucide-react';

interface WealthSubthemeGridProps {
  readonly subthemes: Readonly<Record<WealthSubthemeKey, WealthSubthemeSummary>>;
  readonly id?: string;
}

export const WealthSubthemeGrid: React.FC<WealthSubthemeGridProps> = ({
  subthemes,
  id = 'wealth-subtheme-grid'
}) => {
  const { t } = useTranslation('reports');
  if (!subthemes) return null;

  const getSubthemeIcon = (key: WealthSubthemeKey) => {
    switch (key) {
      case 'ACCUMULATION':
        return <Coins className="w-4 h-4 text-amber-400" />;
      case 'GAINS':
        return <TrendingUp className="w-4 h-4 text-emerald-400" />;
      case 'FORTUNE':
        return <Sparkles className="w-4 h-4 text-ca-primary" />;
      case 'SPECULATION':
        return <Flame className="w-4 h-4 text-rose-400" />;
    }
  };

  const getStatusBadge = (status: 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL') => {
    const statusKey = {
      SUPPORT: 'supportive',
      CHALLENGE: 'challenged',
      MIXED: 'mixed',
      NEUTRAL: 'neutral'
    }[status];
    const statusLabel = t(`fullNatal.components.themeEvidence.${statusKey}`);
    const badgeClass = 'px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase border';
    switch (status) {
      case 'SUPPORT':
        return (
          <span
            aria-label={t('fullNatal.components.themeEvidence.pillarStatus', { status: statusLabel })}
            className={`${badgeClass} bg-emerald-500/10 text-emerald-300 border-emerald-500/30`}
          >
            {statusLabel}
          </span>
        );
      case 'CHALLENGE':
        return (
          <span
            aria-label={t('fullNatal.components.themeEvidence.pillarStatus', { status: statusLabel })}
            className={`${badgeClass} bg-rose-500/10 text-rose-300 border-rose-500/30`}
          >
            {statusLabel}
          </span>
        );
      case 'MIXED':
        return (
          <span
            aria-label={t('fullNatal.components.themeEvidence.pillarStatus', { status: statusLabel })}
            className={`${badgeClass} bg-amber-500/10 text-amber-300 border-amber-500/30`}
          >
            {statusLabel}
          </span>
        );
      case 'NEUTRAL':
      default:
        return (
          <span
            aria-label={t('fullNatal.components.themeEvidence.pillarStatus', { status: statusLabel })}
            className={`${badgeClass} bg-ca-surface-raised text-ca-text-muted border-ca-border uppercase`}
          >
            {statusLabel}
          </span>
        );
    }
  };

  const subthemeList: WealthSubthemeSummary[] = [
    subthemes.ACCUMULATION,
    subthemes.GAINS,
    subthemes.FORTUNE,
    subthemes.SPECULATION
  ].filter(Boolean);

  return (
    <div id={id} className="space-y-3">
      <div className="flex items-center justify-between pb-1 border-b border-ca-border">
        <h4 className="text-xs font-mono-code font-bold uppercase text-ca-text-muted flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-amber-400" /> {t('fullNatal.components.wealthSubthemes.title')}
        </h4>
        <span className="text-[11px] font-mono-code text-ca-text-muted">
          {t('fullNatal.components.wealthSubthemes.description')}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {subthemeList.map((st) => (
          <div
            key={st.key}
            id={`${id}-${st.key.toLowerCase()}`}
            className="bg-ca-bg/70 border border-ca-border rounded-xl p-4 space-y-2.5 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-ca-surface rounded-lg border border-ca-border">
                    {getSubthemeIcon(st.key)}
                  </div>
                  <div>
                    <h5 className="text-sm font-bold font-serif-astro text-ca-text">
                      {st.title}
                    </h5>
                    <span className="text-[10px] font-mono-code text-ca-text-muted">
                      {t('fullNatal.components.wealthSubthemes.houseFocus', { number: st.houseNumber })}
                    </span>
                  </div>
                </div>

                {getStatusBadge(st.status)}
              </div>

              <p className="text-xs text-ca-text-muted font-sans leading-relaxed pt-1">
                {st.summaryStatement}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-ca-border/80 text-[11px] font-mono-code text-ca-text-muted">
              <span className="text-emerald-400 flex items-center gap-1">
                <Award className="w-3 h-3" /> {t('fullNatal.components.wealthSubthemes.supportCount', { count: st.supportingEvidenceCount })}
              </span>
              <span className="text-rose-400 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> {t('fullNatal.components.wealthSubthemes.challengeCount', { count: st.challengingEvidenceCount })}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
