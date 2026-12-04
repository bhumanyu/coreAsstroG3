import React from 'react';
import { useTranslation } from 'react-i18next';
import type { WealthFinancialDataViewModel, WealthFinancialItemViewModel } from '../../product/analysis/wealthViewModel';
import { AlertCircle, FileCheck2, LockKeyhole } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthFinancialFactsSectionProps {
  readonly financialData: WealthFinancialDataViewModel;
}

const displayValue = (item: WealthFinancialItemViewModel): string => {
  if (item.availability !== 'AVAILABLE') return 'Unavailable';
  if (typeof item.value === 'string' || typeof item.value === 'number' || typeof item.value === 'boolean') {
    return String(item.value) + (item.currency ? ' ' + item.currency : '') + (item.unit ? ' ' + item.unit : '');
  }
  return 'Supplied value is present; structured detail is not rendered.';
};

const FinancialDatum: React.FC<{ item: WealthFinancialItemViewModel }> = ({ item }) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  return <article className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-2 light:bg-ca-surface light:border-ca-border">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-medium text-ca-text light:text-ca-text">{item.label}</h3>
      <span className="rounded-md border border-ca-border px-2 py-1 text-[10px] text-ca-text-muted light:border-ca-border light:text-ca-text-muted">
        {item.availability === 'AVAILABLE'
          ? enumLabel(tEnum, 'wealthFinancialSourceClassification', item.sourceClassification)
          : enumLabel(tEnum, 'productAvailability', item.availability)}
      </span>
    </div>
    <p className="text-base font-semibold text-ca-text light:text-ca-text">{displayValue(item)}</p>
    {item.availability === 'AVAILABLE' && (
      <dl className="grid grid-cols-1 gap-1 text-xs text-ca-text-muted light:text-ca-text-muted sm:grid-cols-2">
        {item.period && <div><dt className="inline font-semibold text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.period')}: </dt><dd className="inline">{item.period}</dd></div>}
        {item.asOf && <div><dt className="inline font-semibold text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.asOf')}: </dt><dd className="inline">{item.asOf}</dd></div>}
      </dl>
    )}
    {item.unavailableReason && <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{item.unavailableReason}</p>}
    {item.provenanceDetails.length > 0 && (
      <details className="text-xs text-ca-text-muted light:text-ca-text-muted">
        <summary className="cursor-pointer">{t('financialFacts.sourceProvenance')}</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          {item.provenanceDetails.map((detail, index) => <li key={index}>{detail}</li>)}
        </ul>
      </details>
    )}
  </article>;
};

export const WealthFinancialFactsSection: React.FC<WealthFinancialFactsSectionProps> = ({ financialData }) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const factItems = financialData.items.filter(item => item.group === 'FINANCIAL_FACT');
  const indicationItems = financialData.items.filter(item => item.group === 'ASTROLOGICAL_INDICATION');
  const unavailableItems = financialData.items.filter(item => item.group === 'UNAVAILABLE');

  return (
    <section id="wealth-financial-facts" aria-labelledby="wealth-financial-facts-heading" className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-4 light:bg-ca-surface/80 light:border-ca-border">
      <header className="flex items-start gap-3">
        <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-2 text-sky-300"><FileCheck2 className="h-5 w-5" aria-hidden="true" /></div>
        <div className="min-w-0 flex-1">
          <h2 id="wealth-financial-facts-heading" className="text-base font-semibold text-ca-text light:text-ca-text">{t('financialFacts.title')}</h2>
          <p className="mt-1 text-xs text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.description')}</p>
        </div>
        <span className="rounded-md border border-ca-border px-2 py-1 text-[10px] text-ca-text-muted light:border-ca-border light:text-ca-text-muted">
          {enumLabel(tEnum, 'wealthFinancialDataStatus', financialData.status)}
        </span>
      </header>

      <div className="flex items-start gap-2 rounded-xl border border-ca-border bg-ca-bg/40 p-3 text-xs text-ca-text-muted light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
        <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-ca-text-muted" aria-hidden="true" />
        <p>{t('financialFacts.privacyNotice')}</p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface light:border-ca-border"><p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.validatedCount')}</p><p className="mt-1 text-xl font-semibold text-ca-text light:text-ca-text">{factItems.length}</p></div>
        <div className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface light:border-ca-border"><p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.indicatorCount')}</p><p className="mt-1 text-xl font-semibold text-ca-text light:text-ca-text">{indicationItems.length}</p></div>
        <div className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface light:border-ca-border"><p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.unavailableCount')}</p><p className="mt-1 text-xl font-semibold text-ca-text light:text-ca-text">{unavailableItems.length}</p></div>
      </div>

      {factItems.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text light:text-ca-text">{t('financialFacts.suppliedTitle')}</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{factItems.map(item => <FinancialDatum key={item.id} item={item} />)}</div>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-xl border border-ca-border bg-ca-bg/40 p-4 light:bg-ca-surface light:border-ca-border">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <div><h3 className="text-sm font-medium text-ca-text light:text-ca-text">{t('financialFacts.emptyTitle')}</h3><p className="mt-1 text-xs text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.emptyDescription')}</p></div>
        </div>
      )}

      {indicationItems.length > 0 && (
        <div className="space-y-2 border-t border-ca-border pt-3 light:border-ca-border">
          <h3 className="text-sm font-semibold text-ca-text light:text-ca-text">{t('financialFacts.indicatorTitle')}</h3>
          <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{t('disclaimers.financialValues')}</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{indicationItems.map(item => <FinancialDatum key={item.id} item={item} />)}</div>
        </div>
      )}

      {unavailableItems.length > 0 && (
        <details className="rounded-xl border border-ca-border bg-ca-bg/30 p-3 light:bg-ca-surface light:border-ca-border">
          <summary className="cursor-pointer text-sm font-medium text-ca-text-muted light:text-ca-text-muted">{t('financialFacts.unavailableDetails', { count: unavailableItems.length })}</summary>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {unavailableItems.map(item => <li key={item.id} className="rounded-lg border border-ca-border p-3 text-xs light:border-ca-border"><p className="font-medium text-ca-text light:text-ca-text">{item.label}</p><p className="mt-1 text-ca-text-muted light:text-ca-text-muted">{item.unavailableReason || t('financialFacts.noValue')}</p></li>)}
          </ul>
        </details>
      )}

      {!financialData.classificationValid && <p role="status" className="text-xs text-amber-300">{t('financialFacts.invalidClassification')}</p>}
    </section>
  );
};
