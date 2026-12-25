import { TALENTS } from '../data/talents.ts';
import { MILESTONES } from '../data/milestones.ts';
import { GAME_EVENTS } from '../data/events.ts';
import { JUDGE_QUESTIONS } from '../data/judges.ts';
import { CAR_PARTS } from '../data/parts.ts';
import { CREW_CANDIDATES } from '../data/crew.ts';
import { CARD_COMBOS, CREW_OVERDRIVES } from '../data/combos.ts';
import {
  DEFAULT_LIVERY,
  DEFAULT_TUNING,
  normalizeRacingNumber,
} from '../data/livery.ts';
import { SPONSOR_CONTRACTS } from '../data/sponsors.ts';
import { REGIONAL_RIVAL_DEFS, WORLD_RIVAL_DEFS } from '../data/rivals.ts';
import type {
  ActionDeltaChip,
  ActiveSponsorContract,
  CardCombo,
  CarPart,
  CarTuning,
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
  LiveryConfig,
  Milestone,
  PartSlot,
  RaceResult,
  RiskCheck,
  ScrutineeringCheck,
  SponsorContractDef,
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

export function getCrewBondLevel(bond: number): 1 | 2 | 3 {
  if (bond >= 100) return 3;
  if (bond >= 50) return 2;
  return 1;
}

export function findCardCombo(actions: WeeklyActionId[]): CardCombo | null {
  if (actions.length !== 2) return null;
  const [first, second] = actions;
  for (const combo of CARD_COMBOS) {
    const [a, b] = combo.actions;
    if ((first === a && second === b) || (first === b && second === a)) {
      return combo;
    }
  }
  return null;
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
  const lv2PlusCount = stationedMembers.filter(
    (c) => (state.crewBonds?.[c.id] ?? 0) >= 50
  ).length;
  let mult = 1.0;
  if (hasSpecialist) mult += 0.2;
  if (hasSynergy) mult += 0.15;
  mult += lv2PlusCount * 0.08;

  let badgeLabel = '';
  if (hasSpecialist && hasSynergy) {
    badgeLabel = '雙人專長協同 +35%';
  } else if (hasSpecialist) {
    badgeLabel = '專長駐場 +20%';
  } else if (hasSynergy) {
    badgeLabel = '雙人協同 +15%';
  }
  if (lv2PlusCount > 0) {
    const bondPct = lv2PlusCount * 8;
    badgeLabel = badgeLabel
      ? `${badgeLabel} · 羈絆 +${bondPct}%`
      : `羈絆協同 +${bondPct}%`;
  }

  return { stationedMembers, mult, hasSpecialist, hasSynergy, badgeLabel };
}

export function reassignCrewMember(
  state: GameState,
  crewId: string,
  targetAction: WeeklyActionId
): GameState {
  if (state.weeklyReassignUsed) return state;
  const member = state.crew.find((c) => c.id === crewId);
  if (!member) return state;
  const currentAtTarget = state.weeklyStationedCrew[targetAction] ?? [];
  if (currentAtTarget.includes(crewId)) return state;

  const nextStationed: StationedCrewMap = {
    aero_rd: (state.weeklyStationedCrew.aero_rd ?? []).filter((id) => id !== crewId),
    cnc_mfg: (state.weeklyStationedCrew.cnc_mfg ?? []).filter((id) => id !== crewId),
    track_test: (state.weeklyStationedCrew.track_test ?? []).filter((id) => id !== crewId),
    docs_pit: (state.weeklyStationedCrew.docs_pit ?? []).filter((id) => id !== crewId),
    sponsor: (state.weeklyStationedCrew.sponsor ?? []).filter((id) => id !== crewId),
    rest: (state.weeklyStationedCrew.rest ?? []).filter((id) => id !== crewId),
  };
  nextStationed[targetAction] = [...nextStationed[targetAction], crewId];

  const actionName =
    WEEKLY_ACTIONS.find((a) => a.id === targetAction)?.name ?? targetAction;

  return {
    ...state,
    weeklyStationedCrew: nextStationed,
    weeklyReassignUsed: true,
    log: [
      {
        week: state.week,
        tag: 'CREW',
        text: `調派 ${member.name} 本週支援「${actionName}」`,
      },
      ...state.log,
    ],
  };
}

export function triggerCrewOverdrive(
  state: GameState,
  crewId: string
): GameState {
  const member = state.crew.find((c) => c.id === crewId);
  if (!member) return state;
  const bond = state.crewBonds?.[crewId] ?? 0;
  if (bond < 100) return state;
  if ((state.crewOverdriveUsedIds ?? []).includes(crewId)) return state;
  const overdrive = CREW_OVERDRIVES[crewId];
  if (!overdrive) return state;

  const { next, deltaSummary } = applyEffectDelta(state, overdrive.delta);
  return {
    ...next,
    crewOverdriveUsedIds: [...(next.crewOverdriveUsedIds ?? []), crewId],
    log: [
      {
        week: state.week,
        tag: 'OVERDRIVE',
        text: `${member.name} 發動王牌技「${overdrive.title}」：${overdrive.effectText}（${deltaSummary}）`,
      },
      ...next.log,
    ],
  };
}

export function updateCarLivery(
  state: GameState,
  patch: Partial<LiveryConfig>
): GameState {
  const prev = state.livery ?? DEFAULT_LIVERY;
  const nextNumber =
    patch.racingNumber !== undefined
      ? normalizeRacingNumber(patch.racingNumber)
      : prev.racingNumber;
  return {
    ...state,
    livery: {
      ...prev,
      ...patch,
      racingNumber: nextNumber,
    },
  };
}

export function updateCarTuning(
  state: GameState,
  patch: Partial<CarTuning>
): GameState {
  const prev = state.tuning ?? DEFAULT_TUNING;
  const nextNose = round1(clamp(patch.noseLength ?? prev.noseLength, -2, 2));
  const nextWing = round1(clamp(patch.wingAngle ?? prev.wingAngle, -2, 2));
  const nextBallast = round1(
    clamp(patch.ballastShift ?? prev.ballastShift, -1.5, 2.5)
  );
  const base =
    state.baseCarWeight ?? round1(state.carWeight - prev.ballastShift);
  const nextWeight = round1(Math.max(46.0, base + nextBallast));

  return {
    ...state,
    tuning: {
      noseLength: nextNose,
      wingAngle: nextWing,
      ballastShift: nextBallast,
    },
    baseCarWeight: base,
    carWeight: nextWeight,
  };
}

export function canSignSponsor(
  state: GameState,
  contractId: string
): { ok: boolean; reason?: string } {
  const def = SPONSOR_CONTRACTS.find((c) => c.id === contractId);
  if (!def) {
    return { ok: false, reason: '找不到贊助合約' };
  }
  if ((state.activeSponsors ?? []).some((s) => s.contractId === contractId)) {
    return { ok: false, reason: '已簽署此合約' };
  }
  if ((state.completedSponsorIds ?? []).includes(contractId)) {
    return { ok: false, reason: '已完成此合約' };
  }
  const activeCount = (state.activeSponsors ?? []).filter(
    (s) => s.status === 'active'
  ).length;
  if (activeCount >= 2) {
    return { ok: false, reason: '最多同時履約 2 份合約' };
  }
  if (state.week < def.minWeek) {
    return { ok: false, reason: `第 ${def.minWeek} 週起開放簽約` };
  }
  if (
    def.goal.type === 'midseason_win' &&
    (state.midSeasonDone || state.week >= 8)
  ) {
    return { ok: false, reason: '季中試跑賽已結束，無法再簽署此季中合約' };
  }
  if (state.stats.presentation < def.minPresentation) {
    return {
      ok: false,
      reason: `需簡報推廣 >= ${def.minPresentation}`,
    };
  }
  return { ok: true };
}

export function signSponsorContract(
  state: GameState,
  contractId: string
): GameState {
  const check = canSignSponsor(state, contractId);
  if (!check.ok) return state;
  const def = SPONSOR_CONTRACTS.find((c) => c.id === contractId);
  if (!def) return state;

  const deadlineWeek = state.week + def.durationWeeks;
  const nextContract: ActiveSponsorContract = {
    contractId: def.id,
    signedWeek: state.week,
    deadlineWeek,
    status: 'active',
  };

  return {
    ...state,
    budget: state.budget + def.upfrontBonus,
    activeSponsors: [...(state.activeSponsors ?? []), nextContract],
    log: [
      {
        week: state.week,
        tag: 'SPONSOR',
        text: `簽署「${def.name}」贊助合約（預付 +HK$${def.upfrontBonus.toLocaleString()}，期限第 ${deadlineWeek} 週）`,
      },
      ...state.log,
    ],
  };
}

function isSponsorGoalMet(
  state: GameState,
  def: SponsorContractDef,
  contract: ActiveSponsorContract,
  trigger: 'weekly' | 'raceday' | 'season_end',
  raceResult?: RaceResult
): 'met' | 'failed' | 'pending' {
  const { goal } = def;
  if (goal.type === 'stat_min') {
    const val = goal.statKey ? state.stats[goal.statKey] : 0;
    if (val >= (goal.minVal ?? 0)) return 'met';
    return trigger === 'season_end' || state.week > contract.deadlineWeek
      ? 'failed'
      : 'pending';
  }
  if (goal.type === 'car_version') {
    const met =
      goal.minVersion === 'V.3'
        ? state.carVersion === 'V.3'
        : state.carVersion === 'V.2' || state.carVersion === 'V.3';
    if (met) return 'met';
    return trigger === 'season_end' || state.week > contract.deadlineWeek
      ? 'failed'
      : 'pending';
  }
  if (goal.type === 'weight_safe') {
    const safe = state.carWeight >= 50.0 && state.carWeight <= 60.0;
    if (!safe) return 'failed';
    if (trigger === 'season_end' || state.week >= contract.deadlineWeek) {
      return 'met';
    }
    return 'pending';
  }
  if (goal.type === 'midseason_win') {
    if (state.midSeasonWon) return 'met';
    if (state.midSeasonDone && !state.midSeasonWon) return 'failed';
    return trigger === 'season_end' || state.week > contract.deadlineWeek
      ? 'failed'
      : 'pending';
  }
  if (goal.type === 'rank_max') {
    const maxRank = goal.maxRank ?? 3;
    if (trigger === 'raceday' && raceResult) {
      return raceResult.rank <= maxRank ? 'met' : 'failed';
    }
    if (trigger === 'season_end') {
      const results = [state.regionalResult, state.worldResult].filter(
        (r): r is RaceResult => r !== null
      );
      return results.some((r) => r.rank <= maxRank) ? 'met' : 'failed';
    }
    return 'pending';
  }
  return 'pending';
}

export function evaluateActiveSponsors(
  state: GameState,
  trigger: 'weekly' | 'raceday' | 'season_end',
  raceResult?: RaceResult
): {
  nextState: GameState;
  events: Array<{
    contractId: string;
    name: string;
    status: 'completed' | 'failed';
    cashDelta: number;
  }>;
} {
  const activeList = state.activeSponsors ?? [];
  if (activeList.length === 0) {
    return { nextState: state, events: [] };
  }

  let budget = state.budget;
  const completedIds = new Set(state.completedSponsorIds ?? []);
  const logs = [...state.log];
  const events: Array<{
    contractId: string;
    name: string;
    status: 'completed' | 'failed';
    cashDelta: number;
  }> = [];

  const nextContracts: ActiveSponsorContract[] = activeList.map((contract) => {
    if (contract.status !== 'active') return contract;
    const def = SPONSOR_CONTRACTS.find((c) => c.id === contract.contractId);
    if (!def) return contract;
    if (trigger === 'weekly' && def.goal.type === 'rank_max') {
      return contract;
    }

    const outcome = isSponsorGoalMet(state, def, contract, trigger, raceResult);
    if (outcome === 'met') {
      budget += def.completionPayout;
      completedIds.add(def.id);
      events.push({
        contractId: def.id,
        name: def.name,
        status: 'completed',
        cashDelta: def.completionPayout,
      });
      logs.unshift({
        week: state.week,
        tag: 'SPONSOR',
        text: `贊助合約「${def.name}」履約完成！獲發尾款 +HK$${def.completionPayout.toLocaleString()}`,
      });
      return { ...contract, status: 'completed' };
    }
    if (outcome === 'failed') {
      budget -= def.failurePenalty;
      events.push({
        contractId: def.id,
        name: def.name,
        status: 'failed',
        cashDelta: -def.failurePenalty,
      });
      logs.unshift({
        week: state.week,
        tag: 'SPONSOR',
        text: `贊助合約「${def.name}」未能履約，扣除違約金 -HK$${def.failurePenalty.toLocaleString()}`,
      });
      return { ...contract, status: 'failed' };
    }
    return contract;
  });

  if (events.length === 0) {
    return { nextState: state, events: [] };
  }

  return {
    nextState: {
      ...state,
      budget,
      activeSponsors: nextContracts,
      completedSponsorIds: Array.from(completedIds),
      log: logs,
    },
    events,
  };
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

export interface CrewInteractiveDialogue {
  mainText: string;
  contextTag?: string;
  partnerReply?: {
    partnerName: string;
    partnerRole: string;
    text: string;
  };
}

interface CrewPairBanter {
  members: [string, string];
  idle: Record<string, string>;
  part: Record<PartSlot, Record<string, string>>;
  action: Partial<Record<WeeklyActionId, Record<string, string>>>;
}

// Note: src/data/crew.ts defines 曉彤 with id 'tung'.
const CREW_PAIR_BANTERS: CrewPairBanter[] = [
  {
    members: ['leo', 'ho'],
    idle: {
      leo: '你曲面收乾淨一點，我 CNC 球頭刀就好走多了。',
      ho: '放心，這版 52mm CO2 氣瓶室過渡已經避開銳角死角了！',
    },
    part: {
      wing: {
        leo: '這組前翼弧度沒問題，記得留夠 CNC 夾持定位點。',
        ho: 'CFD 邊界層對上了，加工完我用卡尺覆核前緣對稱度。',
      },
      sidepod: {
        leo: '側箱 G2 曲面夠順，我翻面裝夾時把零點再校一次。',
        ho: '把後輪凹槽薄壁收掉了，這刀絕不會再崩邊。',
      },
      wheels: {
        leo: '輪轂同心度我幫你卡死在 0.05mm 內。',
        ho: '輪內側流道我順手在 CAD 檢查過干涉了！',
      },
      coating: {
        leo: '光油打磨完表面夠滑，別把前緣稜線磨圓就行。',
        ho: '放心，只上薄層封釉，等乾透再重新量一次配重。',
      },
    },
    action: {
      aero_rd: {
        leo: '你先跑 CFD，我順便把 CNC 刀路粗排起來。',
        ho: '好，DFM 最小半徑我同步在 CAD 確認過了。',
      },
      cnc_mfg: {
        leo: '注意 CO2 氣瓶室壁厚別削太薄，我晚點來看成品。',
        ho: '剛才確認過泡沫塊基準面，這次不會再偏移了。',
      },
      track_test: {
        leo: '跑完把尾速截圖丟我，我對比 Ansys 數據。',
        ho: '我把備用配重片也帶去，免得現場差零點幾克。',
      },
    },
  },
  {
    members: ['chloe', 'zoe'],
    idle: {
      chloe: '這頁 Portfolio 留白超高級，贊助商一定會點頭！',
      zoe: '幫我再催一次企業高解析 Logo，晚點一起排進版面。',
    },
    part: {
      wing: {
        chloe: '前翼升級前後對比圖我馬上補進第五頁！',
        zoe: '贊助商簡報也換這張新渲染，整體更有賽車感。',
      },
      sidepod: {
        chloe: '側箱曲面圖配合斑馬紋分析，放 Portfolio 最有說服力。',
        zoe: '記得留出白邊給贊助商隊徽，別被折痕擋到。',
      },
      wheels: {
        chloe: 'FEA 減重百分比做成對比圖，評審一眼就看懂。',
        zoe: '這種數據亮點最適合放進企業洽談的封面頁了。',
      },
      coating: {
        chloe: '新塗裝拍完棚拍記得存原檔，展位背板要換圖！',
        zoe: '好，燈光打乾淨一點，隊色才不會跑偏。',
      },
    },
    action: {
      docs_pit: {
        chloe: '你先修排版，我去核對所有贊助條款與感謝名單。',
        zoe: '沒問題，#16324F 配純白網格已經全部對齊了。',
      },
      sponsor: {
        chloe: '我把 Portfolio 精華頁抽成三頁 PDF，寄信更俐落。',
        zoe: '太好了，這版提案信的說服力直接拉滿！',
      },
    },
  },
  {
    members: ['him', 'marcus'],
    idle: {
      him: '下輪試射前再量一次導線環高度，我幫你盯著計時器。',
      marcus: '好，我已經把五紅燈起跑節奏壓進 0.14s 了！',
    },
    part: {
      wing: {
        him: '這組前翼重心微移了，第一發先保守測穩定度。',
        marcus: '裝上前我已經量完翼展與總長，完全沒超規。',
      },
      sidepod: {
        him: '後段空氣更貼合，感覺 15m 後車身會更穩。',
        marcus: '氣瓶室插槽我再核一次，確保插拔順暢不刮漆。',
      },
      wheels: {
        him: '新輪組轉動阻力小超多，起步衝刺一定有差！',
        marcus: '記得確認輪胎離地間隙跟軸心垂直度再下場。',
      },
      coating: {
        him: '配重鎖死 50g 以上，我放開起跑鍵完全不擔心了。',
        marcus: '上電子磅秤覆核過，現在數字比剛才安全多了。',
      },
    },
    action: {
      track_test: {
        him: '我負責按發射器，你幫我把每發秒數跟偏移寫下來。',
        marcus: '放心，合規尺寸跟 CO2 氣瓶批號我也會一併登記。',
      },
      aero_rd: {
        him: '改完 CAD 記得順便匯出給我看最小壁厚。',
        marcus: '跑道實測遇到飄車問題，剛好也能從流場找答案。',
      },
    },
  },
  {
    members: ['jay', 'sze'],
    idle: {
      jay: '這批 SLA 樹脂單價我壓下來了，預算還撐得住吧？',
      sze: '壓得漂亮，不過備料表記得填上酒精跟砂紙耗損！',
    },
    part: {
      wing: {
        jay: '前翼剛裝上，這筆支出我已經核進本週 BOM 表。',
        sze: '收到，等下順便確認這版翼尖不需要重買樹脂。',
      },
      sidepod: {
        jay: '側箱成本雖然高，但省下返工泡沫塊反而划算。',
        sze: '下次打印支撐件我可以再排緊密一點省材料。',
      },
      wheels: {
        jay: '新輪組的軸承報價我對過三家了，這次沒買貴！',
        sze: '那我就放心開 UV 固化機啦，絕不浪費一滴樹脂。',
      },
      coating: {
        jay: '配重鎢塊單價不低，好險只買比賽車需要的分量。',
        sze: '有道理，剩下水砂打磨用現成耗材就能收尾。',
      },
    },
    action: {
      cnc_mfg: {
        jay: '記得領料先簽單，這週 CNC 耗材預算扣得蠻緊的。',
        sze: '收到！我把備用輪轂跟夾具一起排批做更省。',
      },
      sponsor: {
        jay: '贊助多談一點，我下批 SLA 精密軸承就更有空間了。',
        sze: '對，這週先補現金流，後面升頂規件才不會卡住。',
      },
    },
  },
  {
    members: ['ron', 'tung'],
    idle: {
      ron: '你先把今晚 DDL 拆一半，剩下的喝完茶再拼啦！',
      tung: '茶喝兩口就好，我先把兩版圖紙標註對完再說。',
    },
    part: {
      wing: {
        ron: '新翼這麼帥，我去幫你跟全隊拍張合照留紀錄。',
        tung: '快點拍，拍完我馬上更新 CAD 零件編號跟 BOM。',
      },
      sidepod: {
        ron: '今晚終於不用通宵磨這對舊側箱了對吧？',
        tung: '還要修最後一次收邊，但比上一版省兩小時！',
      },
      wheels: {
        ron: '換完輪組心情都變好，大家終於可以準時收工！',
        tung: '我順手把 FEA 截圖補進檔案，免得明早趕工。',
      },
      coating: {
        ron: '亮面塗裝反光超好看，開放日小朋友一定會圍過來看。',
        tung: '記得晾乾再碰，我可不想凌晨三點重補漆！',
      },
    },
    action: {
      rest: {
        ron: '難得你也肯點休整，我這就去訂熱飲跟小點心！',
        tung: '好啦好啦，清完功課明天衝刺效率確實更高。',
      },
      docs_pit: {
        ron: '檔案趕不完叫我，我負責幫大家維持士氣兼校對！',
        tung: '幫我抓錯字跟漏標的單位，這比咖啡還提神。',
      },
    },
  },
];

const PART_REACTIONS: Record<
  string,
  { tag: string; defaultText: string; byMember: Record<string, string> }
> = {
  wing_t1: {
    tag: '裝配 WG-101',
    defaultText: '換回平直雙片前翼，基準穩定，很適合拿來做檢錄對照。',
    byMember: {
      leo: '回退到 WG-101 當 CFD 基準也不錯，對比才知道新翼差多少。',
      him: '平直端板過測規最穩，尺寸餘量非常寬裕。',
    },
  },
  wing_t2: {
    tag: '升級 WG-204',
    defaultText: '弧形掃掠前翼裝好了，前輪亂流應該會明顯被導離側箱！',
    byMember: {
      leo: 'Formula E 弧形輪艙整流罩到位！CFD 上中央氣流通道乾淨多了。',
      marcus: '新前翼外擴整流罩超帥，下場試射看直道尾速能快多少！',
      zoe: 'Gen 02 掃掠前翼線條俐落，放到 Portfolio 第五頁剛剛好。',
    },
  },
  wing_t3: {
    tag: '頂規 WG-309',
    defaultText: 'V.3 碳纖一體化鼻翼總成上車，整個車頭空氣動力檔次拉滿！',
    byMember: {
      leo: '文氏通道底切配一體化前緣，這版寄生阻力終於壓到理想值！',
      ho: '這組公差卡得很緊，安裝定位銷全都有精準咬合。',
      sze: '雖然花掉一大筆預算，但這筆氣動投資報酬率非常值。',
    },
  },
  sidepod_t1: {
    tag: '裝配 SP-101',
    defaultText: '基礎直切側箱剛性夠，先拿來確認 CNC 夾具與基本裝配。',
    byMember: {
      ho: '直切側箱最好加工，拿來校正 MCR 100 原點最省心。',
      leo: '尾部回流會偏大，建議盡快往淚滴曲面推進。',
    },
  },
  sidepod_t2: {
    tag: '升級 SP-206',
    defaultText: 'G2 淚滴長側箱接得很順，後輪前的低壓渦流終於收斂了。',
    byMember: {
      leo: '52mm CO2 氣瓶室配合 G2 連續曲線，尾流比 V.1 窄了一大截！',
      ho: '這次避開了舊版薄壁，球頭刀跑完光潔度非常漂亮。',
      zoe: '斑馬紋跟曲率梳分析圖都能直接收進 Portfolio 了！',
    },
  },
  sidepod_t3: {
    tag: '頂規 SP-312',
    defaultText: 'G3 連續超薄空力導流體到位，整車側面線條零折痕！',
    byMember: {
      leo: 'Zebra 紋完全沒有斷裂，這是能打進世界賽級別的車殼！',
      him: '減重了 1.5g，記得同步盯緊 50.0g 下限別踩線。',
      tung: '這版 CAD 曲面修到凌晨值得了，成品簡直像藝術品。',
    },
  },
  wheels_t1: {
    tag: '裝配 WH-101',
    defaultText: '裝回標準六輻 ABS 輪組，耐用好修，適合入門練習。',
    byMember: {
      jay: '1.0mm 輪緣偏重且慣量高，正式賽還是換輕量輪組比較吃香。',
    },
  },
  wheels_t2: {
    tag: '升級 WH-205',
    defaultText: 'SLA 雙柱五輻輕量輪組上車，起步加速感應該會輕快不少！',
    byMember: {
      jay: 'FEA 安全係數穩過 2，轉動慣量降了 28%，這波減重超有感！',
      marcus: '起跑五燈滅那瞬間，輪子變輕反應真的會快半拍。',
      ho: '安裝孔同心度校得不錯，手撥空轉完全沒有偏擺。',
    },
  },
  wheels_t3: {
    tag: '頂規 WH-310',
    defaultText: '混合陶瓷軸承超低阻輪組到位，輕推一下就轉個不停！',
    byMember: {
      jay: '無油陶瓷滾珠配鏡面輪緣，連 15m 後的末段極速都能再推高！',
      sze: 'WH-310 是預算重頭戲，但對秒數貢獻確實最直接。',
      marcus: '這套輪子配好我的發射反應，破秒感覺越來越近了！',
    },
  },
  coating_t1: {
    tag: '裝配 CT-101',
    defaultText: '基礎底漆能遮住泡沫氣孔，但表面摩擦還有不少優化空間。',
    byMember: {
      ho: '先用底漆找細小沙眼，後面再逐步換成細水砂拋光。',
    },
  },
  coating_t2: {
    tag: '升級 CT-204',
    defaultText: '2000 號水砂鏡面封釉完成，車殼摸起來滑得像玻璃一樣！',
    byMember: {
      jay: '三層光油濕磨到反光，表面粗糙度與風阻都降下來了。',
      chloe: '這光澤放上展位打燈超吸睛，贊助商一定喜歡！',
      zoe: '拍完棚拍我馬上更新渲染圖和 Portfolio 封面。',
    },
  },
  coating_t3: {
    tag: '頂規 CT-308',
    defaultText: '精密鎢塊配重鎖住重心與底漆奈米膜，檢錄過磅穩如泰山！',
    byMember: {
      him: '50.3g 黃金安全線鎖死！這下就算換氣瓶也不用怕過輕違規。',
      sze: '這筆配重投資幫我們省下臨場急買鉛片跟扣分的風險。',
      marcus: '重心穩了，跑道後段完全不飄，尾速表現一定更扎實！',
    },
  },
};

const ACTION_CONTEXT_TAGS: Record<WeeklyActionId, string> = {
  aero_rd: '排入氣動研發',
  cnc_mfg: '排入 CNC 加工',
  track_test: '排入跑道實測',
  docs_pit: '排入檔案展位',
  sponsor: '排入贊助公關',
  rest: '排入團隊休整',
};

const ACTION_REACTIONS: Record<
  WeeklyActionId,
  { specialist: string; general: string; doubled: string }
> = {
  aero_rd: {
    specialist: 'CAD 與 CFD 網格都開好了，這週把前翼和側箱尾流壓得更乾淨！',
    general: '氣動組準備開工，我協助核對尺寸餘量與版本紀錄。',
    doubled: '連排兩輪氣動研發！小心車殼減重太猛跌破 50.0g 紅線。',
  },
  cnc_mfg: {
    specialist: '6.35mm 球頭刀與 SLA 打印機已待命，這週照 DFM 流程穩穩出件！',
    general: '加工機台啟動，記得確認吸塵、夾具零點與安全護目鏡。',
    doubled: '雙輪 CNC 加工！耗材與體力吃得兇，但成品精度會衝一大截。',
  },
  track_test: {
    specialist: '20m 跑道與 CO2 氣瓶備妥，順便把電子秤歸零鎖定車重！',
    general: '實測時段確認，把每發秒數、起跑反應與配重前後差異都記下。',
    doubled: '連做兩輪實測！這週氣瓶消耗多，但合規與重心最容易拉滿。',
  },
  docs_pit: {
    specialist: 'D&E Portfolio 和展位板面已展開，把本週數據和截圖整理成閉環！',
    general: '我幫大家整理工坊筆記與工程圖標註，避免交件前漏項。',
    doubled: '雙輪衝刺檔案與展位！這週 Portfolio 跟簡報進度會起飛。',
  },
  sponsor: {
    specialist: '贊助提案 PDF 跟聯絡名單都排好了，這週把現金流拉回來！',
    general: '支持拉贊助！預算穩了後面升級 T3 零件卡才不會綁手綁腳。',
    doubled: '連排兩輪贊助公關！經費一次補滿，記得留意別把簡報講到沙啞。',
  },
  rest: {
    specialist: '終於有休整時間啦！補覺兼清功課，下週全隊效率才會拉回來。',
    general: '適度休整很划算，免得體力見底拖垮下週加工和檢錄品質。',
    doubled: '連排兩輪大休整！這下連熬夜欠的功課也能徹底清零了。',
  },
};

function findPartnerReply(
  state: GameState,
  member: CrewMember,
  mode: 'part' | 'action' | 'idle',
  partSlot?: PartSlot,
  actionId?: WeeklyActionId
): CrewInteractiveDialogue['partnerReply'] {
  for (const pair of CREW_PAIR_BANTERS) {
    const [a, b] = pair.members;
    if (member.id !== a && member.id !== b) continue;
    const partnerId = member.id === a ? b : a;
    const partner = state.crew.find((c) => c.id === partnerId);
    if (!partner) continue;

    let text: string | undefined;
    if (mode === 'part' && partSlot) {
      text = pair.part[partSlot][partner.id];
    } else if (mode === 'action' && actionId) {
      text = pair.action[actionId]?.[partner.id];
    }
    if (!text) {
      text = pair.idle[partner.id];
    }
    if (text) {
      return {
        partnerName: partner.name,
        partnerRole: partner.roleTitle,
        text,
      };
    }
  }
  return undefined;
}

export function getCrewInteractiveDialogue(
  state: GameState,
  member: CrewMember,
  selectedActions?: WeeklyActionId[],
  lastEquippedPartId?: string | null
): CrewInteractiveDialogue {
  if (lastEquippedPartId) {
    const part = getPartById(lastEquippedPartId);
    if (part) {
      const reaction = PART_REACTIONS[part.id];
      const mainText =
        reaction?.byMember[member.id] ??
        reaction?.defaultText ??
        `剛換上 ${part.name}（${part.specCode}），記得覆核重量與配合公差。`;
      return {
        mainText,
        contextTag: reaction?.tag ?? `裝配 ${part.specCode}`,
        partnerReply: findPartnerReply(state, member, 'part', part.slot),
      };
    }
  }

  if (selectedActions && selectedActions.length > 0) {
    const latest = selectedActions[selectedActions.length - 1];
    const isDoubled =
      selectedActions.length >= 2 &&
      selectedActions.filter((a) => a === latest).length >= 2;
    const react = ACTION_REACTIONS[latest];
    const mainText = isDoubled
      ? react.doubled
      : member.favAction === latest
        ? react.specialist
        : react.general;
    const contextTag = isDoubled
      ? `雙輪${ACTION_CONTEXT_TAGS[latest].slice(2)}`
      : member.favAction === latest
        ? `專長 · ${ACTION_CONTEXT_TAGS[latest].slice(2)}`
        : ACTION_CONTEXT_TAGS[latest];
    return {
      mainText,
      contextTag,
      partnerReply: findPartnerReply(state, member, 'action', undefined, latest),
    };
  }

  let idleTag: string | undefined;
  if (state.carWeight < 50.0) idleTag = '低於 50.0g';
  else if (state.stamina < 28) idleTag = '體力偏低';
  else if (state.budget < 600) idleTag = '經費吃緊';
  else if (state.week >= 12) idleTag = '衝刺階段';

  return {
    mainText: getCrewBubbleText(state, member),
    contextTag: idleTag,
    partnerReply: findPartnerReply(state, member, 'idle'),
  };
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
  const ballast = state.tuning?.ballastShift ?? 0;
  const prevBase = state.baseCarWeight ?? round1(state.carWeight - ballast);
  const nextBase = round1(prevBase + weightShift);
  const nextWeight = round1(Math.max(46.0, nextBase + ballast));
  const nextBudget = alreadyUnlocked ? state.budget : state.budget - check.cost;
  const nextUnlocked = alreadyUnlocked
    ? state.unlockedPartIds
    : [...state.unlockedPartIds, nextPart.id];

  return {
    ...state,
    budget: nextBudget,
    carWeight: nextWeight,
    baseCarWeight: nextBase,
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
    baseCarWeight: undefined,
    equippedParts: { ...DEFAULT_EQUIPPED_PARTS },
    unlockedPartIds: Object.values(DEFAULT_EQUIPPED_PARTS),
    carVersion: 'V.1',
    livery: { ...DEFAULT_LIVERY },
    tuning: { ...DEFAULT_TUNING },
    crewBonds: Object.fromEntries(crew.map((c) => [c.id, 0])),
    crewOverdriveUsedIds: [],
    weeklyReassignUsed: false,
    activeSponsors: [],
    completedSponsorIds: [],
    usedComboIds: [],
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
  let baseCarWeight = state.baseCarWeight;
  if (delta.carWeight) {
    const ballast = state.tuning?.ballastShift ?? 0;
    const base = baseCarWeight ?? round1(carWeight - ballast);
    baseCarWeight = round1(base + delta.carWeight);
    carWeight = round1(Math.max(46.0, baseCarWeight + ballast));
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
      baseCarWeight,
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
      const ballast = current.tuning?.ballastShift ?? 0;
      const base = current.baseCarWeight ?? round1(current.carWeight - ballast);
      const nextBase =
        base <= 46.5 ? base : round1(Math.max(46.5, base - trimAmt));
      current.baseCarWeight = nextBase;
      current.carWeight = round1(Math.max(46.0, nextBase + ballast));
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
        const ballast = current.tuning?.ballastShift ?? 0;
        current.carWeight = 50.5;
        current.baseCarWeight = round1(50.5 - ballast);
        deltas.push({ label: '補配重至 50.5g', tone: 'up' });
        weekNotes.push(`跑道實測(合規+${compGain}, 補配重至50.5g)`);
      } else if (current.carWeight > 52.5) {
        const ballast = current.tuning?.ballastShift ?? 0;
        const base = current.baseCarWeight ?? round1(current.carWeight - ballast);
        const nextBase = round1(base - 0.5);
        current.baseCarWeight = nextBase;
        current.carWeight = round1(Math.max(46.0, nextBase + ballast));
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

  // Apply v5.0 Dual-Card Combo bonus
  const comboTriggered = findCardCombo(actions);
  if (comboTriggered) {
    const b = comboTriggered.bonus;
    if (b.stats) {
      for (const k of Object.keys(b.stats) as StatKey[]) {
        const d = b.stats[k] ?? 0;
        if (d !== 0) {
          current.stats[k] = clamp(current.stats[k] + d, 0, 100);
        }
      }
    }
    if (b.budget) current.budget += b.budget;
    if (b.stamina) current.stamina = clamp(current.stamina + b.stamina, 0, 100);
    if (b.carWeight) {
      const ballast = current.tuning?.ballastShift ?? 0;
      const base = current.baseCarWeight ?? round1(current.carWeight - ballast);
      const nextBase = round1(base + b.carWeight);
      current.baseCarWeight = nextBase;
      current.carWeight = round1(Math.max(46.0, nextBase + ballast));
    }
    const prevComboIds = current.usedComboIds ?? [];
    if (!prevComboIds.includes(comboTriggered.id)) {
      current.usedComboIds = [...prevComboIds, comboTriggered.id];
    }
    current.log.unshift({
      week: current.week,
      tag: 'COMBO',
      text: `觸發雙卡連招「${comboTriggered.name}」：${comboTriggered.badgeText}`,
    });
  }

  // Update v5.0 Crew Bonds (+16 stationed specialist / +12 stationed / +6 fallback + combo bondAll)
  const nextBonds: Record<string, number> = { ...(current.crewBonds ?? {}) };
  const bondAll = comboTriggered?.bonus.bondAll ?? 0;
  const rawBondAdd: Record<string, number> = {};
  for (const m of current.crew) {
    rawBondAdd[m.id] = bondAll;
  }
  for (const step of steps) {
    const stationedHere = current.weeklyStationedCrew[step.actionId] ?? [];
    for (const cid of step.assignedCrewIds) {
      const member = current.crew.find((c) => c.id === cid);
      if (!member) continue;
      const isStationed = stationedHere.includes(cid);
      const gainAmt = isStationed
        ? member.favAction === step.actionId
          ? 16
          : 12
        : 6;
      rawBondAdd[cid] = (rawBondAdd[cid] ?? 0) + gainAmt;
    }
  }
  const bondDeltas: NonNullable<WeeklyExecutionReport['bondDeltas']> = [];
  for (const m of current.crew) {
    const prevBond = clamp(nextBonds[m.id] ?? 0, 0, 100);
    const add = rawBondAdd[m.id] ?? 0;
    const newBond = clamp(prevBond + add, 0, 100);
    nextBonds[m.id] = newBond;
    const actualDelta = newBond - prevBond;
    if (actualDelta > 0) {
      const prevLv = getCrewBondLevel(prevBond);
      const newLv = getCrewBondLevel(newBond);
      bondDeltas.push({
        crewId: m.id,
        crewName: m.name,
        delta: actualDelta,
        newBond,
        ...(newLv > prevLv ? { leveledUpTo: newLv as 2 | 3 } : {}),
      });
    }
  }
  current.crewBonds = nextBonds;

  // Evaluate v5.0 Sponsor Contracts on weekly completion
  const sponsorEval = evaluateActiveSponsors(current, 'weekly');
  current = sponsorEval.nextState;
  const sponsorEvents = sponsorEval.events;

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
    comboTriggered,
    bondDeltas,
    sponsorEvents,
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
      weeklyReassignUsed: false,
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
      weeklyReassignUsed: false,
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
    weeklyReassignUsed: false,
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
    weeklyReassignUsed: false,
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
  const tuning = state.tuning ?? DEFAULT_TUNING;
  const hasExtremeFlag = state.flags.includes('aero_extreme_thin');
  const tuningMarginAdd =
    (tuning.noseLength > 0 ? Math.round(tuning.noseLength * 4) : 0) +
    (Math.abs(tuning.wingAngle) > 1
      ? Math.round((Math.abs(tuning.wingAngle) - 1) * 4)
      : 0);
  const zoneThreshold = (hasExtremeFlag ? 54 : 42) + tuningMarginAdd;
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
  const overdriveReflex = state.flags.includes('marcus_overdrive_reflex')
    ? -0.012
    : 0;
  const effectiveReaction = round3(
    Math.max(
      0.083,
      reactionTime + mods.reactionOffset + crewMods.reactionOffset + overdriveReflex
    )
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

  const tuning = state.tuning ?? DEFAULT_TUNING;
  const noseTimeDelta = -tuning.noseLength * 0.0045;
  const wingTimeDelta =
    tuning.wingAngle * 0.004 + Math.max(0, -tuning.wingAngle - 1.0) * 0.006;

  const baseCarTime =
    1.24 - perf * 0.31 + weightPenalty + noseTimeDelta + wingTimeDelta;
  const trackTime = round3(clamp(baseCarTime, 0.815, 1.48));
  const jumpPenalty = jumpStart ? 0.25 : 0;
  const combinedTime = round3(trackTime + effectiveReaction + jumpPenalty);

  return { trackTime, combinedTime, effectiveReaction };
}

export function estimateTrackTime(state: GameState): number {
  return calculateTrackTime(state, 0.175, false).combinedTime;
}

const REGIONAL_FIELD_RIVALS = [
  'Harbour Slipstream',
  'Lion Rock GP',
  'Victoria Peak Racing',
];

const WORLD_FIELD_RIVALS = [
  'Marina Bay Mach (SGP)',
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

  const coreDefs = isWorldFinals ? WORLD_RIVAL_DEFS : REGIONAL_RIVAL_DEFS;
  const stageEndWeek = isWorldFinals ? 8 : 16;
  const fieldRivalNames = isWorldFinals
    ? WORLD_FIELD_RIVALS
    : REGIONAL_FIELD_RIVALS;
  const diffOffset =
    state.difficulty === 'hard' ? 20 : state.difficulty === 'easy' ? -15 : 0;
  const tierFloor = (isWorldFinals ? 660 : 535) + diffOffset;
  const tierSpan = isWorldFinals ? 265 : 295;

  const coreCompetitors: CompetitorScore[] = coreDefs.map((rival, idx) => {
    const timeJitter = (Math.random() - 0.5) * 0.016;
    const scoreJitter = (Math.random() - 0.5) * 16;
    const rTime = Math.max(
      0.88,
      round3(rival.baseTime - rival.weeklyTimeGain * stageEndWeek + timeJitter)
    );
    const rTotal = Math.round(
      clamp(
        rival.baseScore +
          rival.weeklyScoreGain * stageEndWeek +
          diffOffset +
          scoreJitter,
        420,
        975
      )
    );
    return {
      teamName: rival.name,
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

  const fieldCompetitors: CompetitorScore[] = fieldRivalNames.map(
    (name, idx) => {
      const skill =
        0.22 + (idx / Math.max(1, fieldRivalNames.length - 1)) * 0.42;
      const jitter = (Math.random() - 0.5) * 30;
      const rTotal = Math.round(
        clamp(tierFloor + skill * tierSpan + jitter, 420, 940)
      );
      const rTime = round3(
        clamp(
          (isWorldFinals ? 1.32 : 1.42) -
            skill * (isWorldFinals ? 0.32 : 0.31) +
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
        penalty: idx % 2 === 0 ? 10 : 0,
      };
    }
  );

  const leaderboard: CompetitorScore[] = [
    ...coreCompetitors,
    ...fieldCompetitors,
  ];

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
    weeklyReassignUsed: false,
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
  if ((state.usedComboIds?.length ?? 0) >= 1) {
    candidates.push('ach_first_combo');
  }
  if ((state.usedComboIds?.length ?? 0) >= 4) {
    candidates.push('ach_combo_master');
  }
  if ((state.crewOverdriveUsedIds?.length ?? 0) >= 1) {
    candidates.push('ach_crew_overdrive');
  }
  if ((state.completedSponsorIds?.length ?? 0) >= 2) {
    candidates.push('ach_sponsor_duo');
  }
  if (
    state.livery &&
    (state.livery.primaryColor !== DEFAULT_LIVERY.primaryColor ||
      state.livery.accentColor !== DEFAULT_LIVERY.accentColor ||
      state.livery.pattern !== DEFAULT_LIVERY.pattern ||
      state.livery.racingNumber !== DEFAULT_LIVERY.racingNumber)
  ) {
    candidates.push('ach_custom_livery');
  }
  if (state.stats.aero >= 75) {
    candidates.push('ach_aero_75');
  }
  if (
    state.tuning &&
    (state.tuning.noseLength !== 0 ||
      state.tuning.wingAngle !== 0 ||
      state.tuning.ballastShift !== 0)
  ) {
    candidates.push('ach_precision_tuner');
  }
  if (
    Object.values(state.crewBonds ?? {}).filter((bond) => bond >= 50).length >= 3
  ) {
    candidates.push('ach_bond_team');
  }

  return candidates.filter((id) => !alreadyUnlocked.includes(id));
}
