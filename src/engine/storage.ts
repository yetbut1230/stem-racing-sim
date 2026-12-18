import type { MetaProgress, RecordEntry } from '../types.ts';

const STORAGE_KEY = 'stem_racing_sim_meta_v2';

const DEFAULT_META: MetaProgress = {
  unlockedAchievements: [],
  unlockedEndings: [],
  fastestRuns: [],
  totalRuns: 0,
};

export function loadMetaProgress(): MetaProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_META };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_META };
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    return {
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings)
        ? parsed.unlockedEndings
        : [],
      fastestRuns: Array.isArray(parsed.fastestRuns) ? parsed.fastestRuns : [],
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
    };
  } catch {
    return { ...DEFAULT_META };
  }
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    }
  } catch {
    // ignore quota errors
  }
}

export function recordCompletedRun(params: {
  endingId?: string;
  newAchievements: string[];
  records: RecordEntry[];
  countAsFinishedRun: boolean;
}): MetaProgress {
  const current = loadMetaProgress();
  const unlockedAch = Array.from(
    new Set([...current.unlockedAchievements, ...params.newAchievements])
  );
  const unlockedEnd = params.endingId
    ? Array.from(new Set([...current.unlockedEndings, params.endingId]))
    : current.unlockedEndings;

  const combinedRecords = [...current.fastestRuns, ...params.records]
    .sort((a, b) => a.time - b.time)
    .slice(0, 5);

  const next: MetaProgress = {
    unlockedAchievements: unlockedAch,
    unlockedEndings: unlockedEnd,
    fastestRuns: combinedRecords,
    totalRuns: current.totalRuns + (params.countAsFinishedRun ? 1 : 0),
  };
  saveMetaProgress(next);
  return next;
}
