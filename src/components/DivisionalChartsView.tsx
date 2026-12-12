import React from 'react';
import { Horoscope, ChartType } from '../types';
import { KundaliChart, getVargottamaPlanets } from './KundaliChart';
import { useTranslation } from 'react-i18next';

interface DivisionalChartsViewProps {
  horoscope: Horoscope;
  /** Optional varga code (e.g. 'D10') pre-selecting a single divisional chart. */
  selectedVarga?: string;
}

const VARGA_TO_CHART_TYPE: Readonly<Record<string, ChartType>> = {
  D1: ChartType.RASI,
  D3: ChartType.DREKKANA,
  D9: ChartType.NAVAMSA,
  D10: ChartType.DASAMSA
};

const ALL_CHART_TYPES: readonly ChartType[] = [
  ChartType.RASI,
  ChartType.DREKKANA,
  ChartType.NAVAMSA,
  ChartType.DASAMSA
];

export const DivisionalChartsView: React.FC<DivisionalChartsViewProps> = ({ horoscope, selectedVarga }) => {
  const { t } = useTranslation('astrology');
  const chartDescriptionKeys: Record<ChartType, 'rasi' | 'drekkana' | 'navamsa' | 'dasamsa'> = {
    [ChartType.RASI]: 'rasi',
    [ChartType.DREKKANA]: 'drekkana',
    [ChartType.NAVAMSA]: 'navamsa',
    [ChartType.DASAMSA]: 'dasamsa'
  };
  const vargottamaPlanets = getVargottamaPlanets(
    horoscope.rasiChart,
    horoscope.charts?.[ChartType.NAVAMSA]
  );

  const selectedType = selectedVarga
    ? VARGA_TO_CHART_TYPE[selectedVarga.trim().toUpperCase()]
    : undefined;
  const chartTypes = selectedType ? [selectedType] : ALL_CHART_TYPES;

  return (
    <div className="space-y-6">
      <div className="bg-ca-surface/90 border border-ca-border rounded-2xl p-5 shadow-xl">
        <h2 className="text-xl font-bold font-serif-astro text-ca-text">
          {t('divisionalInspectionTitle')}
        </h2>
        <p className="text-xs text-ca-text-muted mt-1">
          {t('divisionalInspectionDescription')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {chartTypes.map((type) => {
          const chart = horoscope.charts[type];
          const descriptionKey = chartDescriptionKeys[type];
          if (!chart || !descriptionKey) return null;

          const isVargaPair = type === ChartType.RASI || type === ChartType.NAVAMSA;

          return (
            <div key={type} className="space-y-2">
              <div className="px-2">
                <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-primary bg-ca-primary/10 px-2.5 py-1 border border-ca-primary/20 rounded-md inline-block mb-1">
                  {t(`divisionalCharts.${descriptionKey}.significance`)}
                </span>
                <p className="text-xs text-ca-text-muted">{t(`divisionalCharts.${descriptionKey}.description`)}</p>
              </div>
              <KundaliChart
                chart={chart}
                title={t(`divisionalCharts.${descriptionKey}.title`)}
                planetFacts={horoscope.planetFacts}
                vargottamaPlanets={isVargaPair ? vargottamaPlanets : undefined}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
