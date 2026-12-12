import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Columns2, GitCompareArrows, Star } from 'lucide-react';
import { ChartProfileService } from '../features/chart-profiles/chartProfileService';
import type { ChartProfile } from '../features/chart-profiles/chartProfileSchema';
import { useActiveChart } from '../app/context/ActiveChartContext';

export interface ChartWorkspacePageProps {
  /** Activates a saved profile as the displayed chart (triggers analysis). */
  readonly onOpenProfile?: (profile: ChartProfile) => void;
  readonly service?: ChartProfileService;
}

const BIRTH_FIELDS = ['name', 'placeOfBirth', 'dateTimeStr', 'timeZone', 'ayanamsa'] as const;

/**
 * UX-18 (scoped): multi-chart workspace — browse saved profiles, open one as
 * the active chart, mark the active profile, and compare two profiles'
 * birth details side by side.
 */
export const ChartWorkspacePage: React.FC<ChartWorkspacePageProps> = ({
  onOpenProfile,
  service: suppliedService
}) => {
  const { t } = useTranslation('profiles');
  const activeChart = useActiveChart();
  const service = useMemo(() => suppliedService ?? new ChartProfileService(), [suppliedService]);
  const [profiles, setProfiles] = useState<readonly ChartProfile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [slotA, setSlotA] = useState<string | null>(null);
  const [slotB, setSlotB] = useState<string | null>(null);
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    const listed = service.listProfiles();
    if (!listed.ok) {
      setProfiles([]);
      setError(listed.error);
      return;
    }
    setProfiles(listed.value);
    const active = service.getActiveProfile();
    setActiveId(active.ok ? active.value?.id ?? null : null);
    setError('');
  }, [service]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const byId = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const profileA = slotA ? byId.get(slotA) : undefined;
  const profileB = slotB ? byId.get(slotB) : undefined;

  const handleSetActive = (profile: ChartProfile) => {
    // All chart switches route through ActiveChartContext.activateProfile.
    if (activeChart) {
      void activeChart.activateProfile(profile.id).then((result) => {
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setError('');
        refresh();
      });
      return;
    }
    const result = service.setActiveProfile(profile.id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    refresh();
  };

  const assignSlot = (slot: 'A' | 'B', id: string) => {
    if (slot === 'A') setSlotA(id || null); else setSlotB(id || null);
  };

  const renderBirthValue = (profile: ChartProfile | undefined, field: (typeof BIRTH_FIELDS)[number]) => {
    const value = profile?.birthDetails[field];
    return value === undefined || value === '' ? '—' : String(value);
  };

  return (
    <div className="space-y-6" data-testid="chart-workspace">
      <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-ca-primary/20 bg-ca-primary/10">
            <Columns2 className="h-5 w-5 text-ca-primary" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-serif-astro text-lg font-semibold text-ca-text">{t('workspace.title')}</h2>
            <p className="text-xs text-ca-text-muted">{t('workspace.description')}</p>
          </div>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-ca-danger">{t(`errors.${error}`, { defaultValue: error })}</p>}
        {profiles.length === 0 && !error && (
          <p className="mt-4 text-sm text-ca-text-muted">{t('noProfiles')}</p>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {profiles.map((profile) => (
            <li
              key={profile.id}
              className={`rounded-xl border p-4 ${profile.id === activeId ? 'border-ca-primary/40 bg-ca-primary/5' : 'border-ca-border bg-ca-bg/50'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ca-text">{profile.label}</h3>
                {profile.id === activeId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ca-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ca-primary">
                    <Star className="h-3 w-3" aria-hidden="true" />
                    {t('workspace.active')}
                  </span>
                )}
              </div>
              <p className="mt-1 truncate text-xs text-ca-text-muted">
                {profile.birthDetails.placeOfBirth ?? '—'} · {profile.birthDetails.dateTimeStr}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => onOpenProfile(profile)}
                    className="rounded-lg bg-ca-primary px-3 py-1.5 text-xs font-medium text-ca-bg transition-colors hover:bg-ca-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
                  >
                    {t('workspace.open')}
                  </button>
                )}
                {profile.id !== activeId && (
                  <button
                    type="button"
                    onClick={() => handleSetActive(profile)}
                    className="rounded-lg border border-ca-border px-3 py-1.5 text-xs font-medium text-ca-text transition-colors hover:border-ca-primary/50 hover:text-ca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
                  >
                    {t('workspace.setActive')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => assignSlot('A', profile.id)}
                  aria-pressed={slotA === profile.id}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary ${slotA === profile.id ? 'border-ca-primary/60 bg-ca-primary/10 text-ca-primary' : 'border-ca-border text-ca-text-muted hover:text-ca-text'}`}
                >
                  {t('workspace.compareA')}
                </button>
                <button
                  type="button"
                  onClick={() => assignSlot('B', profile.id)}
                  aria-pressed={slotB === profile.id}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary ${slotB === profile.id ? 'border-ca-primary/60 bg-ca-primary/10 text-ca-primary' : 'border-ca-border text-ca-text-muted hover:text-ca-text'}`}
                >
                  {t('workspace.compareB')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {(profileA || profileB) && (
        <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5">
          <div className="mb-4 flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-ca-primary" aria-hidden="true" />
            <h2 className="font-serif-astro text-lg font-semibold text-ca-text">{t('workspace.compareTitle')}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className="border-b border-ca-border text-xs uppercase tracking-wider text-ca-text-muted">
                  <th className="py-2 pr-4 font-medium">{t('workspace.field')}</th>
                  <th className="py-2 pr-4 font-medium">{profileA?.label ?? t('workspace.slotA')}</th>
                  <th className="py-2 font-medium">{profileB?.label ?? t('workspace.slotB')}</th>
                </tr>
              </thead>
              <tbody>
                {BIRTH_FIELDS.map((field) => (
                  <tr key={field} className="border-b border-ca-border/60 last:border-0">
                    <td className="py-2 pr-4 text-ca-text-muted">{t(`workspace.fields.${field}`)}</td>
                    <td className="py-2 pr-4 text-ca-text">{renderBirthValue(profileA, field)}</td>
                    <td className="py-2 text-ca-text">{renderBirthValue(profileB, field)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
