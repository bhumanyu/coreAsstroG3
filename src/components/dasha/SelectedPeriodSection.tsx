/**
 * Selected Period Selection Section (P-UI-07)
 *
 * Cascading MD→AD selects for period selection.
 * Displays planet label, canonical start/end, PAST/CURRENT/FUTURE badge from DTO.
 * Invalid options rendered but disabled with visible diagnostic explanations.
 */

import React, { useEffect, useState } from 'react';
import type {
  ProductDashaPeriodOptions,
  ProductSelectableMahadasha,
  ProductTemporalRelation
} from '../../product/analysis/productAnalysisTypes';
import {
  buildSelectedPeriodViewModel,
  validateSelectedPeriod
} from '../../product/analysis/selectedPeriodViewModel';
import { Calendar, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';
import i18n from '../../i18n/i18n';
import { getLocale } from '../../i18n/localeUtils';

export interface SelectedPeriodSectionProps {
  readonly dashPeriodOptions?: ProductDashaPeriodOptions;
  /**
   * Stable identity of the analysis/chart that owns this options snapshot
   * (e.g. the natal analysis ID). A change resets the selection; a new options
   * object under the same identity retains it. When omitted, the options
   * reference itself is the reset key (previous snapshot behavior).
   */
  readonly selectionContextId?: string;
  readonly onSelect: (mahadashaId: string, antardashaId: string) => void;
  readonly isSubmitting?: boolean;
  readonly onSelectionChange?: () => void;
}

const TEMPORAL_BADGE_CLASSES: Record<ProductTemporalRelation, string> = {
  PAST: 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted',
  CURRENT: 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300',
  FUTURE: 'bg-blue-950/60 border-blue-800/80 text-blue-300',
  UNKNOWN: 'bg-amber-950/60 border-amber-800/80 text-amber-300'
};

export function formatPeriodDate(value: string | undefined, language: 'en' | 'hi'): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return undefined;
  return date.toLocaleDateString(getLocale(language), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
    numberingSystem: 'latn'
  });
}

