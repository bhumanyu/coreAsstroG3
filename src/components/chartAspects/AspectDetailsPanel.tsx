import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';
import type { ChartAspectHouseRelationship, ChartAspectPlanetRelationship } from '../../types';
import { relationshipKey, type AspectDetailsModel } from './aspectDetailsModel';

type Direction = 'outgoing' | 'incoming';

function RelationshipTable({ edges, direction, showTargetPlanet = false, partial }: {
  edges: readonly ChartAspectHouseRelationship[];
  direction: Direction;
  showTargetPlanet?: boolean;
  partial: boolean;
}) {
  const { t } = useTranslation('astrology');
  const { planetName } = useAstrologyNames();
  const columns = ['sourcePlanet', 'sourceHouseColumn', ...(showTargetPlanet ? ['targetPlanet'] : []), 'targetHouseColumn', 'aspectColumn'];
  return <div className="min-w-0">
    <h4 className="font-semibold text-sm">{t(`aspects.${direction}`)}</h4>
    {edges.length === 0 ? <p className="text-xs text-ca-text-muted">{t(partial ? 'aspects.emptyRelationships' : direction === 'incoming' ? 'aspects.zeroIncoming' : 'aspects.zeroOutgoing')}</p> :
      <div className="overflow-x-auto"><table className="w-full text-xs text-left" aria-label={t(`aspects.${direction}`)}>
        <thead><tr>{columns.map(key => <th key={key} scope="col" className="p-1">{t(`aspects.${key}`)}</th>)}</tr></thead>
        <tbody>{edges.map(edge => {
          const targetPlanet = showTargetPlanet && 'targetPlanet' in edge ? (edge as ChartAspectPlanetRelationship).targetPlanet : null;
          return <tr key={relationshipKey(edge) + (targetPlanet ? ':' + targetPlanet : '')} className="border-t border-ca-border">
            <td className="p-1">{planetName(edge.sourcePlanet)}</td><td className="p-1">{edge.sourceHouse}</td>
            {showTargetPlanet && <td className="p-1">{targetPlanet ? planetName(targetPlanet) : ''}</td>}
            <td className="p-1">{edge.targetHouse}</td>
            <td className="p-1">{t('aspects.ordinal', { ordinal: edge.aspectOrdinal })} · {t(`aspects.types.${edge.aspectType}`)}</td>
          </tr>;
        })}</tbody>
      </table></div>}
  </div>;
}

export function HouseRelationshipTable({ edges, direction, partial }: { edges: readonly ChartAspectHouseRelationship[]; direction: Direction; partial: boolean }) {
  return <RelationshipTable edges={edges} direction={direction} partial={partial} />;
}

export function PlanetRelationshipTable({ edges, partial }: { edges: readonly ChartAspectPlanetRelationship[]; partial: boolean }) {
  return <RelationshipTable edges={edges} direction="incoming" showTargetPlanet partial={partial} />;
}

export function AspectDetailsPanel({ model, onClear, hasSelection }: { model: AspectDetailsModel; onClear: () => void; hasSelection?: boolean }) {
  const { t } = useTranslation('astrology');
  const { planetName } = useAstrologyNames();
  return <section aria-label={t('aspects.details')} className="mt-3 border-t border-ca-border pt-3 space-y-2 text-ca-text">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">{model.kind === 'PLANET' ? t('aspects.planetDetails', { planet: planetName(model.planet) }) : model.kind === 'HOUSE' ? t('aspects.houseDetails', { house: model.house }) : t('aspects.details')}</h3>
      {(hasSelection || model.kind !== 'NONE') && <button type="button" onClick={onClear} className="text-xs underline focus-visible:ring-2 focus-visible:ring-ca-primary">{t('aspects.clearSelection')}</button>}
    </div>
    {model.partial && <p className="text-xs text-ca-warning">{t('aspects.partialRelationships')}</p>}
    {model.kind === 'NONE' ? <p className="text-xs">{t(model.unavailable ? 'aspects.unavailable' : 'aspects.selectPlanetOrHouse')}</p> : <>
      {model.kind === 'PLANET' && model.sourceHouse !== null && <p className="text-xs">{t('aspects.sourceHouse', { planet: planetName(model.planet), house: model.sourceHouse })}</p>}
      {model.kind === 'HOUSE' && <p className="text-xs">{model.occupants.length ? model.occupants.map(planetName).join(', ') : t(model.partial ? 'aspects.noKnownOccupants' : 'aspects.emptyHouse')}</p>}
      <HouseRelationshipTable edges={model.outgoing} direction="outgoing" partial={model.partial} />
      {model.kind === 'PLANET' ? <PlanetRelationshipTable edges={model.incoming} partial={model.partial} /> : <HouseRelationshipTable edges={model.incoming} direction="incoming" partial={model.partial} />}
    </>}
  </section>;
}
