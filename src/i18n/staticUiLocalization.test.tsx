import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import i18n from './i18n';
import { AppFooter } from '../app/AppFooter';
import { ResearchChunkFallback } from '../app/ResearchChunkFallback';
import { Brand } from '../components/Header';
import { ProductAnalysisReportView } from '../components/fullNatalReport/ProductAnalysisReportView';
import { BirthFormModal } from '../components/BirthFormModal';
import { ChartProfileManager } from '../features/chart-profiles/ChartProfileManager';
import { ChartExportControl } from '../features/chart-export/ChartExportControl';
import { AyanamsaType, Sign, type Chart } from '../types';
import { RelationshipMatrix } from '../components/RelationshipMatrix';
import { NakshatraExplorer } from '../components/NakshatraExplorer';
import { EngineValidator } from '../components/EngineValidator';
import { KundaliChart } from '../components/KundaliChart';
import { PlanetFactsTable } from '../components/PlanetFactsTable';
import { AppSidebar } from '../app/layout/AppSidebar';
import { OverviewPage } from '../pages/OverviewPage';
import { WealthFinancialFactsManager } from '../components/wealth/WealthFinancialFactsManager';
import { DignityStatus, Nakshatra, Planet, PlanetStateCondition } from '../types';

describe('shared UI localization', () => {
  it('renders shell and report status copy in Hindi', async () => {
    await i18n.changeLanguage('hi');
    render(
      <>
        <Brand />
        <AppFooter />
        <ResearchChunkFallback />
        <ProductAnalysisReportView analysisStatus="LOADING" />
      </>
    );

    expect(screen.getByText('वैदिक ज्योतिष')).toBeInTheDocument();
    expect(screen.getByText('वैदिक खगोलीय और ज्योतिषीय गणना प्रणाली')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'करियर और धन विश्लेषण रिपोर्ट' })).toHaveTextContent(
      'मूल विश्लेषण रिपोर्ट तैयार की जा रही है'
    );
    expect(screen.getByText('अनुसंधान टूल लोड हो रहा है...')).toBeInTheDocument();
  });

  it('switches birth and chart controls without resetting the entered chart name', async () => {
    await i18n.changeLanguage('en');
    const birthDetails = {
      name: 'Initial chart',
      placeOfBirth: 'Ujjain, India',
      dateTimeStr: '2000-01-01T00:00:00.000Z',
      timeZone: 'Asia/Kolkata',
      latitude: 23.17,
      longitude: 75.78,
      ayanamsa: AyanamsaType.LAHIRI
    };
    render(
      <>
        <BirthFormModal isOpen currentDetails={birthDetails} onClose={() => undefined} onSave={() => undefined} />
        <ChartProfileManager currentBirthDetails={birthDetails} onRestoreBirthDetails={() => undefined} />
        <ChartExportControl onLoadBirthDetails={() => undefined} />
      </>
    );

    const birthForm = within(screen.getByRole('dialog'));
    const chartName = birthForm.getByPlaceholderText('e.g. CoreAstro Test Vector 1');
    fireEvent.change(chartName, { target: { value: 'My saved chart' } });
    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));

    await waitFor(() => {
      expect(screen.getByText('कुंडली और ग्रह स्थिति की गणना करें')).toBeInTheDocument();
    });
    expect(screen.getAllByText('सहेजी गई कुंडली प्रोफ़ाइलें')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'कुंडली और रिपोर्ट JSON निर्यात करें' })).toBeInTheDocument();
    expect(birthForm.getByDisplayValue('My saved chart')).toBeInTheDocument();

    const calculate = screen.getByRole('button', { name: 'कुंडली की गणना करें' });
    const englishSwitcherButton = screen.getByRole('button', { name: 'EN' });
    calculate.focus();
    fireEvent.keyDown(calculate, { key: 'Tab' });
    expect(englishSwitcherButton).toHaveFocus();
  });

  it('localizes research labels while retaining canonical planetary data labels', async () => {
    await i18n.changeLanguage('hi');
    render(
      <>
        <RelationshipMatrix />
        <NakshatraExplorer />
        <EngineValidator />
        <KundaliChart
          chart={{
            ascendantSign: Sign.ARIES,
            positions: {}
          } as unknown as Chart}
        />
      </>
    );

    expect(screen.getByText('प्राकृतिक ग्रह संबंध (नैसर्गिक संबंध)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'गोल्डन वेक्टर परीक्षण चलाएँ' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('नक्षत्र या देवता खोजें...')).toBeInTheDocument();
    expect(screen.getByText('उत्तर भारतीय')).toBeInTheDocument();
    expect(screen.getByText('दक्षिण भारतीय')).toBeInTheDocument();
    expect(screen.getAllByText('सूर्य').length).toBeGreaterThan(0);
    expect(screen.getAllByText('बृहस्पति').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Surya').length).toBeGreaterThan(0);
  });

  it('switches representative phase-four surfaces to Hindi without resetting entered financial values', async () => {
    await i18n.changeLanguage('en');
    render(
      <>
        <OverviewPage status="LOADING" />
        <WealthFinancialFactsManager />
      </>
    );

    const amount = screen.getByLabelText('Amount / value');
    fireEvent.change(amount, { target: { value: '1250' } });
    expect(screen.getByText('Synthesizing Life Overview')).toBeInTheDocument();

    await i18n.changeLanguage('hi');

    expect(screen.getByText('जीवन अवलोकन का संश्लेषण हो रहा है')).toBeInTheDocument();
    expect(screen.getByText('उपयोगकर्ता द्वारा बताए गए वित्तीय तथ्य प्रबंधित करें')).toBeInTheDocument();
    expect(screen.getByDisplayValue('1250')).toBeInTheDocument();
  });

  it('renders Hindi planet, sign and nakshatra names in PlanetFactsTable', async () => {
    const previousLanguage = i18n.language;
    try {
      await i18n.changeLanguage('hi');
      const planetFacts = {
        [Planet.JUPITER]: {
          position: { eclipticLongitude: 10, motion: { retrograde: false, speed: 1.2 } },
          house: 5,
          sign: Sign.ARIES,
          nakshatraResult: { nakshatra: Nakshatra.ASHWINI, padaNumber: 1 },
          dignity: { status: DignityStatus.OWN_SIGN },
          state: { condition: PlanetStateCondition.NORMAL }
        }
      } as unknown as React.ComponentProps<typeof PlanetFactsTable>['planetFacts'];
      render(<PlanetFactsTable planetFacts={planetFacts} />);

      expect(screen.getByText('बृहस्पति')).toBeInTheDocument();
      expect(screen.getByText('मेष')).toBeInTheDocument();
      expect(screen.getByText('अश्विनी')).toBeInTheDocument();
    } finally {
      await i18n.changeLanguage(previousLanguage || 'en');
    }
  });

  it('renders Hindi nakshatra and planet names in NakshatraExplorer', async () => {
    const previousLanguage = i18n.language;
    try {
      await i18n.changeLanguage('hi');
      render(<NakshatraExplorer />);

      expect(screen.getAllByText('अश्विनी').length).toBeGreaterThan(0);
      expect(screen.getAllByText(/बृहस्पति/).length).toBeGreaterThan(0);
    } finally {
      await i18n.changeLanguage(previousLanguage || 'en');
    }
  });

  it('renders Hindi navigation labels in the app sidebar', async () => {
    const previousLanguage = i18n.language;
    try {
      await i18n.changeLanguage('hi');
      render(<AppSidebar activePage="home" onNavigate={() => undefined} hasBirthDetails={false} />);

      expect(screen.getByText('नक्षत्र परिचय')).toBeInTheDocument();
      expect(screen.getByText('दशा और समय')).toBeInTheDocument();
      expect(screen.getByText('गोचर विश्लेषण')).toBeInTheDocument();
    } finally {
      await i18n.changeLanguage(previousLanguage || 'en');
    }
  });
});