export const SelectedPeriodSection: React.FC<SelectedPeriodSectionProps> = ({
  dashPeriodOptions,
  selectionContextId,
  onSelect,
  isSubmitting = false,
  onSelectionChange
}) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const language: 'en' | 'hi' = i18n.language.startsWith('hi') ? 'hi' : 'en';
  const formatDate = (value: string, locale: 'en' | 'hi') => formatPeriodDate(value, locale) ?? t('selectedPeriodReport.invalidDate');
  const mapDiagnosticToExplanation = (code: string) => enumLabel(tEnum, 'selectedPeriodDiagnostic', code);
  const [selectedMahadashaId, setSelectedMahadashaId] = useState<string>('');
  const [selectedAntardashaId, setSelectedAntardashaId] = useState<string>('');

  // Each new analysis snapshot is a new selection context; clear both selected
  // IDs. The reset is keyed to the stable analysis identity supplied by the
  // parent, not the options object reference, so a re-rendered options object
  // for the same analysis retains the selection.
  const selectionResetKey = selectionContextId ?? dashPeriodOptions;
  useEffect(() => {
    setSelectedMahadashaId('');
    setSelectedAntardashaId('');
  }, [selectionResetKey]);

  const options = dashPeriodOptions ?? { mahadashas: [], diagnostics: [] };
  const selectedMahadasha = options.mahadashas.find(
    md => md.id === selectedMahadashaId
  );
  const selectedAntardasha = selectedMahadasha?.antardashas.find(
    ad => ad.id === selectedAntardashaId
  );

  const viewModel = buildSelectedPeriodViewModel({
    options: dashPeriodOptions,
    selection: selectedMahadashaId && selectedAntardashaId
      ? { mahadashaId: selectedMahadashaId, antardashaId: selectedAntardashaId }
      : undefined,
    isSubmitting
  });

  const handleSubmit = () => {
    if (isSubmitting || !selectedMahadashaId || !selectedAntardashaId) return;
    const latestValidation = validateSelectedPeriod(dashPeriodOptions, {
      mahadashaId: selectedMahadashaId,
      antardashaId: selectedAntardashaId
    });
    if (latestValidation.ok) {
      onSelect(latestValidation.mahadasha.id, latestValidation.antardasha.id);
    }
  };
  const handleMahadashaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedMahadashaId(e.target.value);
    setSelectedAntardashaId(''); // Clear AD on MD change
    onSelectionChange?.();
  };

  const handleAntardashaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedAntardashaId(e.target.value);
    onSelectionChange?.();
  };

  return (
    <div className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-ca-border/80 pb-3">
        <Calendar className="w-4 h-4 text-ca-primary" aria-hidden="true" />
        <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
          {t('selection.title')}
        </span>
      </div>

      <div className="space-y-4">
        {viewModel.status === 'EMPTY' && (
          <div role="status" className="text-sm text-ca-text-muted">{t('selection.empty')}</div>
        )}

        <fieldset disabled={isSubmitting || viewModel.status !== 'READY'}>
          <legend className="sr-only">{t('selection.legend')}</legend>

          {/* Mahadasha Select */}
          <div className="space-y-2">
            <label htmlFor="mahadasha-select" className="text-xs font-mono-code text-ca-text-muted">
              {t('selection.mahadashaLabel')}
            </label>
            <select
              id="mahadasha-select"
              value={selectedMahadashaId}
              onChange={handleMahadashaChange}
              className="w-full bg-ca-bg/60 border border-ca-border rounded-lg px-3 py-2 text-sm text-ca-text focus:outline-none focus:ring-2 focus:ring-ca-primary/50 focus:border-ca-primary/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{t('selection.selectMahadasha')}</option>
              {options.mahadashas.map(md => (
                <option
                  key={md.id}
                  value={md.id}
                  disabled={!md.valid}
                  title={!md.valid ? md.diagnostics.map(mapDiagnosticToExplanation).join(', ') : undefined}
                >
                  {md.planet} — {formatDate(md.start, language)} UTC → {formatDate(md.end, language)} UTC ({enumLabel(tEnum, 'temporalRelation', md.temporalRelation)})
                  {!md.valid && ` (${t('selection.invalid')})`}
                </option>
              ))}
            </select>
          </div>

          {/* Antardasha Select */}
          <div className="space-y-2">
            <label htmlFor="antardasha-select" className="text-xs font-mono-code text-ca-text-muted">
              {t('selection.antardashaLabel')}
            </label>
            <select
              id="antardasha-select"
              value={selectedAntardashaId}
              onChange={handleAntardashaChange}
              disabled={!selectedMahadashaId || isSubmitting}
              className="w-full bg-ca-bg/60 border border-ca-border rounded-lg px-3 py-2 text-sm text-ca-text focus:outline-none focus:ring-2 focus:ring-ca-primary/50 focus:border-ca-primary/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">
                {selectedMahadashaId ? t('selection.selectAntardasha') : t('selection.selectMahadashaFirst')}
              </option>
              {selectedMahadasha?.antardashas.map(ad => (
                <option
                  key={ad.id}
                  value={ad.id}
                  disabled={!ad.valid}
                  title={!ad.valid ? ad.diagnostics.map(mapDiagnosticToExplanation).join(', ') : undefined}
                >
                  {ad.planet} — {formatDate(ad.start, language)} UTC → {formatDate(ad.end, language)} UTC ({enumLabel(tEnum, 'temporalRelation', ad.temporalRelation)})
                  {!ad.valid && ` (${t('selection.invalid')})`}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        {/* Invalid Period Diagnostics */}
        {options.mahadashas.some(md => !md.valid) ||
          (selectedMahadasha && selectedMahadasha.antardashas.some(ad => !ad.valid)) ? (
          <section
            role="alert"
            aria-label={t('selection.unavailablePeriods')}
            className="bg-amber-950/40 border border-amber-800/60 rounded-lg p-3 space-y-2"
          >
            <div className="flex items-center gap-2 text-xs font-mono-code text-amber-400">
              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('selection.unavailablePeriods')}</span>
            </div>
            <ul className="space-y-1 text-xs text-ca-text-muted">
              {options.mahadashas.filter(md => !md.valid).map(md => (
                <li key={md.id}>
                  <span className="font-mono-code text-amber-400">{md.planet} MD:</span>{' '}
                  {md.diagnostics.map(mapDiagnosticToExplanation).join(', ')}
                  <span className="text-ca-text-muted ml-1">({md.diagnostics.join(', ')})</span>
                </li>
              ))}
              {selectedMahadasha && selectedMahadasha.antardashas.filter(ad => !ad.valid).map(ad => (
                <li key={ad.id}>
                  <span className="font-mono-code text-amber-400">{ad.planet} AD:</span>{' '}
                  {ad.diagnostics.map(mapDiagnosticToExplanation).join(', ')}
                  <span className="text-ca-text-muted ml-1">({ad.diagnostics.join(', ')})</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Selected Period Info */}
        {selectedMahadasha && selectedAntardasha && (
          <div className="bg-ca-bg/40 border border-ca-border rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-code text-ca-text-muted">{t('selection.selectedPeriod')}</span>
              <div
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-mono-code ${TEMPORAL_BADGE_CLASSES[selectedAntardasha.temporalRelation]}`}
              >
                <Clock className="w-3 h-3" aria-hidden="true" />
                <span>{enumLabel(tEnum, 'temporalRelation', selectedAntardasha.temporalRelation)}</span>
              </div>
            </div>
            <div className="text-sm text-ca-text">
              <span className="font-semibold">{selectedMahadasha.planet}</span> MD →{' '}
              <span className="font-semibold">{selectedAntardasha.planet}</span> AD
            </div>
            <div className="text-xs text-ca-text-muted font-mono-code">
              {t('selection.mahadashaLabel')}: {formatDate(selectedMahadasha.start, language)} UTC - {formatDate(selectedMahadasha.end, language)} UTC
            </div>
            <div className="text-xs text-ca-text-muted font-mono-code">
              {t('selection.antardashaLabel')}: {formatDate(selectedAntardasha.start, language)} UTC - {formatDate(selectedAntardasha.end, language)} UTC
            </div>
            <div className="text-xs text-ca-text-muted">
              {t(selectedMahadasha.valid && selectedAntardasha.valid ? 'selectedPeriodReport.validSelection' : 'selection.invalid')}
            </div>
            {(!selectedMahadasha.valid || !selectedAntardasha.valid) && (
              <div className="flex items-start gap-2 text-xs text-amber-400">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
                <span>
                  {!selectedMahadasha.valid && (
                    <>
                      MD: {selectedMahadasha.diagnostics.map(mapDiagnosticToExplanation).join(', ')}
                      <span className="text-ca-text-muted"> ({selectedMahadasha.diagnostics.join(', ')})</span>
                      {' '}
                    </>
                  )}
                  {!selectedAntardasha.valid && (
                    <>
                      AD: {selectedAntardasha.diagnostics.map(mapDiagnosticToExplanation).join(', ')}
                      <span className="text-ca-text-muted"> ({selectedAntardasha.diagnostics.join(', ')})</span>
                    </>
                  )}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Live region for submission status */}
        <div role="status" aria-live="polite" aria-atomic="true">
          {isSubmitting ? t('selection.analyzingSelectedPeriod') : ''}
        </div>

        {/* Submit Button */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!viewModel.canSubmit}
          aria-busy={isSubmitting}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-ca-primary hover:bg-ca-primary/90 text-white border border-ca-primary/30"
        >
          {isSubmitting ? (
            <>
              <Clock className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{t('selection.analyzingSelectedPeriod')}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('selection.analyzeSelectedPeriod')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
