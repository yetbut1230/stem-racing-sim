import { TALENTS } from '../data/talents.ts';
import { MILESTONES } from '../data/milestones.ts';
import { GAME_EVENTS } from '../data/events.ts';
import { JUDGE_QUESTIONS } from '../data/judges.ts';
import { CAR_PARTS } from '../data/parts.ts';
import { CREW_CANDIDATES } from '../data/crew.ts';
import type {
  ActionDeltaChip,
  CarPart,
  ChallengeFlags,
  ChallengeMode,
  ChoiceRequirement,
  CompetitorScore,
  CrewMember,
  CrewMood,
  DecisionChoice,
  DifficultyLevel,
  EffectDelta,
  EndingResult,
  EquippedParts,
  GameEvent,
  GameState,
  JudgeQuestion,
  KnockoutRoundResult,
  Milestone,
  PartSlot,
  RaceResult,
  RiskCheck,
  ScrutineeringCheck,
  StatKey,
  Stats,
  StationedCrewMap,
  Talent,
  WeeklyActionDef,
  WeeklyActionId,
  WeeklyExecutionReport,
  WeeklyExecutionStep,
} from '../types.ts';

export const STAT_LABELS: Record<StatKey, string> = {
  aero: '氣動設計',
  mfg: '製造工藝',
  compliance: '規則合規',
  portfolio: '工程檔案',
  presentation: '簡報推廣',
};

