import { validateBirthDetails } from '../../core/validation/birthDetailsValidation';
import type { BirthDetails } from '../../types';
import {
  CHART_PROFILE_SCHEMA_VERSION,
  MAX_SAVED_PROFILES,
  copyBirthDetails,
  isValidProfileLabel,
  isChartProfileStoreV0,
  isChartProfileStoreV1,
  isChartProfileStoreV2,
  type ChartProfile,
  type ChartProfileStoreV0,
  type ChartProfileStoreV1,
  type ChartProfileStoreV2
} from './chartProfileSchema';
import {
  readChartProfileStore,
  writeChartProfileStore,
  type ProfileStoreReadResult,
  type StorageLike
} from './chartProfileStorage';

export type ChartProfileOperationError =
  | 'DUPLICATE_ID'
  | 'LIMIT_REACHED'
  | 'INVALID_LABEL'
  | 'NOT_FOUND'
  | 'INVALID_BIRTH_DETAILS'
  | 'CORRUPT'
  | 'UNAVAILABLE'
  | 'QUOTA'
  | 'UNSUPPORTED_VERSION'
  | 'MIGRATION_REQUIRED'
  | 'INVALID_IMPORT';

export type ChartProfileResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: ChartProfileOperationError };

function mapReadError(result: ProfileStoreReadResult): ChartProfileOperationError | undefined {
  switch (result.status) {
    case 'CORRUPT': return 'CORRUPT';
    case 'UNAVAILABLE': return 'UNAVAILABLE';
    case 'UNSUPPORTED_VERSION': return 'UNSUPPORTED_VERSION';
    case 'LEGACY': return 'MIGRATION_REQUIRED';
    case 'MIGRATION_FAILED': return result.error;
    case 'EMPTY':
    case 'READY': return undefined;
  }
}

function toV2(store: ChartProfileStoreV0 | ChartProfileStoreV1): ChartProfileStoreV2 {
  const profiles = isChartProfileStoreV0(store)
    ? store.profiles.map(({ birth, ...profile }) => ({
      ...profile,
      birthDetails: copyBirthDetails(birth)
    }))
    : store.profiles.map((profile) => ({ ...profile, birthDetails: copyBirthDetails(profile.birthDetails) }));
  return {
    schemaVersion: CHART_PROFILE_SCHEMA_VERSION,
    activeProfileId: null,
    profiles
  };
}

function cloneProfile(profile: ChartProfile): ChartProfile {
  return { ...profile, birthDetails: copyBirthDetails(profile.birthDetails) };
}

interface MutableStore {
  profiles: ChartProfile[];
  activeProfileId: string | null;
}

