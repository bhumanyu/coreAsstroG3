import React from 'react';
import { useTranslation } from 'react-i18next';
import { ThemeInterpretationEvidence } from '../../../engine/themeInterpretation/themeInterpretationTypes';
import { Clock, Info } from 'lucide-react';

interface ThemeTimingCardProps {
  readonly title?: string;
  readonly timingEvidence: readonly ThemeInterpretationEvidence<any>[];
  readonly id?: string;
}

export const ThemeTimingCard: React.FC<ThemeTimingCardProps> = ({
  title,
  timingEvidence,
  id
}) => {
  const { t } = useTranslation('reports');
  const safeItems = [...(timingEvidence || [])];

  return (
    <div
      id={id}
      className="bg-ca-bg/70 border border-ca-border rounded-xl p-4 space-y-3"
    >
      <div className="flex items-center justify-between pb-2 border-b border-ca-border">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-ca-primary" />
          <h4 className="text-sm font-bold font-serif-astro text-ca-text">
            {title ?? t('fullNatal.components.themeEvidence.timingTitle')}
          </h4>
        </div>
        <span className="text-xs font-mono-code text-ca-primary bg-ca-primary/10 px-2 py-0.5 rounded border border-ca-primary/20">
          {t('fullNatal.components.themeEvidence.vimshottariWindows')}
        </span>
      </div>

      {safeItems.length > 0 ? (
        <div className="space-y-2.5">
          {safeItems.map((item, idx) => {
            const timing = item.timingEvidence;
            return (
              <div
                key={`${item.id}-${idx}`}
                className="bg-ca-surface/70 border border-ca-border rounded-lg p-3 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="font-mono-code font-bold text-ca-text flex items-center gap-1.5">
                    {timing?.planet && (
                      <span className="text-ca-primary">{timing.planet}</span>
                    )}
                    {timing?.dashaLevel && (
                      <span className="text-[10px] text-ca-text-muted uppercase">
                        ({timing.dashaLevel})
                      </span>
                    )}
                  </div>

                  {timing?.relevanceType && (
                    <span className="text-[9px] font-mono-code bg-ca-primary/20 text-ca-primary px-1.5 py-0.5 rounded border border-ca-primary/30 uppercase">
                      {timing.relevanceType.replace(/_/g, ' ')}
                    </span>
                  )}
                </div>

                <p className="text-ca-text-muted font-sans leading-relaxed">
                  {item.statement}
                </p>

                {timing?.relevanceReason && (
                  <p className="text-[11px] text-ca-text-muted font-mono-code">
                    {timing.relevanceReason}
                  </p>
                )}

                {timing?.houses && timing.houses.length > 0 && (
                  <div className="text-[10px] font-mono-code text-ca-text-muted">
                    {t('fullNatal.components.themeEvidence.activatedHouses')} <span className="text-ca-text">{timing.houses.map((h) => `${h}H`).join(', ')}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-ca-text-muted italic">
          {t('fullNatal.components.themeEvidence.timingUnavailable')}
        </p>
      )}

      {/* Methodological boundary note */}
      <div className="bg-ca-surface/60 p-2 rounded-lg border border-ca-border/80 text-[11px] text-ca-text-muted flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5 text-ca-primary shrink-0" />
        <span>
          {t('fullNatal.components.themeEvidence.timingBoundary')}
        </span>
      </div>
    </div>
  );
};
