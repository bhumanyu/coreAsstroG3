import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChartWorkspacePage } from '../ChartWorkspacePage';
import { ChartProfileService } from '../../features/chart-profiles/chartProfileService';
import type { StorageLike } from '../../features/chart-profiles/chartProfileStorage';
import { DEFAULT_BIRTH_DETAILS } from '../../app/AppState';

function createMemoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => data.clear(),
    key: () => null,
    get length() { return data.size; }
  } as StorageLike & { data: Map<string, string> };
}

function createServiceWithProfiles(count: number): ChartProfileService {
  const storage = createMemoryStorage();
  const service = new ChartProfileService(storage, () => new Date('2026-01-01T00:00:00Z'), () => `id-${Math.random()}`);
  for (let i = 0; i < count; i += 1) {
    service.saveProfile(`Chart ${i + 1}`, { ...DEFAULT_BIRTH_DETAILS, name: `Person ${i + 1}` });
  }
  return service;
}

describe('ChartWorkspacePage', () => {
  it('lists saved profiles and opens one through onOpenProfile', () => {
    const service = createServiceWithProfiles(2);
    const onOpenProfile = vi.fn();
    render(<ChartWorkspacePage service={service} onOpenProfile={onOpenProfile} />);

    expect(screen.getByText('Chart 1')).toBeInTheDocument();
    expect(screen.getByText('Chart 2')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]);
    expect(onOpenProfile).toHaveBeenCalledTimes(1);
    expect(onOpenProfile.mock.calls[0][0]).toEqual(expect.objectContaining({
      birthDetails: expect.objectContaining({ name: 'Person 1' })
    }));
  });

  it('compares two selected profiles side by side', () => {
    const service = createServiceWithProfiles(2);
    render(<ChartWorkspacePage service={service} />);

    const compareA = screen.getAllByRole('button', { name: 'Compare A' });
    const compareB = screen.getAllByRole('button', { name: 'Compare B' });
    fireEvent.click(compareA[0]);
    fireEvent.click(compareB[1]);

    expect(screen.getByText('Compare birth details')).toBeInTheDocument();
    expect(screen.getAllByText('Person 1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Person 2').length).toBeGreaterThan(0);
  });

  it('marks a profile as active', () => {
    const service = createServiceWithProfiles(1);
    render(<ChartWorkspacePage service={service} />);

    fireEvent.click(screen.getByRole('button', { name: 'Set active' }));
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('shows the empty state when no profiles exist', () => {
    const service = createServiceWithProfiles(0);
    render(<ChartWorkspacePage service={service} />);
    expect(screen.getByText('No saved profiles on this browser/device.')).toBeInTheDocument();
  });
});