export class ChartProfileService {
  constructor(
    private readonly storage?: StorageLike | null,
    private readonly now: () => Date = () => new Date(),
    private readonly createId: () => string = () =>
      globalThis.crypto?.randomUUID?.()
        ?? `profile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  ) {}

  listProfiles(): ChartProfileResult<readonly ChartProfile[]> {
    const read = this.read();
    const readError = mapReadError(read);
    if (readError) return { ok: false, error: readError };
    return { ok: true, value: read.status === 'READY' ? read.store.profiles.map(cloneProfile) : [] };
  }

  /** Returns the profile marked active in the V2 store, if any. */
  getActiveProfile(): ChartProfileResult<ChartProfile | undefined> {
    const read = this.read();
    const readError = mapReadError(read);
    if (readError) return { ok: false, error: readError };
    if (read.status !== 'READY' || !read.store.activeProfileId) {
      return { ok: true, value: undefined };
    }
    const profile = read.store.profiles.find((entry) => entry.id === read.store.activeProfileId);
    return { ok: true, value: profile ? cloneProfile(profile) : undefined };
  }

  /** Marks a profile as active. Pass `null` to clear the active selection. */
  setActiveProfile(id: string | null): ChartProfileResult<ChartProfile | undefined> {
    const existing = this.readForMutation();
    if (!existing.ok) return existing;
    if (id !== null && !existing.value.profiles.some((profile) => profile.id === id)) {
      return { ok: false, error: 'NOT_FOUND' };
    }
    const store: ChartProfileStoreV2 = {
      schemaVersion: CHART_PROFILE_SCHEMA_VERSION,
      activeProfileId: id,
      profiles: existing.value.profiles
    };
    const write = writeChartProfileStore(store, this.storage);
    if (write.status !== 'SAVED') return { ok: false, error: write.status };
    const profile = id === null ? undefined : existing.value.profiles.find((entry) => entry.id === id);
    return { ok: true, value: profile ? cloneProfile(profile) : undefined };
  }

  saveProfile(label: string, birthDetails: BirthDetails, id = this.createId()): ChartProfileResult<ChartProfile> {
    const normalizedLabel = label.trim();
    if (!isValidProfileLabel(normalizedLabel)) return { ok: false, error: 'INVALID_LABEL' };
    if (validateBirthDetails(birthDetails).length > 0) return { ok: false, error: 'INVALID_BIRTH_DETAILS' };
    const existing = this.readForMutation();
    if (!existing.ok) return existing;
    if (existing.value.profiles.some((profile) => profile.id === id)) return { ok: false, error: 'DUPLICATE_ID' };
    if (existing.value.profiles.length >= MAX_SAVED_PROFILES) return { ok: false, error: 'LIMIT_REACHED' };

    const createdAt = this.now().toISOString();
    const profile: ChartProfile = {
      id,
      label: normalizedLabel,
      createdAt,
      updatedAt: createdAt,
      birthDetails: copyBirthDetails(birthDetails)
    };
    const write = this.writeStore({
      profiles: [...existing.value.profiles, profile],
      activeProfileId: existing.value.activeProfileId
    });
    if (write !== 'SAVED') return { ok: false, error: write };
    return { ok: true, value: cloneProfile(profile) };
  }

  renameProfile(id: string, label: string): ChartProfileResult<ChartProfile> {
    const normalizedLabel = label.trim();
    if (!isValidProfileLabel(normalizedLabel)) return { ok: false, error: 'INVALID_LABEL' };
    const existing = this.readForMutation();
    if (!existing.ok) return existing;
    const index = existing.value.profiles.findIndex((profile) => profile.id === id);
    if (index < 0) return { ok: false, error: 'NOT_FOUND' };
    const updated = { ...existing.value.profiles[index], label: normalizedLabel, updatedAt: this.now().toISOString() };
    const profiles = existing.value.profiles.map((profile, i) => i === index ? updated : profile);
    const write = this.writeStore({ profiles, activeProfileId: existing.value.activeProfileId });
    return write === 'SAVED'
      ? { ok: true, value: cloneProfile(updated) }
      : { ok: false, error: write };
  }

  restoreProfile(id: string): ChartProfileResult<BirthDetails> {
    const existing = this.readForMutation();
    if (!existing.ok) return existing;
    const profile = existing.value.profiles.find((item) => item.id === id);
    if (!profile) return { ok: false, error: 'NOT_FOUND' };
    if (validateBirthDetails(profile.birthDetails).length > 0) return { ok: false, error: 'INVALID_BIRTH_DETAILS' };
    return { ok: true, value: copyBirthDetails(profile.birthDetails) };
  }

  deleteProfile(id: string): ChartProfileResult<void> {
    const existing = this.readForMutation();
    if (!existing.ok) return existing;
    if (!existing.value.profiles.some((profile) => profile.id === id)) return { ok: false, error: 'NOT_FOUND' };
    const profiles = existing.value.profiles.filter((profile) => profile.id !== id);
    // Deleting the active profile clears the active selection.
    const activeProfileId = existing.value.activeProfileId === id ? null : existing.value.activeProfileId;
    const write = this.writeStore({ profiles, activeProfileId });
    return write === 'SAVED' ? { ok: true, value: undefined } : { ok: false, error: write };
  }

  migrateProfileStore(): ChartProfileResult<readonly ChartProfile[]> {
    const read = readChartProfileStore(this.storage);
    if (read.status === 'READY' || read.status === 'EMPTY') {
      return { ok: true, value: read.status === 'READY' ? read.store.profiles.map(cloneProfile) : [] };
    }
    if (read.status !== 'LEGACY') {
      const error = mapReadError(read);
      return { ok: false, error: error ?? 'CORRUPT' };
    }
    const migrated = toV2(read.store);
    const write = writeChartProfileStore(migrated, this.storage);
    return write.status === 'SAVED'
      ? { ok: true, value: migrated.profiles.map(cloneProfile) }
      : { ok: false, error: write.status };
  }

  exportProfiles(): ChartProfileResult<string> {
    const read = this.read();
    const readError = mapReadError(read);
    if (readError) return { ok: false, error: readError };
    const store: ChartProfileStoreV2 = read.status === 'READY'
      ? {
        schemaVersion: CHART_PROFILE_SCHEMA_VERSION,
        activeProfileId: read.store.activeProfileId,
        profiles: read.store.profiles.map(cloneProfile)
      }
      : { schemaVersion: CHART_PROFILE_SCHEMA_VERSION, activeProfileId: null, profiles: [] };
    return { ok: true, value: JSON.stringify(store, null, 2) };
  }

  importProfiles(
    serialized: string,
    strategy: 'SKIP_DUPLICATES' | 'RENAME_DUPLICATES' = 'SKIP_DUPLICATES'
  ): ChartProfileResult<{ readonly importedCount: number; readonly skippedCount: number; readonly renamedCount: number }> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(serialized);
    } catch {
      return { ok: false, error: 'INVALID_IMPORT' };
    }

    if (!isChartProfileStoreV2(parsed) && !isChartProfileStoreV1(parsed) && !isChartProfileStoreV0(parsed)) {
      return { ok: false, error: 'INVALID_IMPORT' };
    }
    const imported = isChartProfileStoreV2(parsed)
      ? parsed.profiles.map(cloneProfile)
      : toV2(parsed).profiles;
    const existing = this.readForMutation();
    if (!existing.ok) return existing;

    const profiles = [...existing.value.profiles];
    let importedCount = 0;
    let skippedCount = 0;
    let renamedCount = 0;
    const normalizedLabel = (label: string) => label.trim().toLocaleLowerCase();

    for (const source of imported) {
      if (validateBirthDetails(source.birthDetails).length > 0) {
        return { ok: false, error: 'INVALID_IMPORT' };
      }
      const idCollision = profiles.some(profile => profile.id === source.id);
      const labelCollision = profiles.some(profile => normalizedLabel(profile.label) === normalizedLabel(source.label));
      if (idCollision || labelCollision) {
        if (strategy === 'SKIP_DUPLICATES') {
          skippedCount += 1;
          continue;
        }
        let nextId = source.id;
        if (idCollision) {
          do { nextId = this.createId(); } while (profiles.some(profile => profile.id === nextId));
        }
        let nextLabel = source.label;
        if (labelCollision) {
          let suffix = 2;
          do {
            nextLabel = source.label + ' (Imported ' + suffix + ')';
            suffix += 1;
          } while (profiles.some(profile => normalizedLabel(profile.label) === normalizedLabel(nextLabel)));
        }
        profiles.push({
          ...cloneProfile(source),
          id: nextId,
          label: nextLabel,
          updatedAt: this.now().toISOString()
        });
        importedCount += 1;
        renamedCount += 1;
      } else {
        profiles.push(cloneProfile(source));
        importedCount += 1;
      }
    }

    if (profiles.length > MAX_SAVED_PROFILES) return { ok: false, error: 'LIMIT_REACHED' };
    const write = this.writeStore({ profiles, activeProfileId: existing.value.activeProfileId });
    if (write !== 'SAVED') return { ok: false, error: write };
    return { ok: true, value: { importedCount, skippedCount, renamedCount } };
  }

  deleteAllProfiles(): ChartProfileResult<void> {
    const read = this.read();
    const readError = mapReadError(read);
    if (readError) return { ok: false, error: readError };
    const write = writeChartProfileStore({
      schemaVersion: CHART_PROFILE_SCHEMA_VERSION,
      activeProfileId: null,
      profiles: []
    }, this.storage);
    return write.status === 'SAVED' ? { ok: true, value: undefined } : { ok: false, error: write.status };
  }

  /**
   * Read path with automatic legacy migration: V0/V1 stores are migrated to
   * the current schema on first read so callers never see MIGRATION_REQUIRED.
   * Genuine migration failures (quota/unavailable) surface as errors.
   */
  private read(): ProfileStoreReadResult {
    const read = readChartProfileStore(this.storage);
    if (read.status !== 'LEGACY') return read;
    const migrated = this.migrateProfileStore();
    if (!migrated.ok) {
      return {
        status: 'MIGRATION_FAILED',
        error: migrated.error === 'QUOTA' || migrated.error === 'UNAVAILABLE'
          ? migrated.error
          : 'UNAVAILABLE'
      };
    }
    return readChartProfileStore(this.storage);
  }

  private writeStore(store: MutableStore): ChartProfileOperationError | 'SAVED' {
    const write = writeChartProfileStore({
      schemaVersion: CHART_PROFILE_SCHEMA_VERSION,
      activeProfileId: store.activeProfileId,
      profiles: store.profiles
    }, this.storage);
    return write.status === 'SAVED' ? 'SAVED' : write.status;
  }

  private readForMutation(): ChartProfileResult<MutableStore> {
    const read = this.read();
    const readError = mapReadError(read);
    if (readError) return { ok: false, error: readError };
    if (read.status !== 'READY') {
      return { ok: true, value: { profiles: [], activeProfileId: null } };
    }
    // Read-time integrity: a dangling activeProfileId is treated as null.
    const activeProfileId = read.store.profiles.some((profile) => profile.id === read.store.activeProfileId)
      ? read.store.activeProfileId
      : null;
    return {
      ok: true,
      value: {
        profiles: [...read.store.profiles],
        activeProfileId
      }
    };
  }
}
