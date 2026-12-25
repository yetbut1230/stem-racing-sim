import { DEFAULT_LIVERY, DEFAULT_TUNING, normalizeRacingNumber } from '../data/livery.ts';
import type {
  ActiveRunSave,
  GamePhase,
  GameState,
  MetaProgress,
  RecordEntry,
  SavedCarBlueprint,
  Stats,
} from '../types.ts';

const STORAGE_KEY = 'stem_racing_sim_meta_v2';
const ACTIVE_RUN_KEY = 'stem_racing_sim_active_run_v5';
const MAX_HALL_OF_FAME = 8;

const VALID_ACTIVE_PHASES = new Set<GamePhase>([
  'weekly',
  'midseason',
  'milestone',
  'event',
  'raceday',
]);

const DEFAULT_META: MetaProgress = {
  unlockedAchievements: [],
  unlockedEndings: [],
  fastestRuns: [],
  totalRuns: 0,
  hallOfFame: [],
};

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

function isValidStats(val: unknown): val is Stats {
  if (!isRecord(val)) return false;
  return (
    isFiniteNumber(val.aero) &&
    isFiniteNumber(val.mfg) &&
    isFiniteNumber(val.compliance) &&
    isFiniteNumber(val.portfolio) &&
    isFiniteNumber(val.presentation)
  );
}

function isValidSavedBlueprint(val: unknown): val is SavedCarBlueprint {
  if (!isRecord(val)) return false;
  if (typeof val.id !== 'string' || !val.id) return false;
  if (typeof val.teamName !== 'string' || !val.teamName) return false;
  if (val.carVersion !== 'V.1' && val.carVersion !== 'V.2' && val.carVersion !== 'V.3') {
    return false;
  }
  if (!isRecord(val.equippedParts)) return false;
  if (!isRecord(val.livery) || !isRecord(val.tuning)) return false;
  if (!isFiniteNumber(val.bestTime)) return false;
  if (val.stage !== 'regional' && val.stage !== 'world') return false;
  return isFiniteNumber(val.aero) && isFiniteNumber(val.mfg) && typeof val.dateStr === 'string';
}

export function normalizeMetaProgress(raw: unknown): MetaProgress {
  if (!isRecord(raw)) {
    return {
      unlockedAchievements: [],
      unlockedEndings: [],
      fastestRuns: [],
      totalRuns: 0,
      hallOfFame: [],
    };
  }

  const unlockedAchievements = Array.isArray(raw.unlockedAchievements)
    ? raw.unlockedAchievements.filter((v): v is string => typeof v === 'string')
    : [];
  const unlockedEndings = Array.isArray(raw.unlockedEndings)
    ? raw.unlockedEndings.filter((v): v is string => typeof v === 'string')
    : [];
  const fastestRuns = Array.isArray(raw.fastestRuns)
    ? (raw.fastestRuns.filter((v) => isRecord(v) && isFiniteNumber(v.time)) as unknown as RecordEntry[])
    : [];
  const totalRuns =
    isFiniteNumber(raw.totalRuns) && raw.totalRuns >= 0 ? Math.floor(raw.totalRuns) : 0;
  const hallOfFame = Array.isArray(raw.hallOfFame)
    ? raw.hallOfFame.filter(isValidSavedBlueprint).slice(0, MAX_HALL_OF_FAME)
    : [];

  return {
    unlockedAchievements,
    unlockedEndings,
    fastestRuns,
    totalRuns,
    hallOfFame,
  };
}

export function appendHallOfFame(
  list: SavedCarBlueprint[],
  entry: SavedCarBlueprint,
): SavedCarBlueprint[] {
  const deduped = list.filter((item) => item.id !== entry.id);
  const next = [entry, ...deduped];
  next.sort((a, b) => a.bestTime - b.bestTime);
  return next.slice(0, MAX_HALL_OF_FAME);
}

const VALID_CAR_VERSIONS = new Set(['V.1', 'V.2', 'V.3']);
const VALID_DIFFICULTIES = new Set(['easy', 'normal', 'hard']);
const VALID_MODES = new Set(['standard', 'zero_budget', 'sub_1s']);
const STATION_KEYS = [
  'aero_rd',
  'cnc_mfg',
  'track_test',
  'docs_pit',
  'sponsor',
  'rest',
] as const;

