import React from 'react';
import { useTranslation } from 'react-i18next';
import { FullNatalAnalysisReport } from '../../types';
import { Printer, ShieldCheck, Sparkles, ScrollText } from 'lucide-react';

interface ReportHeaderProps {
  readonly report: FullNatalAnalysisReport;
}

export const ReportHeader: React.FC<ReportHeaderProps> = ({ report }) => {
  const { t } = useTranslation('reports');
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const birthName = (report.birthInformation?.details as any)?.name || t('fullNatal.subjectChart');
  const version = report.version || 'P-21-v1';

  return (
    <div className="bg-gradient-to-r from-ca-surface via-ca-primary-soft/40 to-ca-surface border border-ca-primary/30 rounded-2xl p-6 shadow-2xl space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold uppercase tracking-wider bg-ca-primary/20 text-ca-primary border border-ca-primary/40">
              {version}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              {t('fullNatal.engineBadge')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif-astro text-ca-text flex items-center gap-2">
            <ScrollText className="w-7 h-7 text-ca-primary shrink-0" />
            {t('fullNatal.headerTitle')}
          </h1>
          <p className="text-xs text-ca-text-muted max-w-2xl leading-relaxed">
            {t('fullNatal.headerDescription')}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 print-hidden">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-ca-primary hover:bg-ca-primary/90 text-white font-medium text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-ca-primary"
            title={t('fullNatal.printReport')}
          >
            <Printer className="w-4 h-4" />
            <span>{t('fullNatal.printReport')}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-ca-border/80 text-xs font-mono-code">
        <div className="bg-ca-bg/50 p-2.5 rounded-xl border border-ca-border">
          <span className="text-[10px] text-ca-text-muted uppercase block">{t('fullNatal.methodology.ayanamsa')}</span>
          <span className="text-ca-text font-bold">{report.methodology?.ayanamsa}</span>
        </div>
        <div className="bg-ca-bg/50 p-2.5 rounded-xl border border-ca-border">
          <span className="text-[10px] text-ca-text-muted uppercase block">{t('fullNatal.methodology.zodiac')}</span>
          <span className="text-ca-text font-bold">{report.methodology?.zodiac}</span>
        </div>
        <div className="bg-ca-bg/50 p-2.5 rounded-xl border border-ca-border">
          <span className="text-[10px] text-ca-text-muted uppercase block">{t('fullNatal.methodology.houseSystem')}</span>
          <span className="text-ca-text font-bold">{report.methodology?.houseSystem}</span>
        </div>
        <div className="bg-ca-bg/50 p-2.5 rounded-xl border border-ca-border">
          <span className="text-[10px] text-ca-text-muted uppercase block">{t('fullNatal.methodology.dashaSystem')}</span>
          <span className="text-ca-text font-bold">{report.methodology?.dashaSystem}</span>
        </div>
      </div>
    </div>
  );
};
