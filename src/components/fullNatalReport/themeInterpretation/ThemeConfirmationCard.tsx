import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatYogaConfirmation,
  getVargaRelationshipStyle
} from './themeUiUtils';
import { Sparkles, Info } from 'lucide-react';
import { ThemeInterpretationEvidence } from '../../../engine/themeInterpretation/themeInterpretationTypes';
import { enumLabel } from '../../../i18n/enumLabels';

interface ThemeConfirmationCardProps {
  readonly title: string;
  readonly relationship: string;
  readonly type?: 'VARGA' | 'YOGA';
  readonly statement?: string;
  readonly isAvailable?: boolean;
  readonly unavailableReason?: string;
  readonly evidence?: readonly ThemeInterpretationEvidence<any>[];
  readonly id?: string;
}

export const ThemeConfirmationCard: React.FC<ThemeConfirmationCardProps> = ({
  title,
  relationship,
  type = 'VARGA',
  statement,
  isAvailable = true,
  unavailableReason,
  evidence,
  id
}) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const isActuallyAvailable =
    isAvailable && relationship !== 'UNAVAILABLE' && relationship !== 'ABSENT';

  const relLabel =
    type === 'VARGA'
      ? enumLabel(tEnum, 'divisionalRelationship', relationship)
      : formatYogaConfirmation(relationship);

  const style = getVargaRelationshipStyle(relationship);

  const filteredEvidence =
    evidence?.filter((ev) => Boolean(ev.statement && ev.statement.trim() !== (statement ?? '').trim())) || [];

  return (
    <div
      id={id}
      className="bg-ca-bg/70 border border-ca-border rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-ca-border">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-teal-400" />
          <h4 className="text-sm font-bold font-serif-astro text-ca-text">
            {title}
          </h4>
        </div>

        <span
          aria-label={t('fullNatal.components.themeEvidence.confirmationStatus', { status: relLabel })}
          className={`px-2.5 py-0.5 rounded text-xs font-mono-code font-bold uppercase border ${style.bg} ${style.text} ${style.border}`}
        >
          {relLabel}
        </span>
      </div>

      {isActuallyAvailable ? (
        <div className="space-y-2 text-xs">
          {statement && (
            <p className="text-ca-text font-medium leading-relaxed font-sans">
              {statement}
            </p>
          )}
          {filteredEvidence.length > 0 && (
            <ul className="space-y-1 text-ca-text-muted">
              {filteredEvidence.map((ev, idx) => (
                <li key={`${ev.id}-${idx}`} className="flex items-start gap-1.5">
                  <span className="text-teal-400">•</span>
                  <span>{ev.statement}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-xs text-ca-text-muted italic">
          {unavailableReason ||
            statement ||
            (type === 'VARGA'
              ? t('fullNatal.components.themeEvidence.divisionalUnavailable')
              : t('fullNatal.components.themeEvidence.noConfirmatoryYogas'))}
        </p>
      )}

      {/* Methodological boundary note */}
      <div className="bg-ca-surface/60 p-2 rounded-lg border border-ca-border/80 text-[11px] text-ca-text-muted flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5 text-ca-primary shrink-0" />
        <span>
          {t('fullNatal.components.themeEvidence.confirmationBoundary')}
        </span>
      </div>
    </div>
  );
};
