import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BirthFormModal } from './BirthFormModal';
import { ChartProfileService } from '../features/chart-profiles/chartProfileService';
import { DEFAULT_BIRTH_DETAILS } from '../app/AppState';
import { AyanamsaType, type BirthDetails } from '../types';
import type { ChartProfile } from '../features/chart-profiles/chartProfileSchema';

const currentDetails = DEFAULT_BIRTH_DETAILS;

function renderModal(service?: ChartProfileService) {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(
    <BirthFormModal
      isOpen
      onClose={onClose}
      currentDetails={currentDetails}
      onSave={onSave}
      service={service}
    />
  );
  return { onSave, onClose };
}

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
});

describe('BirthFormModal saved chart profiles', () => {
  it('starts with blank birth fields and Lahiri ayanamsa when no chart is selected', () => {
    render(
      <BirthFormModal
        isOpen
        onClose={() => undefined}
        onSave={() => undefined}
      />
    );
    const dialog = screen.getByRole('dialog');
    expect(screen.getByPlaceholderText('e.g. CoreAstro Test Vector 1')).toHaveValue('');
    expect(screen.getByPlaceholderText('e.g. Ujjain, Muzaffarpur, London...')).toHaveValue('');
    expect(screen.getByLabelText('Birth date and time')).toHaveValue('');
    expect(screen.getByPlaceholderText('Enter IANA timezone, e.g. Asia/Kolkata')).toHaveValue('');
    expect(screen.getByPlaceholderText('e.g. 23.1793')).toHaveValue(null);
    expect(screen.getByPlaceholderText('e.g. 75.7849')).toHaveValue(null);
    expect(dialog.querySelector('select')).toHaveValue(AyanamsaType.LAHIRI);
  });

  it('lists saved profiles, populates the form on click, and deletes them', async () => {
    const service = new ChartProfileService(window.localStorage, () => new Date(), () => 'profile-1');
    const savedBirth: BirthDetails = {
      name: 'Restored Person',
      placeOfBirth: 'Mumbai, India',
      dateTimeStr: '1990-01-15T05:30:00Z',
      timeZone: 'Asia/Kolkata',
      latitude: 19.076,
      longitude: 72.8777,
      ayanamsa: AyanamsaType.LAHIRI
    };
    service.saveProfile('Mumbai Chart', savedBirth);

    renderModal(service);

    expect(screen.getByRole('heading', { name: 'Saved Chart Profiles' })).toBeInTheDocument();
    expect(screen.getByText(/Saved on this browser\/device only/)).toBeInTheDocument();

    fireEvent.click(await screen.findByRole('button', { name: 'Mumbai Chart' }));

    expect(screen.getByPlaceholderText('e.g. CoreAstro Test Vector 1')).toHaveValue('Restored Person');
    expect(screen.getByPlaceholderText('e.g. 23.1793')).toHaveValue(19.076);
    expect(screen.getByPlaceholderText('e.g. 75.7849')).toHaveValue(72.8777);

    fireEvent.click(screen.getByRole('button', { name: 'Delete profile Mumbai Chart' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Mumbai Chart' })).not.toBeInTheDocument();
    });
    const listed = service.listProfiles();
    expect(listed.ok && listed.value).toHaveLength(0);
  });

  it('persists a profile via the service when the save checkbox is checked', () => {
    const service = new ChartProfileService(window.localStorage, () => new Date(), () => 'saved-1');
    const { onSave, onClose } = renderModal(service);

    fireEvent.click(screen.getByRole('checkbox', { name: /save as chart profile/i }));
    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    const listed = service.listProfiles();
    expect(listed.ok).toBe(true);
    if (listed.ok) {
      expect(listed.value).toHaveLength(1);
      expect(listed.value[0].label).toBe('CoreAstro Test Chart');
      expect(listed.value[0].birthDetails.latitude).toBe(currentDetails.latitude);
    }
  });

  it('does not save a profile when the checkbox is unchecked', () => {
    const service = new ChartProfileService(window.localStorage, () => new Date(), () => 'saved-2');
    const { onSave } = renderModal(service);

    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const listed = service.listProfiles();
    expect(listed.ok && listed.value).toHaveLength(0);
  });

  it('surfaces a save failure without blocking onSave or onClose', async () => {
    const failingService = {
      listProfiles: () => ({ ok: true as const, value: [] }),
      migrateProfileStore: () => ({ ok: true as const, value: [] }),
      saveProfile: () => ({ ok: false as const, error: 'LIMIT_REACHED' as const }),
      deleteProfile: () => ({ ok: true as const, value: undefined })
    } as unknown as ChartProfileService;
    const { onSave, onClose } = renderModal(failingService);

    fireEvent.click(screen.getByRole('checkbox', { name: /save as chart profile/i }));
    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('alert')).toHaveTextContent('Profile limit reached');
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: 4000 });
  });

  it('clears a profile-save warning when a saved chart profile is selected', () => {
    const savedProfile: ChartProfile = {
      id: 'existing-profile',
      label: 'Existing chart',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      birthDetails: currentDetails
    };
    const service = {
      listProfiles: () => ({ ok: true as const, value: [savedProfile] }),
      migrateProfileStore: () => ({ ok: true as const, value: [savedProfile] }),
      saveProfile: () => ({ ok: false as const, error: 'LIMIT_REACHED' as const }),
      deleteProfile: () => ({ ok: true as const, value: undefined })
    } as unknown as ChartProfileService;
    renderModal(service);

    fireEvent.click(screen.getByRole('checkbox', { name: /save as chart profile/i }));
    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));
    expect(screen.getByText(/Profile limit reached/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Existing chart' }));
    expect(screen.queryByText(/Profile limit reached/)).not.toBeInTheDocument();
  });

  it('clears a prior profile-save warning after the next successful save', () => {
    const savedProfile: ChartProfile = {
      id: 'successful-profile',
      label: 'CoreAstro Test Chart',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      birthDetails: currentDetails
    };
    const saveProfile = vi.fn()
      .mockReturnValueOnce({ ok: false as const, error: 'LIMIT_REACHED' as const })
      .mockReturnValueOnce({ ok: true as const, value: savedProfile });
    const service = {
      listProfiles: () => ({ ok: true as const, value: [] }),
      migrateProfileStore: () => ({ ok: true as const, value: [] }),
      saveProfile,
      deleteProfile: () => ({ ok: true as const, value: undefined })
    } as unknown as ChartProfileService;
    renderModal(service);

    fireEvent.click(screen.getByRole('checkbox', { name: /save as chart profile/i }));
    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));
    expect(screen.getByText(/Profile limit reached/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));
    expect(screen.queryByText(/Profile limit reached/)).not.toBeInTheDocument();
  });

  it('ignores stale warning-close timers and announces the active warning after dialog close', async () => {
    vi.useFakeTimers();
    const service = {
      listProfiles: () => ({ ok: true as const, value: [] }),
      migrateProfileStore: () => ({ ok: true as const, value: [] }),
      saveProfile: () => ({ ok: false as const, error: 'LIMIT_REACHED' as const }),
      deleteProfile: () => ({ ok: true as const, value: undefined })
    } as unknown as ChartProfileService;
    const onSave = vi.fn();
    const onClose = vi.fn();
    const Harness: React.FC = () => {
      const [isOpen, setIsOpen] = React.useState(true);
      return (
        <BirthFormModal
          isOpen={isOpen}
          onClose={() => {
            onClose();
            setIsOpen(false);
          }}
          currentDetails={currentDetails}
          onSave={onSave}
          service={service}
        />
      );
    };
    const view = render(<Harness />);

    fireEvent.click(screen.getByRole('checkbox', { name: /save as chart profile/i }));
    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));
    act(() => vi.advanceTimersByTime(800));
    fireEvent.click(screen.getByRole('button', { name: /calculate chart/i }));
    act(() => vi.advanceTimersByTime(800));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(800));
    expect(onClose).toHaveBeenCalledOnce();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Profile limit reached');
    view.unmount();
  });
});
