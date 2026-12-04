import React, { createContext, useContext, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { SynthesisObservation } from '../../types';
import { formatLifeThemeLabel } from './reportUtils';

interface ObservationAccordionContextValue {
  readonly openItemIds: ReadonlySet<string>;
  readonly toggleItem: (id: string) => void;
}

const ObservationAccordionContext = createContext<ObservationAccordionContextValue | null>(null);

interface SectionAccordionProps {
  readonly title: string;
  readonly count: number;
  readonly children: React.ReactNode;
  readonly defaultExpanded?: boolean;
}

export const SectionAccordion: React.FC<SectionAccordionProps> = ({ title, count, children, defaultExpanded = false }) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [openItemIds, setOpenItemIds] = useState<Set<string>>(() => new Set());
  const generatedId = useId().replace(/:/g, '');
  const panelId = `observation-section-${generatedId}`;

  const toggleItem = (id: string) => {
    setOpenItemIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <ObservationAccordionContext.Provider value={{ openItemIds, toggleItem }}>
      <section className="bg-ca-bg/70 border border-ca-border rounded-xl p-4 space-y-3">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => setIsExpanded((expanded) => !expanded)}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <span className="text-xs font-mono-code font-bold uppercase text-ca-primary">
            {title}
          </span>
          <span className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded border border-ca-primary/20 bg-ca-primary/10 text-[10px] font-mono-code text-ca-primary">
              ({count})
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`w-4 h-4 text-ca-primary transition-transform duration-200 ${isExpanded ? '' : '-rotate-90'}`}
            />
          </span>
        </button>
        <div
          id={panelId}
          aria-hidden={!isExpanded}
          className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="space-y-2">{children}</div>
          </div>
        </div>
      </section>
    </ObservationAccordionContext.Provider>
  );
};

interface CollapsibleItemProps {
  readonly itemId: string;
  readonly title: React.ReactNode;
  readonly children: React.ReactNode;
  readonly trailing?: React.ReactNode;
}

export const CollapsibleItem: React.FC<CollapsibleItemProps> = ({
  itemId,
  title,
  children,
  trailing
}) => {
  const context = useContext(ObservationAccordionContext);
  if (!context) {
    throw new Error('CollapsibleItem must be rendered inside SectionAccordion.');
  }

  const { openItemIds, toggleItem } = context;
  const isExpanded = openItemIds.has(itemId);
  const generatedId = useId().replace(/:/g, '');
  const panelId = `accordion-item-${generatedId}`;

  return (
    <article className="bg-ca-surface/80 rounded-lg border border-ca-border text-xs">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => toggleItem(itemId)}
        className="w-full flex items-center justify-between gap-3 p-3 text-left"
      >
        <span className="font-semibold text-ca-text font-serif-astro">{title}</span>
        <span className="flex shrink-0 items-center gap-2">
          {trailing}
          <ChevronDown
            aria-hidden="true"
            className={`w-3.5 h-3.5 text-ca-text-muted transition-transform duration-200 ${isExpanded ? '' : '-rotate-90'}`}
          />
        </span>
      </button>
      <div
        id={panelId}
        aria-hidden={!isExpanded}
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3 border-t border-ca-border px-3 pb-3 pt-2.5 text-ca-text-muted">
            {children}
          </div>
        </div>
      </div>
    </article>
  );
};

interface ObservationAccordionProps {
  readonly observation: SynthesisObservation;
  readonly observationKey: string;
}

function getShortTitle(summary: string): string {
  const firstSentence = summary.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() ?? summary.trim();
  return firstSentence.length > 100 ? `${firstSentence.slice(0, 97).trimEnd()}...` : firstSentence;
}

export const ObservationAccordion: React.FC<ObservationAccordionProps> = ({
  observation,
  observationKey
}) => {
  const { t } = useTranslation('reports');
  const context = useContext(ObservationAccordionContext);
  if (!context) {
    throw new Error('ObservationAccordion must be rendered inside SectionAccordion.');
  }

  return (
    <CollapsibleItem
      itemId={observationKey}
      title={getShortTitle(observation.summary)}
      trailing={
        <>
          <span className="text-[10px] font-mono-code text-ca-primary bg-ca-primary/10 px-1.5 py-0.5 rounded border border-ca-primary/20 uppercase">
            {observation.type}
          </span>
        </>
      }
    >
      <p className="leading-relaxed">{observation.summary}</p>
      <div>
        <span className="text-[10px] font-mono-code font-bold uppercase tracking-wider text-ca-primary">
          {t('fullNatal.components.observations.type')}
        </span>
        <p className="mt-1 font-mono-code text-[10px] text-ca-primary">{observation.type}</p>
      </div>
      {observation.relatedThemes.length > 0 && (
        <div>
          <span className="text-[10px] font-mono-code font-bold uppercase tracking-wider text-ca-primary">
            {t('fullNatal.components.observations.relatedThemes')}
          </span>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {observation.relatedThemes.map((theme) => (
              <li
                key={theme}
                className="rounded border border-ca-primary/20 bg-ca-primary/10 px-1.5 py-0.5 font-mono-code text-[10px] text-ca-primary"
              >
                {formatLifeThemeLabel(theme)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {observation.evidenceReferences.length > 0 && (
        <div>
          <span className="text-[10px] font-mono-code font-bold uppercase tracking-wider text-ca-primary">
            {t('fullNatal.components.observations.supportingFactors')}
          </span>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-ca-text-muted">
            {observation.evidenceReferences.map((reference, index) => (
              <li key={`${reference}-${index}`}>{reference}</li>
            ))}
          </ul>
        </div>
      )}
    </CollapsibleItem>
  );
};
