import React from 'react';
import { AnalysisAvailability } from '../../types';
import { ReportStatusBadge } from './ReportStatusBadge';

interface ReportSectionProps {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly subtitle?: string;
  readonly status?: AnalysisAvailability;
  readonly children: React.ReactNode;
  readonly className?: string;
}

export const ReportSection: React.FC<ReportSectionProps> = ({
  id,
  number,
  title,
  subtitle,
  status,
  children,
  className = ''
}) => {
  return (
    <section
      id={id}
      className={`scroll-mt-24 sm:scroll-mt-28 bg-ca-surface/90 border border-ca-border rounded-2xl p-5 sm:p-6 shadow-xl space-y-5 transition-all ${className}`}
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-ca-border/80">
        <div className="flex items-start sm:items-center gap-3">
          <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-ca-primary/10 border border-ca-primary/30 text-ca-primary font-mono-code font-bold text-xs shrink-0">
            {String(number).padStart(2, '0')}
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold font-serif-astro text-ca-text tracking-wide">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-ca-text-muted mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {status && (
          <div className="shrink-0 self-start sm:self-center">
            <ReportStatusBadge status={status} />
          </div>
        )}
      </div>

      {/* Section Content */}
      <div className="space-y-4">
        {children}
      </div>
    </section>
  );
};
