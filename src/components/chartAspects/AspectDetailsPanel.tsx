import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';
import type { ChartAspectHouseRelationship } from '../../types';
import type { AspectDetailsModel } from './aspectDetailsModel';

export function AspectDetailsPanel({ model, onClear, hasSelection }: { model: AspectDetailsModel; onClear: () => void; hasSelection?: boolean }) {
  const { t } = useTranslation('astrology');
  const { planetName } = useAstrologyNames();
  const table = (edges: readonly ChartAspectHouseRelationship[], direction: 'outgoing' | 'incoming') => (
    <div className="min-w-0">
      <h4 className="font-semibold text-sm">{t(`aspects.${direction}`)}</h4>
      {edges.length === 0 ? <p className="text-xs text-ca-text-muted">{t('aspects.emptyRelationships')}</p> :
        <div className="overflow-x-auto"><table className="w-full text-xs text-left">
          <thead><tr>{['sourcePlanet','sourceHouseColumn','targetHouseColumn','aspectColumn'].map(key => <th key={key} scope="col" className="p-1">{t(`aspects.${key}`)}</th>)}</tr></thead>
          <tbody>{edges.map((edge, index) => <tr key={index} className="border-t border-ca-border">
            <td className="p-1">{planetName(edge.sourcePlanet)}</td><td className="p-1">{edge.sourceHouse}</td><td className="p-1">{edge.targetHouse}</td>
            <td className="p-1">{t('aspects.ordinal', { ordinal: edge.aspectOrdinal })} · {t(`aspects.types.${edge.aspectType}`)}</td>
          </tr>)}</tbody>
        </table></div>}
    </div>
  );
  return <section aria-label={t('aspects.details')} className="mt-3 border-t border-ca-border pt-3 space-y-2 text-ca-text">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">{model.kind === 'PLANET' ? t('aspects.planetDetails', { planet: planetName(model.planet) }) : model.kind === 'HOUSE' ? t('aspects.houseDetails', { house: model.house }) : t('aspects.details')}</h3>
      {(hasSelection || model.kind !== 'NONE') && <button type="button" onClick={onClear} className="text-xs underline focus-visible:ring-2 focus-visible:ring-ca-primary">{t('aspects.clearSelection')}</button>}
    </div>
    {model.partial && <p className="text-xs text-ca-warning">{t('aspects.partialRelationships')}</p>}
    {model.kind === 'NONE' ? <p className="text-xs">{t(model.unavailable ? 'aspects.unavailable' : 'aspects.selectPlanetOrHouse')}</p> : <>
      {model.kind === 'PLANET' && model.sourceHouse !== null && <p className="text-xs">{t('aspects.sourceHouse', { planet: planetName(model.planet), house: model.sourceHouse })}</p>}
      {model.kind === 'HOUSE' && <p className="text-xs">{model.occupants.length ? model.occupants.map(planetName).join(', ') : t('aspects.emptyHouse')}</p>}
      {table(model.outgoing, 'outgoing')}
      {table(model.incoming, 'incoming')}
    </>}
  </section>;
}
