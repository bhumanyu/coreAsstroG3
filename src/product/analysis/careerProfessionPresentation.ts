/** Group only by the stable domain/family pair. No ranking or evidence inference. */
export function groupProfessionCandidates<T extends {
  readonly candidateId: string;
  readonly domain?: string;
  readonly family: string;
}>(candidates: readonly T[]): readonly {
  readonly key: string;
  readonly family: string;
  readonly domain?: string;
  readonly members: readonly T[];
}[] {
  const groups = new Map<string, { key: string; domain?: string; family: string; members: T[] }>();
  for (const candidate of candidates) {
    const key = JSON.stringify([candidate.domain ?? null, candidate.family]);
    const group = groups.get(key) ?? { key, domain: candidate.domain, family: candidate.family, members: [] };
    group.members.push(candidate);
    groups.set(key, group);
  }
  const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
  return [...groups.values()].sort((a, b) => compare(a.key, b.key)).map(group => ({
    ...group, members: [...group.members].sort((a, b) => compare(a.candidateId, b.candidateId))
  }));
}