export const WEEKLY_ACTIONS: WeeklyActionDef[] = [
  {
    id: 'aero_rd',
    code: 'ACT-01',
    name: 'CAD / CFD 氣動研發',
    subtitle: '優化 Fusion 曲面、前翼整流與 Ansys 模擬',
    budgetCost: 150,
    staminaDelta: -14,
    effectHint: '氣動 +7 · 車重 -0.6g · 體力 -14 · HK$150',
  },
  {
    id: 'cnc_mfg',
    code: 'ACT-02',
    name: 'CNC / 3D 打印製造',
    subtitle: 'Denford 加工、SLA 輪轂打印與水砂打磨',
    budgetCost: 400,
    staminaDelta: -16,
    effectHint: '製造 +7 · 合規 +3 · 體力 -16 · HK$400',
  },
  {
    id: 'track_test',
    code: 'ACT-03',
    name: '20m 跑道實測與配重',
    subtitle: 'CO2 實車發射、重心微調與確保 >= 50.0g',
    budgetCost: 200,
    staminaDelta: -12,
    effectHint: '合規 +6 · 製造 +3 · 氣動 +2 · 校準車重 · HK$200',
  },
  {
    id: 'docs_pit',
    code: 'ACT-04',
    name: '工程檔案與展位製作',
    subtitle: '撰寫 D&E Portfolio、工程圖與 Pit Display',
    budgetCost: 250,
    staminaDelta: -14,
    effectHint: '檔案 +7 · 簡報 +6 · 體力 -14 · HK$250',
  },
  {
    id: 'sponsor',
    code: 'ACT-05',
    name: '拉贊助與商業推廣',
    subtitle: '聯絡企業夥伴、更新贊助簡報與社群曝光',
    budgetCost: 0,
    staminaDelta: -12,
    effectHint: '經費 +HK$900~1,500 · 簡報 +2 · 體力 -12',
  },
  {
    id: 'rest',
    code: 'ACT-06',
    name: '團隊休整與功課清零',
    subtitle: '補覺、清功課避免實驗室鎖門與效率打折',
    budgetCost: 0,
    staminaDelta: 28,
    effectHint: '體力 +28 · 合規 +1 · 無花費',
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round3(val: number): number {
  return Math.round(val * 1000) / 1000;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawTalents(
  count = 5,
  difficulty: DifficultyLevel = 'normal'
): Talent[] {
  if (difficulty === 'easy') {
    const tierOrder: Record<Talent['tier'], number> = {
      epic: 0,
      rare: 1,
      common: 2,
      cursed: 3,
    };
    return [...TALENTS].sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);
  }

  const epicsAndRares = shuffle(
    TALENTS.filter((t) => t.tier === 'epic' || t.tier === 'rare')
  );
  const curseds = shuffle(TALENTS.filter((t) => t.tier === 'cursed'));
  const pickedIds = new Set<string>();
  const picked: Talent[] = [];

  if (epicsAndRares.length > 0) {
    picked.push(epicsAndRares[0]);
    pickedIds.add(epicsAndRares[0].id);
  }
  if (curseds.length > 0) {
    picked.push(curseds[0]);
    pickedIds.add(curseds[0].id);
    if (difficulty === 'hard' && curseds.length > 1 && Math.random() < 0.45) {
      picked.push(curseds[1]);
      pickedIds.add(curseds[1].id);
    }
  }

  const remaining = shuffle(TALENTS.filter((t) => !pickedIds.has(t.id)));
  for (const t of remaining) {
    if (picked.length >= count) break;
    picked.push(t);
    pickedIds.add(t.id);
  }

  return shuffle(picked);
}

const ALL_ACTION_IDS: WeeklyActionId[] = [
  'aero_rd',
  'cnc_mfg',
  'track_test',
  'docs_pit',
  'sponsor',
  'rest',
];

export function rollWeeklyStationedCrew(
  crew: CrewMember[]
): StationedCrewMap {
  const map: StationedCrewMap = {
    aero_rd: [],
    cnc_mfg: [],
    track_test: [],
    docs_pit: [],
    sponsor: [],
    rest: [],
  };
  for (const member of crew) {
    if (Math.random() < 0.65) {
      map[member.favAction].push(member.id);
    } else {
      const others = ALL_ACTION_IDS.filter((id) => id !== member.favAction);
      const pick = others[Math.floor(Math.random() * others.length)];
      map[pick].push(member.id);
    }
  }
  return map;
}

export function getStationBonusInfo(
  state: GameState,
  actionId: WeeklyActionId
): {
  stationedMembers: CrewMember[];
  mult: number;
  hasSpecialist: boolean;
  hasSynergy: boolean;
  badgeLabel: string;
} {
  const ids = state.weeklyStationedCrew[actionId] ?? [];
  const stationedMembers = ids
    .map((id) => state.crew.find((c) => c.id === id))
    .filter((c): c is CrewMember => Boolean(c));
  const hasSpecialist = stationedMembers.some((c) => c.favAction === actionId);
  const hasSynergy = stationedMembers.length >= 2;
  let mult = 1.0;
  if (hasSpecialist) mult += 0.2;
  if (hasSynergy) mult += 0.15;

  let badgeLabel = '';
  if (hasSpecialist && hasSynergy) {
    badgeLabel = '雙人專長協同 +35%';
  } else if (hasSpecialist) {
    badgeLabel = '專長駐場 +20%';
  } else if (hasSynergy) {
    badgeLabel = '雙人協同 +15%';
  }

  return { stationedMembers, mult, hasSpecialist, hasSynergy, badgeLabel };
}

export function getCrewMood(state: GameState, member: CrewMember): CrewMood {
  if (state.stamina < 20) return 'burnout';
  if (state.stamina < 38 || state.carWeight < 50.0 || state.budget < 0) {
    return 'tired';
  }
  if (state.stamina >= 68 && state.budget >= 1500 && state.carWeight >= 50.0) {
    const stationedHere = (state.weeklyStationedCrew[member.favAction] ?? []).includes(
      member.id
    );
    if (stationedHere || state.carVersion !== 'V.1') return 'great';
  }
  return 'good';
}

export function getCrewBubbleText(
  state: GameState,
  member: CrewMember
): string {
  if (state.carWeight < 50.0) return member.quotes.underweight;
  if (state.stamina < 28) return member.quotes.tired;
  if (state.budget < 600) return member.quotes.lowCash;
  if (state.week >= 12) return member.quotes.busy;
  return member.quotes.normal;
}

export const DEFAULT_EQUIPPED_PARTS: EquippedParts = {
  wing: 'wing_t1',
  sidepod: 'sidepod_t1',
  wheels: 'wheels_t1',
  coating: 'coating_t1',
};

export function getPartById(id: string): CarPart | undefined {
  return CAR_PARTS.find((p) => p.id === id);
}

export function getPartStatsSummary(equippedParts: EquippedParts): {
  aeroBonus: number;
  mfgBonus: number;
  complianceBonus: number;
  totalTier: number;
} {
  let aeroBonus = 0;
  let mfgBonus = 0;
  let complianceBonus = 0;
  let totalTier = 0;
  for (const slot of ['wing', 'sidepod', 'wheels', 'coating'] as PartSlot[]) {
    const part = getPartById(equippedParts[slot]);
    if (part) {
      aeroBonus += part.aeroBonus;
      mfgBonus += part.mfgBonus;
      complianceBonus += part.complianceBonus;
      totalTier += part.tier;
    }
  }
  return { aeroBonus, mfgBonus, complianceBonus, totalTier };
}

export function computeCarVersion(
  equippedParts: EquippedParts
): 'V.1' | 'V.2' | 'V.3' {
  let t2OrHigher = 0;
  let t3Count = 0;
  let totalTier = 0;
  for (const slot of ['wing', 'sidepod', 'wheels', 'coating'] as PartSlot[]) {
    const part = getPartById(equippedParts[slot]);
    if (part) {
      totalTier += part.tier;
      if (part.tier >= 2) t2OrHigher++;
      if (part.tier === 3) t3Count++;
    }
  }
  if (t3Count >= 3 || totalTier >= 10) return 'V.3';
  if (t2OrHigher >= 2 || totalTier >= 6) return 'V.2';
  return 'V.1';
}

function getCrewModifiers(crew: CrewMember[]) {
  let aeroBonus = 1;
  let aeroStaminaExtra = 0;
  let cncCostMult = 1;
  let sponsorGainMult = 1;
  let docsExtraCost = 0;
  let trackComplianceExtra = 0;
  let aeroWeightTrimOffset = 0;
  let docsGainMult = 1;
  let reactionOffset = 0;
  let trackAeroExtra = 0;
  let trackExtraCost = 0;
  let wheelCoatingPartCostMult = 1;
  let allActionCostMult = 1;
  let t3ReqExtra = 0;
  let restStaminaExtra = 0;
  let restPresExtra = 0;
  let lowStaminaGainMult = 1;
  let lowStaminaCompPenalty = 0;

  for (const m of crew) {
    const e = m.effects;
    if (e.aeroStationBonus) aeroBonus += e.aeroStationBonus;
    if (e.aeroStaminaExtra) aeroStaminaExtra += e.aeroStaminaExtra;
    if (e.cncCostMult) cncCostMult *= e.cncCostMult;
    if (e.sponsorGainMult) sponsorGainMult *= e.sponsorGainMult;
    if (e.docsExtraCost) docsExtraCost += e.docsExtraCost;
    if (e.trackComplianceExtra) trackComplianceExtra += e.trackComplianceExtra;
    if (e.aeroWeightTrimOffset) aeroWeightTrimOffset += e.aeroWeightTrimOffset;
    if (e.docsGainMult) docsGainMult *= e.docsGainMult;
    if (e.reactionOffset) reactionOffset += e.reactionOffset;
    if (e.trackAeroExtra) trackAeroExtra += e.trackAeroExtra;
    if (e.trackExtraCost) trackExtraCost += e.trackExtraCost;
    if (e.wheelCoatingPartCostMult) {
      wheelCoatingPartCostMult *= e.wheelCoatingPartCostMult;
    }
    if (e.allActionCostMult) allActionCostMult *= e.allActionCostMult;
    if (e.t3ReqExtra) t3ReqExtra += e.t3ReqExtra;
    if (e.restStaminaExtra) restStaminaExtra += e.restStaminaExtra;
    if (e.restPresExtra) restPresExtra += e.restPresExtra;
    if (e.lowStaminaGainMult) lowStaminaGainMult *= e.lowStaminaGainMult;
    if (e.lowStaminaCompPenalty) lowStaminaCompPenalty += e.lowStaminaCompPenalty;
  }

  return {
    aeroBonus,
    aeroStaminaExtra,
    cncCostMult,
    sponsorGainMult,
    docsExtraCost,
    trackComplianceExtra,
    aeroWeightTrimOffset,
    docsGainMult,
    reactionOffset,
    trackAeroExtra,
    trackExtraCost,
    wheelCoatingPartCostMult,
    allActionCostMult,
    t3ReqExtra,
    restStaminaExtra,
    restPresExtra,
    lowStaminaGainMult,
    lowStaminaCompPenalty,
  };
}

export function getPartCost(state: GameState, part: CarPart): number {
  const modeMult = state.challenges.zeroBudget ? 1.2 : 1.0;
  const crewMods = getCrewModifiers(state.crew);
  const slotMult =
    part.slot === 'wheels' || part.slot === 'coating'
      ? crewMods.wheelCoatingPartCostMult
      : 1.0;
  return Math.round(part.cost * modeMult * slotMult);
}

export function canUnlockPart(
  state: GameState,
  part: CarPart
): { ok: boolean; reason?: string; cost: number } {
  if (state.unlockedPartIds.includes(part.id)) {
    return { ok: true, cost: 0 };
  }
  const cost = getPartCost(state, part);
  const crewMods = getCrewModifiers(state.crew);
  if (part.reqStat) {
    const reqMin =
      part.tier === 3
        ? part.reqStat.min + crewMods.t3ReqExtra
        : part.reqStat.min;
    const cur = state.stats[part.reqStat.key];
    if (cur < reqMin) {
      return {
        ok: false,
        cost,
        reason: `需 ${STAT_LABELS[part.reqStat.key]} >= ${reqMin}`,
      };
    }
  }
  if (state.budget < cost) {
    return {
      ok: false,
      cost,
      reason: `經費不足 HK$${cost}`,
    };
  }
  return { ok: true, cost };
}

export function unlockAndEquipPart(
  state: GameState,
  partId: string
): GameState {
  const nextPart = getPartById(partId);
  if (!nextPart) return state;

  const alreadyUnlocked = state.unlockedPartIds.includes(partId);
  const check = canUnlockPart(state, nextPart);
  if (!alreadyUnlocked && !check.ok) return state;

  const prevPartId = state.equippedParts[nextPart.slot];
  if (prevPartId === partId) return state;
  const prevPart = getPartById(prevPartId);
  const weightShift = nextPart.weightDelta - (prevPart?.weightDelta ?? 0);

  const nextEquipped: EquippedParts = {
    ...state.equippedParts,
    [nextPart.slot]: nextPart.id,
  };
  const nextVersion = computeCarVersion(nextEquipped);
  const nextWeight = round1(Math.max(46.0, state.carWeight + weightShift));
  const nextBudget = alreadyUnlocked ? state.budget : state.budget - check.cost;
  const nextUnlocked = alreadyUnlocked
    ? state.unlockedPartIds
    : [...state.unlockedPartIds, nextPart.id];

  return {
    ...state,
    budget: nextBudget,
    carWeight: nextWeight,
    equippedParts: nextEquipped,
    unlockedPartIds: nextUnlocked,
    carVersion: nextVersion,
    log: [
      {
        week: state.week,
        tag: 'GARAGE',
        text: alreadyUnlocked
          ? `切換裝配 ${nextPart.name}（車型 ${nextVersion}）`
          : `研發裝配 ${nextPart.name}（-HK$${check.cost}，車型升級 ${nextVersion}）`,
      },
      ...state.log,
    ],
  };
}

export function createInitialState(
  teamName: string,
  selectedTalents: Talent[],
  allocatedPoints: Stats,
  extraBudgetUnits = 0,
  difficulty: DifficultyLevel = 'normal',
  challenges: ChallengeFlags = { zeroBudget: false, sub1s: false },
  crew: CrewMember[] = CREW_CANDIDATES.slice(0, 6)
): GameState {
  const cleanName = teamName.trim() || 'Team Infinity #11';
  const stats: Stats = {
    aero: 20 + (allocatedPoints.aero || 0),
    mfg: 20 + (allocatedPoints.mfg || 0),
    compliance: 20 + (allocatedPoints.compliance || 0),
    portfolio: 20 + (allocatedPoints.portfolio || 0),
    presentation: 20 + (allocatedPoints.presentation || 0),
  };

  let budget =
    (challenges.zeroBudget
      ? 800
      : difficulty === 'easy'
        ? 5000
        : 4000) +
    extraBudgetUnits * 350;
  let stamina = 85;
  let carWeight = challenges.sub1s ? 54.0 : 55.5;

  if (challenges.sub1s) {
    stats.aero = clamp(stats.aero + 8, 5, 100);
    stats.mfg = clamp(stats.mfg + 8, 5, 100);
  }

  for (const member of crew) {
    const ef = member.effects;
    if (ef.stats) {
      for (const k of Object.keys(ef.stats) as StatKey[]) {
        stats[k] = clamp(stats[k] + (ef.stats[k] ?? 0), 5, 100);
      }
    }
    if (ef.budget) budget += ef.budget;
    if (ef.stamina) stamina = clamp(stamina + ef.stamina, 20, 100);
  }

  for (const talent of selectedTalents) {
    const ef = talent.effects;
    if (ef.stats) {
      for (const k of Object.keys(ef.stats) as StatKey[]) {
        stats[k] = clamp(stats[k] + (ef.stats[k] ?? 0), 5, 100);
      }
    }
    if (ef.budget) budget += ef.budget;
    if (ef.stamina) stamina = clamp(stamina + ef.stamina, 20, 100);
    if (ef.carWeight) carWeight = round1(Math.max(46.0, carWeight + ef.carWeight));
  }

  const mode: ChallengeMode = challenges.zeroBudget
    ? 'zero_budget'
    : challenges.sub1s
      ? 'sub_1s'
      : 'standard';

  const diffLabel =
    difficulty === 'easy'
      ? '簡單模式'
      : difficulty === 'hard'
        ? '困難模式'
        : '標準模式';
  const extraTag = [
    challenges.zeroBudget ? '零預算' : '',
    challenges.sub1s ? '極速破秒' : '',
  ]
    .filter(Boolean)
    .join('+');

  return {
    teamName: cleanName,
    mode,
    difficulty,
    challenges,
    crew,
    weeklyStationedCrew: rollWeeklyStationedCrew(crew),
    week: 1,
    maxWeek: 16,
    phase: 'weekly',
    stats,
    budget,
    stamina,
    carWeight,
    equippedParts: { ...DEFAULT_EQUIPPED_PARTS },
    unlockedPartIds: Object.values(DEFAULT_EQUIPPED_PARTS),
    carVersion: 'V.1',
    midSeasonDone: false,
    midSeasonWon: false,
    selectedTalents,
    apRemaining: 2,
    selectedActions: [],
    seenEventIds: [],
    resolvedMilestones: [],
    milestoneChoices: {},
    activeMilestone: null,
    activeEvent: null,
    pendingOutcome: null,
    flags: [],
    log: [
      {
        week: 1,
        tag: 'SEASON INIT',
        text: `${cleanName}（${diffLabel}${extraTag ? `·${extraTag}` : ''}）集結 ${crew.length} 人團隊立項！帶著 HK$${budget.toLocaleString()} 踏入備戰期。`,
      },
    ],
    regionalResult: null,
    worldResult: null,
  };
}

function getTalentModifiers(talents: Talent[]) {
  let aeroMult = 1;
  let mfgMult = 1;
  let docsMult = 1;
  let sponsorMult = 1;
  let cncCostMult = 1;
  let reactionOffset = 0;
  let scrutineeringBonus = 0;
  let ignoreBurnout = false;
  let staminaCostDelta = 0;

  for (const t of talents) {
    const e = t.effects;
    if (e.aeroGainMult) aeroMult *= e.aeroGainMult;
    if (e.mfgGainMult) mfgMult *= e.mfgGainMult;
    if (e.docsGainMult) docsMult *= e.docsGainMult;
    if (e.sponsorGainMult) sponsorMult *= e.sponsorGainMult;
    if (e.cncCostMult) cncCostMult *= e.cncCostMult;
    if (e.reactionOffset) reactionOffset += e.reactionOffset;
    if (e.scrutineeringBonus) scrutineeringBonus += e.scrutineeringBonus;
    if (e.ignoreBurnout) ignoreBurnout = true;
    if (e.staminaCostDelta) staminaCostDelta += e.staminaCostDelta;
  }

  return {
    aeroMult,
    mfgMult,
    docsMult,
    sponsorMult,
    cncCostMult,
    reactionOffset,
    scrutineeringBonus,
    ignoreBurnout,
    staminaCostDelta,
  };
}

export function getActionCost(state: GameState, actionId: WeeklyActionId): number {
  const def = WEEKLY_ACTIONS.find((a) => a.id === actionId);
  if (!def) return 0;
  if (def.budgetCost === 0) return 0;

  const mods = getTalentModifiers(state.selectedTalents);
  const crewMods = getCrewModifiers(state.crew);
  const modeMult =
    state.challenges.zeroBudget && actionId === 'cnc_mfg' ? 1.2 : 1.0;

  let cost = def.budgetCost * crewMods.allActionCostMult;
  if (actionId === 'cnc_mfg') {
    cost = cost * mods.cncCostMult * crewMods.cncCostMult * modeMult;
  } else if (actionId === 'docs_pit') {
    cost += crewMods.docsExtraCost;
  } else if (actionId === 'track_test') {
    cost += crewMods.trackExtraCost;
  }
  return Math.max(0, Math.round(cost));
}

export function applyEffectDelta(state: GameState, delta: EffectDelta): {
  next: GameState;
  deltaSummary: string;
} {
  const nextStats: Stats = { ...state.stats };
  const parts: string[] = [];

  if (delta.stats) {
    for (const k of Object.keys(delta.stats) as StatKey[]) {
      const d = delta.stats[k] ?? 0;
      if (d !== 0) {
        nextStats[k] = clamp(nextStats[k] + d, 0, 100);
        parts.push(`${STAT_LABELS[k]} ${d > 0 ? `+${d}` : d}`);
      }
    }
  }

  let budget = state.budget;
  if (delta.budget) {
    budget += delta.budget;
    parts.push(
      `經費 ${delta.budget > 0 ? `+HK$${delta.budget}` : `-HK$${Math.abs(delta.budget)}`}`
    );
  }

  let stamina = state.stamina;
  if (delta.stamina) {
    stamina = clamp(stamina + delta.stamina, 0, 100);
    parts.push(`體力 ${delta.stamina > 0 ? `+${delta.stamina}` : delta.stamina}`);
  }

  let carWeight = state.carWeight;
  if (delta.carWeight) {
    carWeight = round1(Math.max(46.0, carWeight + delta.carWeight));
    parts.push(`車重 ${delta.carWeight > 0 ? `+${delta.carWeight.toFixed(1)}g` : `${delta.carWeight.toFixed(1)}g`}`);
  }

  const flags = [...state.flags];
  if (delta.setFlags) {
    for (const f of delta.setFlags) {
      if (!flags.includes(f)) flags.push(f);
    }
  }

  return {
    next: {
      ...state,
      stats: nextStats,
      budget,
      stamina,
      carWeight,
      flags,
    },
    deltaSummary: parts.join(' / ') || '無數值變動',
  };
}

const CREW_ACTIVITY_META: Record<
  WeeklyActionId,
  { crewRole: string; activityText: string }
> = {
  aero_rd: {
    crewRole: '氣動組 (Aero Team)',
    activityText: '在 Fusion 調整 G2/G3 曲面並執行 Ansys CFD 速度場收斂分析',
  },
  cnc_mfg: {
    crewRole: '製造組 (Mfg Team)',
    activityText: '操控 Denford CNC 精銑車身塊、打印 SLA 輪轂並水砂拋光',
  },
  track_test: {
    crewRole: '測試組 (Track Team)',
    activityText: '裝填 CO2 氣瓶於 20m 跑道實射測速並複核電子秤配重',
  },
  docs_pit: {
    crewRole: '企業檔案組 (D&E / Pit)',
    activityText: '編排 D&E Portfolio、補全工程圖並校對展位視覺',
  },
  sponsor: {
    crewRole: '商務公關組 (Enterprise)',
    activityText: '寄出贊助合作提案、對接企業夥伴並推進社群曝光',
  },
  rest: {
    crewRole: '全體隊員 (All Crew)',
    activityText: '暫停熬夜趕工、補眠清功課以恢復團隊狀態',
  },
};

export function executeWeeklyActionsDetailed(
  state: GameState,
  actions: WeeklyActionId[]
): WeeklyExecutionReport {
  const mods = getTalentModifiers(state.selectedTalents);
  const crewMods = getCrewModifiers(state.crew);
  let current = { ...state, stats: { ...state.stats }, log: [...state.log] };
  const weekNotes: string[] = [];
  const steps: WeeklyExecutionStep[] = [];

  actions.forEach((actionId, idx) => {
    const burnedOut = current.stamina < 20 && !mods.ignoreBurnout;
    const burnoutMult = burnedOut ? 0.5 : 1.0;
    const lowStaminaBuff =
      current.stamina < 35 ? crewMods.lowStaminaGainMult : 1.0;
    const stationInfo = getStationBonusInfo(current, actionId);

    const gain = (base: number, mult = 1, useStation = true) =>
      Math.max(
        1,
        Math.round(
          base *
            mult *
            burnoutMult *
            lowStaminaBuff *
            (useStation ? stationInfo.mult : 1.0)
        )
      );

    const staminaDrain = (baseCost: number) =>
      Math.max(4, baseCost + mods.staminaCostDelta);

    const deltas: ActionDeltaChip[] = [];
    const actionDef = WEEKLY_ACTIONS.find((a) => a.id === actionId);
    const meta = CREW_ACTIVITY_META[actionId];

    // Pick assigned crew IDs for execution visual
    let assignedMembers = stationInfo.stationedMembers;
    if (assignedMembers.length === 0) {
      const specialist = current.crew.find((c) => c.favAction === actionId);
      assignedMembers = specialist
        ? [specialist]
        : current.crew.slice(idx % current.crew.length, (idx % current.crew.length) + 1);
    }
    const leadMember = assignedMembers[0];
    const assignedCrewIds = assignedMembers.map((m) => m.id);
    const crewQuote = leadMember
      ? getCrewBubbleText(current, leadMember)
      : meta.activityText;

    if (stationInfo.badgeLabel) {
      deltas.push({ label: stationInfo.badgeLabel, tone: 'neutral' });
    }

    if (actionId === 'aero_rd') {
      const cost = getActionCost(current, 'aero_rd');
      const drained = staminaDrain(14 + crewMods.aeroStaminaExtra);
      current.budget -= cost;
      current.stamina = clamp(current.stamina - drained, 0, 100);
      const aeroGain = gain(7, mods.aeroMult * crewMods.aeroBonus);
      current.stats.aero = clamp(current.stats.aero + aeroGain, 0, 100);
      const prevW = current.carWeight;
      const trimAmt = Math.max(0.3, 0.6 - crewMods.aeroWeightTrimOffset);
      current.carWeight = round1(Math.max(46.5, current.carWeight - trimAmt));
      const wDiff = round1(current.carWeight - prevW);
      deltas.push({ label: `氣動 +${aeroGain}`, tone: 'up' });
      if (wDiff !== 0) deltas.push({ label: `車重 ${wDiff.toFixed(1)}g`, tone: 'neutral' });
      deltas.push({ label: `經費 -HK$${cost}`, tone: 'down' });
      deltas.push({ label: `體力 -${drained}`, tone: 'down' });
      weekNotes.push(`氣動研發(氣動+${aeroGain}, 車重${wDiff.toFixed(1)}g)`);
    } else if (actionId === 'cnc_mfg') {
      const cost = getActionCost(current, 'cnc_mfg');
      const drained = staminaDrain(16);
      current.budget -= cost;
      current.stamina = clamp(current.stamina - drained, 0, 100);
      const mfgGain = gain(7, mods.mfgMult);
      const compGain = gain(3, 1, false);
      current.stats.mfg = clamp(current.stats.mfg + mfgGain, 0, 100);
      current.stats.compliance = clamp(current.stats.compliance + compGain, 0, 100);
      deltas.push({ label: `製造 +${mfgGain}`, tone: 'up' });
      deltas.push({ label: `合規 +${compGain}`, tone: 'up' });
      deltas.push({ label: `經費 -HK$${cost}`, tone: 'down' });
      deltas.push({ label: `體力 -${drained}`, tone: 'down' });
      weekNotes.push(`CNC/打印(製造+${mfgGain}, 合規+${compGain})`);
    } else if (actionId === 'track_test') {
      const cost = getActionCost(current, 'track_test');
      const drained = staminaDrain(12);
      current.budget -= cost;
      current.stamina = clamp(current.stamina - drained, 0, 100);
      const mfgGain = gain(3, mods.mfgMult, false);
      const compGain = gain(6, 1) + crewMods.trackComplianceExtra;
      const aeroGain = gain(2, mods.aeroMult, false) + crewMods.trackAeroExtra;
      current.stats.mfg = clamp(current.stats.mfg + mfgGain, 0, 100);
      current.stats.compliance = clamp(current.stats.compliance + compGain, 0, 100);
      current.stats.aero = clamp(current.stats.aero + aeroGain, 0, 100);
      deltas.push({ label: `合規 +${compGain}`, tone: 'up' });
      deltas.push({ label: `製造 +${mfgGain}`, tone: 'up' });
      deltas.push({ label: `氣動 +${aeroGain}`, tone: 'up' });
      if (current.carWeight < 50.2) {
        current.carWeight = 50.5;
        deltas.push({ label: '補配重至 50.5g', tone: 'up' });
        weekNotes.push(`跑道實測(合規+${compGain}, 補配重至50.5g)`);
      } else if (current.carWeight > 52.5) {
        current.carWeight = round1(current.carWeight - 0.5);
        deltas.push({ label: `減重至 ${current.carWeight.toFixed(1)}g`, tone: 'neutral' });
        weekNotes.push(`跑道實測(合規+${compGain}, 減重至${current.carWeight}g)`);
      } else {
        weekNotes.push(`跑道實測(合規+${compGain}, 製造+${mfgGain})`);
      }
      deltas.push({ label: `經費 -HK$${cost}`, tone: 'down' });
      deltas.push({ label: `體力 -${drained}`, tone: 'down' });
    } else if (actionId === 'docs_pit') {
      const cost = getActionCost(current, 'docs_pit');
      const drained = staminaDrain(14);
      current.budget -= cost;
      current.stamina = clamp(current.stamina - drained, 0, 100);
      const portGain = gain(7, mods.docsMult * crewMods.docsGainMult);
      const presGain = gain(6, mods.docsMult * crewMods.docsGainMult);
      current.stats.portfolio = clamp(current.stats.portfolio + portGain, 0, 100);
      current.stats.presentation = clamp(
        current.stats.presentation + presGain,
        0,
        100
      );
      deltas.push({ label: `檔案 +${portGain}`, tone: 'up' });
      deltas.push({ label: `簡報 +${presGain}`, tone: 'up' });
      deltas.push({ label: `經費 -HK$${cost}`, tone: 'down' });
      deltas.push({ label: `體力 -${drained}`, tone: 'down' });
      weekNotes.push(`檔案展位(檔案+${portGain}, 簡報+${presGain})`);
    } else if (actionId === 'sponsor') {
      const drained = staminaDrain(12);
      current.stamina = clamp(current.stamina - drained, 0, 100);
      const avgComm = (current.stats.portfolio + current.stats.presentation) / 2;
      const baseCash = 850 + Math.round(avgComm * 7.5);
      const cash = Math.round(
        baseCash *
          mods.sponsorMult *
          crewMods.sponsorGainMult *
          burnoutMult *
          stationInfo.mult
      );
      current.budget += cash;
      const presGain = gain(2, 1, false);
      current.stats.presentation = clamp(
        current.stats.presentation + presGain,
        0,
        100
      );
      deltas.push({ label: `經費 +HK$${cash}`, tone: 'up' });
      deltas.push({ label: `簡報 +${presGain}`, tone: 'up' });
      deltas.push({ label: `體力 -${drained}`, tone: 'down' });
      weekNotes.push(`拉贊助(+HK$${cash})`);
    } else if (actionId === 'rest') {
      const heal = 28 + crewMods.restStaminaExtra;
      current.stamina = clamp(current.stamina + heal, 0, 100);
      current.stats.compliance = clamp(current.stats.compliance + 1, 0, 100);
      deltas.push({ label: `體力 +${heal}`, tone: 'up' });
      deltas.push({ label: '合規 +1', tone: 'up' });
      if (crewMods.restPresExtra > 0) {
        current.stats.presentation = clamp(
          current.stats.presentation + crewMods.restPresExtra,
          0,
          100
        );
        deltas.push({ label: `簡報 +${crewMods.restPresExtra}`, tone: 'up' });
      }
      weekNotes.push(`團隊休整(體力+${heal})`);
    }

    if (burnedOut && actionId !== 'rest') {
      deltas.push({ label: '低體力收益減半', tone: 'down' });
    }
    if (
      current.stamina < 25 &&
      crewMods.lowStaminaCompPenalty > 0 &&
      actionId !== 'rest'
    ) {
      current.stats.compliance = clamp(
        current.stats.compliance - crewMods.lowStaminaCompPenalty,
        0,
        100
      );
      deltas.push({
        label: `熬夜漏標 合規 -${crewMods.lowStaminaCompPenalty}`,
        tone: 'down',
      });
    }

    steps.push({
      slot: (idx + 1) as 1 | 2,
      actionId,
      actionName: actionDef?.name ?? actionId,
      crewRole: leadMember
        ? `${leadMember.name} · ${leadMember.roleTitle}`
        : meta.crewRole,
      activityText: meta.activityText,
      assignedCrewIds,
      crewQuote,
      deltas,
      burnedOut: burnedOut && actionId !== 'rest',
      intermediateState: {
        stats: { ...current.stats },
        budget: current.budget,
        stamina: current.stamina,
        carWeight: current.carWeight,
      },
    });
  });

  current.log.unshift({
    week: current.week,
    tag: 'ACTION',
    text: weekNotes.join(' ＋ '),
  });

  let nextState: GameState;
  const milestone = findMilestoneForWeek(current);
  if (milestone) {
    nextState = {
      ...current,
      phase: 'milestone',
      activeMilestone: milestone,
      pendingOutcome: null,
      selectedActions: [],
    };
  } else {
    const event = pickWeeklyEvent(current);
    if (event) {
      nextState = {
        ...current,
        phase: 'event',
        activeEvent: event,
        seenEventIds: [...current.seenEventIds, event.id],
        pendingOutcome: null,
        selectedActions: [],
      };
    } else {
      nextState = advanceWeekAfterEvents(current);
    }
  }

  let nextLabel = `進入第 ${nextState.week} 週排程`;
  if (nextState.phase === 'milestone') {
    nextLabel = '進入關鍵里程碑抉擇';
  } else if (nextState.phase === 'event') {
    nextLabel = '觸發本週突發事件';
  } else if (nextState.phase === 'raceday') {
    nextLabel = `進入第 ${nextState.week} 週比賽日`;
  }

  return {
    week: state.week,
    steps,
    nextState,
    nextLabel,
  };
}

export function executeWeeklyActions(
  state: GameState,
  actions: WeeklyActionId[]
): GameState {
  return executeWeeklyActionsDetailed(state, actions).nextState;
}

export function findMilestoneForWeek(state: GameState): Milestone | null {
  if (state.resolvedMilestones.includes(state.week)) return null;
  const isWorld = state.week > 16;
  const found = MILESTONES.find(
    (m) => m.week === state.week && (!m.worldOnly || isWorld)
  );
  return found ?? null;
}

export function pickWeeklyEvent(state: GameState): GameEvent | null {
  const isWorld = state.week > 16;
  const candidates = GAME_EVENTS.filter((ev) => {
    if (state.seenEventIds.includes(ev.id)) return false;
    if (ev.worldOnly && !isWorld) return false;
    if (ev.requireFlags && !ev.requireFlags.every((f) => state.flags.includes(f))) {
      return false;
    }
    if (ev.excludeFlags && ev.excludeFlags.some((f) => state.flags.includes(f))) {
      return false;
    }
    return state.week >= ev.minWeek && state.week <= ev.maxWeek;
  });

  if (candidates.length === 0) return null;
  // Prioritize story chain continuations slightly for satisfying narrative flow
  const chainCandidates = candidates.filter((c) => Boolean(c.requireFlags?.length));
  if (chainCandidates.length > 0 && Math.random() < 0.65) {
    const idx = Math.floor(Math.random() * chainCandidates.length);
    return chainCandidates[idx];
  }
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

export function checkChoiceRequirement(
  state: GameState,
  req?: ChoiceRequirement
): { met: boolean; reason: string } {
  if (!req) return { met: true, reason: '' };
  if (req.stat) {
    if (state.stats[req.stat.key] < req.stat.min) {
      return { met: false, reason: req.label };
    }
  }
  if (req.talentId) {
    if (!state.selectedTalents.some((t) => t.id === req.talentId)) {
      return { met: false, reason: req.label };
    }
  }
  if (req.partTierMin) {
    const equipped = getPartById(state.equippedParts[req.partTierMin.slot]);
    if (!equipped || equipped.tier < req.partTierMin.tier) {
      return { met: false, reason: req.label };
    }
  }
  if (req.flag && !state.flags.includes(req.flag)) {
    return { met: false, reason: req.label };
  }
  return { met: true, reason: req.label };
}

export function computeRiskChance(state: GameState, risk: RiskCheck): number {
  const val = state.stats[risk.stat];
  return clamp(Math.round(risk.baseChance + val * risk.scale), 15, 92);
}

export function resolveDecisionChoice(
  state: GameState,
  source: 'milestone' | 'event',
  choice: DecisionChoice,
  forcedRollSuccess?: boolean
): GameState {
  let effectiveDelta = choice.delta;
  let effectiveOutcome = choice.outcome;
  let riskStatus: 'success' | 'fail' | undefined;

  if (choice.riskCheck) {
    const chance = computeRiskChance(state, choice.riskCheck);
    const passed =
      typeof forcedRollSuccess === 'boolean'
        ? forcedRollSuccess
        : Math.random() * 100 < chance;
    riskStatus = passed ? 'success' : 'fail';
    effectiveDelta = passed
      ? choice.riskCheck.successDelta
      : choice.riskCheck.failDelta;
    effectiveOutcome = passed
      ? choice.riskCheck.successOutcome
      : choice.riskCheck.failOutcome;
  }

  const { next, deltaSummary } = applyEffectDelta(state, effectiveDelta);
  const title =
    source === 'milestone'
      ? state.activeMilestone?.title ?? '關鍵里程碑'
      : state.activeEvent?.title ?? '每週突發事件';

  const resolvedMilestones =
    source === 'milestone' && state.activeMilestone
      ? [...next.resolvedMilestones, state.activeMilestone.week]
      : next.resolvedMilestones;

  const milestoneChoices =
    source === 'milestone' && state.activeMilestone
      ? { ...next.milestoneChoices, [state.activeMilestone.week]: choice.label }
      : next.milestoneChoices;

  return {
    ...next,
    resolvedMilestones,
    milestoneChoices,
    pendingOutcome: {
      source,
      title,
      chosenLabel: choice.label,
      outcomeText: effectiveOutcome,
      appliedDeltaText: deltaSummary,
      riskStatus,
    },
    log: [
      {
        week: state.week,
        tag: source === 'milestone' ? 'MILESTONE' : 'EVENT',
        text: `${title} → ${choice.label}${riskStatus === 'success' ? ' [大成功]' : riskStatus === 'fail' ? ' [翻車]' : ''}（${deltaSummary}）`,
      },
      ...next.log,
    ],
  };
}

export function continueAfterOutcome(state: GameState): GameState {
  if (state.phase === 'milestone') {
    const cleaned: GameState = {
      ...state,
      activeMilestone: null,
      pendingOutcome: null,
    };
    const event = pickWeeklyEvent(cleaned);
    if (event) {
      return {
        ...cleaned,
        phase: 'event',
        activeEvent: event,
        seenEventIds: [...cleaned.seenEventIds, event.id],
      };
    }
    return advanceWeekAfterEvents(cleaned);
  }

  return advanceWeekAfterEvents({
    ...state,
    activeEvent: null,
    pendingOutcome: null,
  });
}

export function advanceWeekAfterEvents(state: GameState): GameState {
  const nextWeek = state.week + 1;
  // Week 8 Mid-Season Simulation Track Day
  if (nextWeek === 8 && !state.midSeasonDone) {
    return {
      ...state,
      week: 8,
      phase: 'midseason',
      apRemaining: 0,
      selectedActions: [],
      log: [
        {
          week: 8,
          tag: 'MIDSEASON',
          text: '第 8 週：校際模擬測速賽登場！預檢體檢與 20m 測試對決。',
        },
        ...state.log,
      ],
    };
  }

  // Week 16 is HK & Macau Regional Finals, Week 24 is World Finals
  if (nextWeek === 16 || nextWeek === 24) {
    return {
      ...state,
      week: nextWeek,
      phase: 'raceday',
      apRemaining: 0,
      selectedActions: [],
      log: [
        {
          week: nextWeek,
          tag: 'RACE DAY',
          text:
            nextWeek === 16
              ? '第 16 週：港澳區賽正式開賽！進入檢錄與 20m 賽道決勝。'
              : '第 24 週：世界總決賽拉開帷幕！與全球頂尖強隊正面交鋒。',
        },
        ...state.log,
      ],
    };
  }

  return {
    ...state,
    week: nextWeek,
    phase: 'weekly',
    apRemaining: 2,
    selectedActions: [],
    weeklyStationedCrew: rollWeeklyStationedCrew(state.crew),
  };
}

export function finishMidSeasonRace(
  state: GameState,
  won: boolean,
  time: number
): GameState {
  const cashBonus = won ? 1200 : 450;
  const staminaGain = won ? 15 : 8;
  return {
    ...state,
    phase: 'weekly',
    apRemaining: 2,
    selectedActions: [],
    weeklyStationedCrew: rollWeeklyStationedCrew(state.crew),
    midSeasonDone: true,
    midSeasonWon: won,
    budget: state.budget + cashBonus,
    stamina: clamp(state.stamina + staminaGain, 0, 100),
    stats: {
      ...state.stats,
      aero: clamp(state.stats.aero + (won ? 3 : 2), 0, 100),
      compliance: clamp(state.stats.compliance + 3, 0, 100),
    },
    log: [
      {
        week: 8,
        tag: 'MIDSEASON',
        text: won
          ? `校際模擬測速賽勝出 (${time.toFixed(3)}s)！奪得 +HK$1,200 獎金與士氣回血！`
          : `完成校際模擬測速賽 (${time.toFixed(3)}s)，領取 +HK$450 測試補助與診斷回饋。`,
      },
      ...state.log,
    ],
  };
}

export function evaluateScrutineering(state: GameState): ScrutineeringCheck[] {
  const mods = getTalentModifiers(state.selectedTalents);
  const partBonus = getPartStatsSummary(state.equippedParts);
  const effectiveCompliance =
    state.stats.compliance +
    mods.scrutineeringBonus * 8 +
    partBonus.complianceBonus;
  const checks: ScrutineeringCheck[] = [];

  // 1. Minimum weight >= 50.0g
  if (state.carWeight >= 50.0 && state.carWeight <= 60.0) {
    checks.push({
      id: 'weight',
      label: '賽車最低總重 (Min 50.0g)',
      spec: `${state.carWeight.toFixed(1)} g`,
      status: 'PASS',
      penalty: 0,
      detail: '電子秤示數高於 50.0g 法定下限，配重安全合規。',
    });
  } else if (state.carWeight >= 49.5) {
    checks.push({
      id: 'weight',
      label: '賽車最低總重 (Min 50.0g)',
      spec: `${state.carWeight.toFixed(1)} g`,
      status: 'WARN',
      penalty: 15,
      detail: '低於 50.0g 下限！現場緊急補貼配重片並記輕微罰分 (-15)。',
    });
  } else {
    checks.push({
      id: 'weight',
      label: '賽車最低總重 (Min 50.0g)',
      spec: `${state.carWeight.toFixed(1)} g`,
      status: 'FAIL',
      penalty: 35,
      detail: '嚴重超輕！未達法定安全重量，遭重罰 (-35)。',
    });
  }

  // 2. Exclusion zones & wheelbase
  const hasExtremeFlag = state.flags.includes('aero_extreme_thin');
  const zoneThreshold = hasExtremeFlag ? 54 : 42;
  if (effectiveCompliance >= zoneThreshold) {
    checks.push({
      id: 'exclusion',
      label: '虛擬駕駛員、鼻錐與禁區公差',
      spec: 'Pass +/-0.2mm',
      status: 'PASS',
      penalty: 0,
      detail: '全車邊界通過標準測規方塊檢驗，零干涉。',
    });
  } else if (effectiveCompliance >= zoneThreshold - 15) {
    checks.push({
      id: 'exclusion',
      label: '虛擬駕駛員、鼻錐與禁區公差',
      spec: 'Margin Tight',
      status: 'WARN',
      penalty: 10,
      detail: '鼻錐或側箱邊緣擦過測規邊界，遭扣合規分 (-10)。',
    });
  } else {
    checks.push({
      id: 'exclusion',
      label: '虛擬駕駛員、鼻錐與禁區公差',
      spec: 'Zone Breach',
      status: 'FAIL',
      penalty: 25,
      detail: '侵入禁止空間！需現場磨改車體且扣重分 (-25)。',
    });
  }

  // 3. CO2 chamber & tether guide
  const chamberScore = (effectiveCompliance + state.stats.mfg) / 2;
  if (chamberScore >= 40) {
    checks.push({
      id: 'chamber',
      label: 'CO2 氣瓶室壁厚與導線環 clearance',
      spec: 'Wall >= 3.0mm',
      status: 'PASS',
      penalty: 0,
      detail: '氣瓶室深度與雙導線環軸線齊平，發射安全無虞。',
    });
  } else {
    checks.push({
      id: 'chamber',
      label: 'CO2 氣瓶室壁厚與導線環 clearance',
      spec: 'Thin Wall Risk',
      status: 'WARN',
      penalty: 10,
      detail: '氣瓶室局部偏薄／導線環偏緊，需現場補強並扣分 (-10)。',
    });
  }

  // 4. Wheel & engineering drawing alignment
  const docCompliance = (effectiveCompliance + state.stats.portfolio) / 2;
  if (docCompliance >= 38) {
    checks.push({
      id: 'wheels_drawings',
      label: '車輪滾動尺寸與 P-prefix 工程圖一致度',
      spec: 'C2.9.2 OK',
      status: 'PASS',
      penalty: 0,
      detail: '四輪同軸與 20 頁工程圖三視圖尺寸吻合，檢錄官蓋章通過。',
    });
  } else {
    checks.push({
      id: 'wheels_drawings',
      label: '車輪滾動尺寸與 P-prefix 工程圖一致度',
      spec: 'Spec Mismatch',
      status: 'WARN',
      penalty: 10,
      detail: '工程圖標註與實車軸距存在輕微偏差 (-10)。',
    });
  }

  return checks;
}

export function pickJudgeQuestions(count = 2): JudgeQuestion[] {
  return shuffle(JUDGE_QUESTIONS).slice(0, count);
}

export function calculateTrackTime(
  state: GameState,
  reactionTime: number,
  jumpStart: boolean
): { trackTime: number; combinedTime: number; effectiveReaction: number } {
  const mods = getTalentModifiers(state.selectedTalents);
  const crewMods = getCrewModifiers(state.crew);
  const partBonus = getPartStatsSummary(state.equippedParts);
  const effectiveReaction = round3(
    Math.max(0.095, reactionTime + mods.reactionOffset + crewMods.reactionOffset)
  );

  const effectiveAero = clamp(state.stats.aero + partBonus.aeroBonus, 0, 130);
  const effectiveMfg = clamp(state.stats.mfg + partBonus.mfgBonus, 0, 130);
  const aeroFactor = effectiveAero / 100;
  const mfgFactor = effectiveMfg / 100;
  const perf = aeroFactor * 0.62 + mfgFactor * 0.38;

  // Weight penalty: ideal is 50.0 - 51.5g; heavier adds mass inertia, underweight hurts stability
  const weightPenalty =
    state.carWeight >= 50.0
      ? Math.max(0, state.carWeight - 50.5) * 0.011
      : (50.0 - state.carWeight) * 0.02 + 0.025;

  const baseCarTime = 1.24 - perf * 0.31 + weightPenalty;
  const trackTime = round3(clamp(baseCarTime, 0.815, 1.48));
  const jumpPenalty = jumpStart ? 0.25 : 0;
  const combinedTime = round3(trackTime + effectiveReaction + jumpPenalty);

  return { trackTime, combinedTime, effectiveReaction };
}

export function estimateTrackTime(state: GameState): number {
  return calculateTrackTime(state, 0.175, false).combinedTime;
}

const REGIONAL_RIVALS = [
  'Apex Dynamics HK',
  'Bauhinia Velocity',
  'Macau Turbo Works',
  'Kowloon Aero Lab',
  'Harbour Slipstream',
  'Lion Rock GP',
  'Victoria Peak Racing',
];

const WORLD_RIVALS = [
  'Bavaria Hyperion (GER)',
  'Southern Cross Aero (AUS)',
  'Silverstone Apex (GBR)',
  'Marina Bay Mach (SGP)',
  'Osaka Windtunnel (JPN)',
  'Velocity Nord (SWE)',
  'Lone Star Thrust (USA)',
];

export function calculateCompetitionScores(
  state: GameState,
  scrutineering: ScrutineeringCheck[],
  reactionTime: number,
  jumpStart: boolean,
  qaScore: number,
  isWorldFinals: boolean,
  knockoutWins = 0,
  knockoutRounds: KnockoutRoundResult[] = []
): RaceResult {
  const { trackTime, combinedTime, effectiveReaction } = calculateTrackTime(
    state,
    reactionTime,
    jumpStart
  );

  const scrutineeringPenalty = scrutineering.reduce((s, c) => s + c.penalty, 0);
  const debtPenalty = state.budget < 0 ? 40 : 0;
  const totalPenalty = scrutineeringPenalty + debtPenalty;

  // 1000-pt scale: Track 320, Portfolio 260, Enterprise 220, Verbal 200
  const fastestRef = isWorldFinals ? 0.96 : 1.04;
  const slowestRef = isWorldFinals ? 1.42 : 1.52;
  const speedRatio = clamp(
    (slowestRef - combinedTime) / (slowestRef - fastestRef),
    0.05,
    1.0
  );
  const knockoutBonus = Math.min(36, knockoutWins * 18);
  const trackScore = Math.min(320, Math.round(95 + speedRatio * 205) + knockoutBonus);

  const portfolioScore = Math.round(
    clamp(state.stats.portfolio * 2.1 + state.stats.aero * 0.48, 45, 260)
  );
  const enterpriseScore = Math.round(
    clamp(
      state.stats.presentation * 1.7 + state.stats.portfolio * 0.45,
      40,
      220
    )
  );
  const verbalBase = Math.round(clamp(state.stats.presentation * 1.15, 25, 120));
  const verbalScore = Math.min(200, verbalBase + Math.round(qaScore));

  const totalScore = Math.max(
    100,
    trackScore + portfolioScore + enterpriseScore + verbalScore - totalPenalty
  );

  const rivalNames = isWorldFinals ? WORLD_RIVALS : REGIONAL_RIVALS;
  const diffOffset = state.difficulty === 'hard' ? 20 : state.difficulty === 'easy' ? -15 : 0;
  const tierFloor = (isWorldFinals ? 660 : 535) + diffOffset;
  const tierSpan = isWorldFinals ? 265 : 295;

  const leaderboard: CompetitorScore[] = rivalNames.map((name, idx) => {
    const skill = 0.22 + (idx / (rivalNames.length - 1)) * 0.74;
    const jitter = (Math.random() - 0.5) * 34;
    const rTotal = Math.round(clamp(tierFloor + skill * tierSpan + jitter, 420, 965));
    const rTime = round3(
      clamp(
        (isWorldFinals ? 1.32 : 1.42) -
          skill * (isWorldFinals ? 0.35 : 0.34) +
          (Math.random() - 0.5) * 0.04,
        0.955,
        1.52
      )
    );
    return {
      teamName: name,
      isPlayer: false,
      trackTime: rTime,
      totalScore: rTotal,
      trackScore: Math.round(rTotal * 0.32),
      portfolioScore: Math.round(rTotal * 0.26),
      enterpriseScore: Math.round(rTotal * 0.22),
      verbalScore: Math.round(rTotal * 0.2),
      penalty: idx % 3 === 0 ? 10 : 0,
    };
  });

  leaderboard.push({
    teamName: state.teamName,
    isPlayer: true,
    trackTime: combinedTime,
    totalScore,
    trackScore,
    portfolioScore,
    enterpriseScore,
    verbalScore,
    penalty: totalPenalty,
  });

  leaderboard.sort((a, b) => b.totalScore - a.totalScore);
  const rank = leaderboard.findIndex((r) => r.isPlayer) + 1;

  const awards: string[] = [];
  const fastestOverall = Math.min(...leaderboard.map((t) => t.trackTime));
  if (combinedTime <= fastestOverall + 0.0001) {
    awards.push('Fastest Car 最速賽車獎');
  }
  if (portfolioScore >= 218) {
    awards.push('Best Engineered Car 最佳工程設計');
  }
  if (enterpriseScore >= 186) {
    awards.push('Best Pit Display & Enterprise 最佳展位與企業');
  }
  if (verbalScore >= 175) {
    awards.push('Best Verbal Presentation 最佳口頭簡報');
  }
  if (scrutineeringPenalty === 0) {
    awards.push('Zero-Penalty Scrutineering 零扣分檢錄模範');
  }
  if (scrutineeringPenalty >= 35) {
    awards.push('檢錄台常駐苦主紀念獎');
  }

  if (knockoutWins >= 2) {
    awards.push('Knockout Champion 1v1 淘汰賽王者');
  }

  return {
    stage: isWorldFinals ? 'world' : 'regional',
    scrutineering,
    scrutineeringPenalty,
    debtPenalty,
    reactionTime: effectiveReaction,
    jumpStart,
    trackTime,
    combinedTime,
    knockoutWins,
    knockoutBonus,
    knockoutRounds,
    qaScore,
    trackScore,
    portfolioScore,
    enterpriseScore,
    verbalScore,
    totalScore,
    rank,
    leaderboard,
    awards,
    qualifiedForWorld: !isWorldFinals && rank <= 3,
  };
}

export function transitionToWorldFinals(state: GameState): GameState {
  return {
    ...state,
    week: 17,
    maxWeek: 24,
    phase: 'weekly',
    apRemaining: 2,
    selectedActions: [],
    weeklyStationedCrew: rollWeeklyStationedCrew(state.crew),
    budget: state.budget + 4500,
    stamina: clamp(state.stamina + 30, 0, 100),
    log: [
      {
        week: 17,
        tag: 'WORLD QUALIFIED',
        text: '晉級世界總決賽！獲發 HK$4,500 代表隊遠征贊助金，進入 8 週世界賽終極升級期。',
      },
      ...state.log,
    ],
  };
}

export function determineEnding(state: GameState): EndingResult {
  const world = state.worldResult;
  const reg = state.regionalResult;

  if (state.budget <= -2500) {
    return {
      id: 'bankrupt',
      badge: '經費破產結算',
      title: '預算赤字超載・車隊負債結算',
      verdict:
        '雖然賽車勉強上陣，但爆表的耗材、外包與重切帳單讓車隊財務徹底亮紅燈，最終在指導老師的嘆息聲中結束本季。',
      tier: 'disaster',
    };
  }

  if (world) {
    if (world.rank === 1) {
      return {
        id: 'world_champion',
        badge: '世界總決賽冠軍',
        title: 'STEM Racing 世界總冠軍！',
        verdict: `${state.teamName} 在世界總決賽交出 ${world.combinedTime.toFixed(3)}s 賽道成績與 ${world.totalScore} 分總績，將港澳車隊的名字刻上最高頒獎台！`,
        tier: 'gold',
      };
    }
    if (world.rank <= 3) {
      return {
        id: 'world_podium',
        badge: `世界總決賽第 ${world.rank} 名`,
        title: '世界總決賽頒獎台強豪',
        verdict: `面對歐美澳頂級勁旅，${state.teamName} 憑藉均衡的 CAD/CFD 工程深度與穩健簡報拿下世界第 ${world.rank} 名，寫下校史最佳紀錄！`,
        tier: 'gold',
      };
    }
    return {
      id: 'world_finalist',
      badge: `世界賽完賽・第 ${world.rank} 名`,
      title: '世界舞台完賽・港澳代表榮耀',
      verdict: `從港澳區賽突圍站上世界總決賽（第 ${world.rank} 名），與各國神車同場交流的經驗將成為下一屆學弟妹最強大的技術資產。`,
      tier: 'silver',
    };
  }

  if (reg) {
    if (reg.scrutineeringPenalty >= 40) {
      return {
        id: 'scrutineering_tragedy',
        badge: '車檢違規重罰',
        title: '「49.8g 與禁區」檢錄台血淚史',
        verdict: `車子跑得不算慢，卻在檢錄台吞下 -${reg.scrutineeringPenalty} 分重罰，痛失晉級世界賽門票。這份教訓已經用紅筆寫進明年的 DFM 檢查表第一條。`,
        tier: 'disaster',
      };
    }
    if (reg.awards.length >= 2) {
      return {
        id: 'award_darkhorse',
        badge: `港澳區賽第 ${reg.rank} 名・單項獎得主`,
        title: '單項獎收割機・遺珠黑馬',
        verdict: `雖以港澳區賽第 ${reg.rank} 名惜別世界賽資格，但你們抱回了 ${reg.awards.slice(0, 2).join('、')}，全場評審都記住了這支極客車隊。`,
        tier: 'silver',
      };
    }
    if (reg.rank <= 5) {
      return {
        id: 'regional_contender',
        badge: `港澳區賽第 ${reg.rank} 名`,
        title: '港澳區賽中堅競爭者',
        verdict: `穩紮穩打完成 16 週備賽並拿下第 ${reg.rank} 名（${reg.totalScore} 分），雖離前三名僅一步之遙，但車隊體系已經完全成型。`,
        tier: 'bronze',
      };
    }
    return {
      id: 'track_rookie',
      badge: `港澳區賽第 ${reg.rank} 名`,
      title: '賽道邊緣人・熱血完賽紀念',
      verdict: `經歷過爆肝熬夜、氣瓶漏氣與預算緊張，你們依然把一台親自設計製造的賽車送上 20m 跑道終點。這就是 STEM Racing 最純粹的開始。`,
      tier: 'bronze',
    };
  }

  return {
    id: 'season_end',
    badge: '賽季完賽',
    title: '賽季結算完成',
    verdict: `${state.teamName} 完成本季 STEM Racing 工程挑戰。`,
    tier: 'bronze',
  };
}

export function evaluateNewAchievements(
  state: GameState,
  alreadyUnlocked: string[]
): string[] {
  const candidates: string[] = [];
  const reg = state.regionalResult;
  const world = state.worldResult;
  const results = [reg, world].filter((r): r is RaceResult => r !== null);

  if (state.carVersion === 'V.3') candidates.push('ach_v3_spec');
  if (results.some((r) => r.combinedTime < 1.0)) candidates.push('ach_sub_1s');
  if (results.some((r) => r.scrutineeringPenalty === 0)) {
    candidates.push('ach_zero_penalty');
  }
  if (results.some((r) => (r.knockoutWins ?? 0) >= 2)) {
    candidates.push('ach_knockout_champ');
  }
  if (state.midSeasonWon) candidates.push('ach_midseason_win');
  if (reg && reg.rank <= 3) candidates.push('ach_regional_podium');
  if (world && world.rank === 1) candidates.push('ach_world_champion');
  if (
    results.some((r) =>
      r.awards.some((a) => a.includes('Fastest Car'))
    )
  ) {
    candidates.push('ach_fastest_award');
  }
  if (state.phase === 'ending' && state.budget >= 6000) {
    candidates.push('ach_rich_team');
  }
  if (state.mode === 'zero_budget' && reg?.qualifiedForWorld) {
    candidates.push('ach_zero_budget_win');
  }
  if (
    results.some((r) =>
      r.scrutineering.some((c) => c.id === 'weight' && c.penalty > 0)
    )
  ) {
    candidates.push('ach_498g_tragedy');
  }
  if (state.flags.includes('sponsor_story_done')) {
    candidates.push('ach_story_sponsor');
  }
  if (
    state.phase === 'ending' &&
    state.selectedTalents.some((t) => t.tier === 'cursed')
  ) {
    candidates.push('ach_cursed_survivor');
  }
  if (results.some((r) => r.totalScore >= 900)) {
    candidates.push('ach_perfectionist_900');
  }

  return candidates.filter((id) => !alreadyUnlocked.includes(id));
}