function isValidCrewMember(val: unknown): boolean {
  if (!isRecord(val)) return false;
  return (
    typeof val.id === 'string' &&
    val.id.length > 0 &&
    typeof val.name === 'string' &&
    typeof val.favAction === 'string' &&
    isRecord(val.effects)
  );
}

function isValidTalent(val: unknown): boolean {
  if (!isRecord(val)) return false;
  return typeof val.id === 'string' && typeof val.name === 'string' && isRecord(val.effects);
}

function isValidEquippedParts(val: unknown): boolean {
  if (!isRecord(val)) return false;
  return (
    typeof val.wing === 'string' &&
    typeof val.sidepod === 'string' &&
    typeof val.wheels === 'string' &&
    typeof val.coating === 'string'
  );
}

function isValidStationedCrew(val: unknown): boolean {
  if (!isRecord(val)) return false;
  return STATION_KEYS.every((k) => Array.isArray(val[k]));
}

export function parseActiveRunSave(raw: string): ActiveRunSave | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed.version !== 5) return null;
    if (typeof parsed.savedAt !== 'string' || !parsed.savedAt) return null;
    if (!isRecord(parsed.gameState)) return null;

    const gs = parsed.gameState;
    if (typeof gs.teamName !== 'string' || gs.teamName.trim().length === 0) return null;
    if (typeof gs.mode !== 'string' || !VALID_MODES.has(gs.mode)) return null;
    if (typeof gs.difficulty !== 'string' || !VALID_DIFFICULTIES.has(gs.difficulty)) return null;
    if (
      !isRecord(gs.challenges) ||
      typeof gs.challenges.zeroBudget !== 'boolean' ||
      typeof gs.challenges.sub1s !== 'boolean'
    ) {
      return null;
    }
    if (!isFiniteNumber(gs.week) || gs.week < 1 || gs.week > 24) return null;
    if (!isFiniteNumber(gs.maxWeek) || (gs.maxWeek !== 16 && gs.maxWeek !== 24)) return null;
    if (typeof gs.phase !== 'string' || !VALID_ACTIVE_PHASES.has(gs.phase as GamePhase)) {
      return null;
    }
    if (gs.phase === 'milestone' && !isRecord(gs.activeMilestone)) return null;
    if (gs.phase === 'event' && !isRecord(gs.activeEvent)) return null;

    if (!Array.isArray(gs.crew) || gs.crew.length === 0 || !gs.crew.every(isValidCrewMember)) {
      return null;
    }
    if (!isValidStationedCrew(gs.weeklyStationedCrew)) return null;
    if (!isValidStats(gs.stats)) return null;
    if (!isFiniteNumber(gs.budget) || !isFiniteNumber(gs.stamina) || !isFiniteNumber(gs.carWeight)) {
      return null;
    }
    if (!isValidEquippedParts(gs.equippedParts)) return null;
    if (!Array.isArray(gs.unlockedPartIds)) return null;
    if (typeof gs.carVersion !== 'string' || !VALID_CAR_VERSIONS.has(gs.carVersion)) return null;
    if (typeof gs.midSeasonDone !== 'boolean' || typeof gs.midSeasonWon !== 'boolean') return null;
    if (!Array.isArray(gs.selectedTalents) || !gs.selectedTalents.every(isValidTalent)) {
      return null;
    }
    if (!isFiniteNumber(gs.apRemaining)) return null;
    if (!Array.isArray(gs.selectedActions)) return null;
    if (!Array.isArray(gs.seenEventIds)) return null;
    if (!Array.isArray(gs.resolvedMilestones)) return null;
    if (!isRecord(gs.milestoneChoices)) return null;
    if (!Array.isArray(gs.flags)) return null;
    if (!Array.isArray(gs.log)) return null;
    if (gs.regionalResult !== null && gs.regionalResult !== undefined && !isRecord(gs.regionalResult)) {
      return null;
    }
    if (gs.worldResult !== null && gs.worldResult !== undefined && !isRecord(gs.worldResult)) {
      return null;
    }

    const rawLivery = isRecord(gs.livery) ? gs.livery : null;
    const rawPattern = rawLivery?.pattern;
    const normalizedLivery = {
      primaryColor:
        typeof rawLivery?.primaryColor === 'string' && rawLivery.primaryColor
          ? rawLivery.primaryColor
          : DEFAULT_LIVERY.primaryColor,
      accentColor:
        typeof rawLivery?.accentColor === 'string' && rawLivery.accentColor
          ? rawLivery.accentColor
          : DEFAULT_LIVERY.accentColor,
      pattern:
        rawPattern === 'solid' || rawPattern === 'stripe' || rawPattern === 'chevron'
          ? rawPattern
          : DEFAULT_LIVERY.pattern,
      racingNumber: normalizeRacingNumber(
        typeof rawLivery?.racingNumber === 'string'
          ? rawLivery.racingNumber
          : DEFAULT_LIVERY.racingNumber,
      ),
    };

    const rawTuning = isRecord(gs.tuning) ? gs.tuning : null;
    const normalizedTuning = {
      noseLength: isFiniteNumber(rawTuning?.noseLength)
        ? rawTuning.noseLength
        : DEFAULT_TUNING.noseLength,
      wingAngle: isFiniteNumber(rawTuning?.wingAngle)
        ? rawTuning.wingAngle
        : DEFAULT_TUNING.wingAngle,
      ballastShift: isFiniteNumber(rawTuning?.ballastShift)
        ? rawTuning.ballastShift
        : DEFAULT_TUNING.ballastShift,
    };

    const gameState: GameState = {
      ...(gs as unknown as GameState),
      livery: normalizedLivery,
      tuning: normalizedTuning,
      crewBonds: isRecord(gs.crewBonds)
        ? (gs.crewBonds as Record<string, number>)
        : {},
      crewOverdriveUsedIds: Array.isArray(gs.crewOverdriveUsedIds)
        ? gs.crewOverdriveUsedIds.filter((v): v is string => typeof v === 'string')
        : [],
      weeklyReassignUsed: Boolean(gs.weeklyReassignUsed),
      activeSponsors: Array.isArray(gs.activeSponsors)
        ? (gs.activeSponsors as GameState['activeSponsors'])
        : [],
      completedSponsorIds: Array.isArray(gs.completedSponsorIds)
        ? gs.completedSponsorIds.filter((v): v is string => typeof v === 'string')
        : [],
      usedComboIds: Array.isArray(gs.usedComboIds)
        ? gs.usedComboIds.filter((v): v is string => typeof v === 'string')
        : [],
    };

    return {
      version: 5,
      savedAt: parsed.savedAt,
      gameState,
    };
  } catch {
    return null;
  }
}

export function loadMetaProgress(): MetaProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_META, hallOfFame: [] };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_META, hallOfFame: [] };
    return normalizeMetaProgress(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_META, hallOfFame: [] };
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

export function saveActiveRun(state: GameState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (state.phase === 'ending' || state.phase === 'setup') {
      return;
    }
    const payload: ActiveRunSave = {
      version: 5,
      savedAt: new Date().toISOString(),
      gameState: state,
    };
    window.localStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function loadActiveRun(): ActiveRunSave | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(ACTIVE_RUN_KEY);
    if (!raw) return null;
    return parseActiveRunSave(raw);
  } catch {
    return null;
  }
}

export function clearActiveRun(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(ACTIVE_RUN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function recordCompletedRun(params: {
  endingId?: string;
  newAchievements: string[];
  records: RecordEntry[];
  countAsFinishedRun: boolean;
  carBlueprint?: SavedCarBlueprint;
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

  const nextHallOfFame = params.carBlueprint
    ? appendHallOfFame(current.hallOfFame ?? [], params.carBlueprint)
    : (current.hallOfFame ?? []);

  const next: MetaProgress = {
    unlockedAchievements: unlockedAch,
    unlockedEndings: unlockedEnd,
    fastestRuns: combinedRecords,
    totalRuns: current.totalRuns + (params.countAsFinishedRun ? 1 : 0),
    hallOfFame: nextHallOfFame,
  };
  saveMetaProgress(next);
  return next;
}
