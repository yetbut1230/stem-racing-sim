import { ACHIEVEMENTS } from '../data/achievements.ts';
import { CARD_COMBOS, CREW_OVERDRIVES } from '../data/combos.ts';
import { CREW_CANDIDATES } from '../data/crew.ts';
import { GAME_EVENTS } from '../data/events.ts';
import { DEFAULT_LIVERY, DEFAULT_TUNING } from '../data/livery.ts';
import {
  REGIONAL_RIVAL_DEFS,
  WORLD_RIVAL_DEFS,
  getWeeklyRivalStandings,
} from '../data/rivals.ts';
import { SPONSOR_CONTRACTS } from '../data/sponsors.ts';
import type { GameState, SavedCarBlueprint } from '../types.ts';
import {
  advanceWeekAfterEvents,
  calculateCompetitionScores,
  calculateTrackTime,
  canSignSponsor,
  checkChoiceRequirement,
  computeRiskChance,
  continueAfterOutcome,
  createInitialState,
  determineEnding,
  drawTalents,
  estimateTrackTime,
  evaluateActiveSponsors,
  evaluateNewAchievements,
  evaluateScrutineering,
  executeWeeklyActions,
  executeWeeklyActionsDetailed,
  findCardCombo,
  finishMidSeasonRace,
  getCrewBondLevel,
  getCrewBubbleText,
  getCrewInteractiveDialogue,
  getStationBonusInfo,
  reassignCrewMember,
  resolveDecisionChoice,
  signSponsorContract,
  transitionToWorldFinals,
  triggerCrewOverdrive,
  unlockAndEquipPart,
  updateCarLivery,
  updateCarTuning,
} from './simulation.ts';
import {
  appendHallOfFame,
  normalizeMetaProgress,
  parseActiveRunSave,
} from './storage.ts';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

// 0. Events & Crew catalog checks
assert(
  GAME_EVENTS.length >= 42,
  `Expected >= 42 events, got ${GAME_EVENTS.length}`
);
const eventIds = new Set(GAME_EVENTS.map((e) => e.id));
assert(eventIds.size === GAME_EVENTS.length, 'Event IDs must be unique');

assert(
  CREW_CANDIDATES.length === 10,
  `Expected 10 crew candidates, got ${CREW_CANDIDATES.length}`
);
const crewIds = new Set(CREW_CANDIDATES.map((c) => c.id));
assert(crewIds.size === 10, 'Crew IDs must be unique');
for (const c of CREW_CANDIDATES) {
  assert(c.proText.length > 0 && c.conText.length > 0, `Crew ${c.id} needs pro/con text`);
}

// 1. Talent draft rules: Easy (24), Normal (5), Hard (5 with >=1 CURSED)
const easyPool = drawTalents(24, 'easy');
assert(easyPool.length === 24, `Easy mode must return all 24 talents, got ${easyPool.length}`);

for (let i = 0; i < 20; i++) {
  const normalDraw = drawTalents(5, 'normal');
  assert(normalDraw.length === 5, 'Normal draft should return 5 talents');
  assert(
    new Set(normalDraw.map((t) => t.id)).size === 5,
    'Normal draft talents must be unique'
  );

  const hardDraw = drawTalents(5, 'hard');
  assert(hardDraw.length === 5, 'Hard draft should return 5 talents');
  assert(
    new Set(hardDraw.map((t) => t.id)).size === 5,
    'Hard draft talents must be unique'
  );
  assert(
    hardDraw.some((t) => t.tier === 'cursed'),
    'Hard draft must ALWAYS include at least 1 CURSED talent'
  );
}

// 2. Difficulty + Challenge Flags + 6-Crew Initialization
const sampleTalents = drawTalents(5, 'normal').slice(0, 3);
const crewSix = CREW_CANDIDATES.slice(0, 6);
const initial = createInitialState(
  'Team Infinity Test',
  sampleTalents,
  { aero: 4, mfg: 4, compliance: 4, portfolio: 4, presentation: 4 },
  0,
  'normal',
  { zeroBudget: false, sub1s: false },
  crewSix
);
assert(initial.week === 1, 'Initial week must be 1');
assert(initial.crew.length === 6, 'Team must have 6 crew members');
const stationedTotal = Object.values(initial.weeklyStationedCrew).reduce(
  (sum, arr) => sum + arr.length,
  0
);
assert(stationedTotal === 6, `All 6 crew members must be stationed weekly, got ${stationedTotal}`);

const easyZeroBudget = createInitialState(
  'Zero Budget Easy',
  [],
  { aero: 4, mfg: 4, compliance: 4, portfolio: 4, presentation: 4 },
  0,
  'easy',
  { zeroBudget: true, sub1s: false },
  crewSix
);
// 800 base + Zoe(0) + ... first 6 crew have 0 net budget modifier (Jay/Sze are #7/#8)
assert(easyZeroBudget.budget === 800, `Zero budget flag must start at 800 base, got ${easyZeroBudget.budget}`);

const sub1sCrew = CREW_CANDIDATES.slice(4, 10); // includes Jay (-300) and Sze (+700)
const sub1s = createInitialState(
  'Speed Team',
  [],
  { aero: 4, mfg: 4, compliance: 4, portfolio: 4, presentation: 4 },
  0,
  'hard',
  { zeroBudget: false, sub1s: true },
  sub1sCrew
);
assert(sub1s.carWeight === 54.0, 'sub1s challenge lowers initial weight to 54.0');
assert(sub1s.budget === 4400, `Expected 4000 - 300(Jay) + 700(Sze) = 4400, got ${sub1s.budget}`);

// 3. Part unlock, carVersion V.1 -> V.2 -> V.3, estimateTrackTime improvement
let garageState = {
  ...initial,
  budget: 10000,
  stats: { aero: 80, mfg: 80, compliance: 80, portfolio: 60, presentation: 60 },
};
const baseEst = estimateTrackTime(garageState);
garageState = unlockAndEquipPart(garageState, 'wing_t2');
garageState = unlockAndEquipPart(garageState, 'sidepod_t2');
assert(garageState.carVersion === 'V.2', `Expected V.2, got ${garageState.carVersion}`);
garageState = unlockAndEquipPart(garageState, 'wing_t3');
garageState = unlockAndEquipPart(garageState, 'sidepod_t3');
garageState = unlockAndEquipPart(garageState, 'wheels_t3');
assert(garageState.carVersion === 'V.3', `Expected V.3, got ${garageState.carVersion}`);
const upgradedEst = estimateTrackTime(garageState);
assert(upgradedEst < baseEst, 'Upgraded V.3 parts must improve estimated 20m time');

// 4. Risk check & conditional requirement checks
const riskEvent = GAME_EVENTS.find((e) => e.id === 'ev_polish_gamble');
assert(riskEvent, 'ev_polish_gamble must exist');
const riskChoice = riskEvent.choices[0];
assert(riskChoice.riskCheck, 'Risk choice must define riskCheck');
const chance = computeRiskChance(garageState, riskChoice.riskCheck);
assert(chance >= 15 && chance <= 92, `Chance must clamp to 15..92, got ${chance}`);

const eventState = { ...garageState, phase: 'event' as const, activeEvent: riskEvent };
const winRoll = resolveDecisionChoice(eventState, 'event', riskChoice, true);
assert(winRoll.pendingOutcome?.riskStatus === 'success', 'Forced win roll must mark success');
const loseRoll = resolveDecisionChoice(eventState, 'event', riskChoice, false);
assert(loseRoll.pendingOutcome?.riskStatus === 'fail', 'Forced fail roll must mark fail');

const gatedChoice = GAME_EVENTS.find((e) => e.id === 'ev_part_aero_synergy')?.choices[0];
assert(gatedChoice?.requirement, 'Gated choice must have requirement');
assert(
  checkChoiceRequirement(garageState, gatedChoice.requirement).met === true,
  'V.3 wing should satisfy T2+ wing requirement'
);

// 5. Detailed weekly execution report with crew attribution
const detailed = executeWeeklyActionsDetailed(initial, ['aero_rd', 'cnc_mfg']);
assert(detailed.steps.length === 2, 'Detailed report must contain 2 steps');
assert(detailed.steps[0].assignedCrewIds.length >= 1, 'Step 1 must assign at least 1 crew member');
assert(detailed.steps[0].crewQuote.length > 0, 'Step 1 must include a crew quote');
assert(detailed.nextLabel.length > 0, 'Detailed report must set nextLabel');

// 6. Track time bounds & scrutineering underweight check
const underweightState = { ...initial, carWeight: 49.6 };
const scrutUnderweight = evaluateScrutineering(underweightState);
const weightCheck = scrutUnderweight.find((c) => c.id === 'weight');
assert(weightCheck && weightCheck.penalty > 0, 'Underweight < 50g must incur penalty');
const fastRes = calculateTrackTime(garageState, 0.145, false);
assert(fastRes.combinedTime < 1.15, 'Upgraded V.3 car should post sub-1.15s time');

// 7. Full 16-week (including Week 8 Mid-Season) + 24-week progression + Achievements
let sim = createInitialState(
  'Sim Racer',
  [],
  { aero: 8, mfg: 6, compliance: 2, portfolio: 2, presentation: 2 },
  0,
  'normal',
  { zeroBudget: false, sub1s: false },
  crewSix
);
sim.budget = 12000;
let midSeasonVisited = false;

let safety = 0;
while (sim.week < 16 && safety < 60) {
  safety++;
  if (sim.phase === 'midseason') {
    midSeasonVisited = true;
    sim = finishMidSeasonRace(sim, true, 1.12);
    continue;
  }
  sim = executeWeeklyActions(sim, ['aero_rd', 'docs_pit']);
  while (sim.phase === 'milestone' || sim.phase === 'event') {
    if (sim.phase === 'milestone' && sim.activeMilestone) {
      sim = resolveDecisionChoice(sim, 'milestone', sim.activeMilestone.choices[0]);
      sim = continueAfterOutcome(sim);
    } else if (sim.phase === 'event' && sim.activeEvent) {
      sim = resolveDecisionChoice(sim, 'event', sim.activeEvent.choices[0]);
      sim = continueAfterOutcome(sim);
    } else {
      sim = advanceWeekAfterEvents(sim);
    }
  }
}

assert(midSeasonVisited, 'Simulation must visit Week 8 Mid-Season Track Day');
assert(sim.week === 16 && sim.phase === 'raceday', 'Simulation must reach Week 16 Race Day');

const regScrut = evaluateScrutineering(sim);
const regResult = calculateCompetitionScores(sim, regScrut, 0.16, false, 72, false, 2);
assert(regResult.knockoutBonus === 36, '2 knockout wins should award +36 pts');
sim.regionalResult = regResult;

let worldSim = transitionToWorldFinals(sim);
safety = 0;
while (worldSim.week < 24 && safety < 60) {
  safety++;
  worldSim = executeWeeklyActions(worldSim, ['track_test', 'docs_pit']);
  while (worldSim.phase === 'milestone' || worldSim.phase === 'event') {
    if (worldSim.phase === 'milestone' && worldSim.activeMilestone) {
      worldSim = resolveDecisionChoice(worldSim, 'milestone', worldSim.activeMilestone.choices[0]);
      worldSim = continueAfterOutcome(worldSim);
    } else if (worldSim.phase === 'event' && worldSim.activeEvent) {
      worldSim = resolveDecisionChoice(worldSim, 'event', worldSim.activeEvent.choices[0]);
      worldSim = continueAfterOutcome(worldSim);
    } else {
      worldSim = advanceWeekAfterEvents(worldSim);
    }
  }
}

assert(worldSim.week === 24, 'World progression should reach Week 24');
const worldScrut = evaluateScrutineering(worldSim);
const worldResult = calculateCompetitionScores(worldSim, worldScrut, 0.15, false, 78, true, 2);
worldSim.worldResult = worldResult;
worldSim.phase = 'ending';
const ending = determineEnding(worldSim);
const unlockedAchs = evaluateNewAchievements(worldSim, []);
assert(unlockedAchs.length >= 2, 'Full run should unlock multiple achievements');

// 8. Interactive crew dialogue & cross-crew banter checks
const leoMember = CREW_CANDIDATES.find((c) => c.id === 'leo')!;
const hoMember = CREW_CANDIDATES.find((c) => c.id === 'ho')!;
const jayMember = CREW_CANDIDATES.find((c) => c.id === 'jay')!;
const ronMember = CREW_CANDIDATES.find((c) => c.id === 'ron')!;
const tungMember = CREW_CANDIDATES.find((c) => c.id === 'tung')!;

// Part reaction + coexisting pair banter (leo + ho are both in crewSix)
const partDlg = getCrewInteractiveDialogue(initial, leoMember, [], 'wing_t2');
assert(
  partDlg.mainText.includes('整流罩') || partDlg.mainText.includes('CFD'),
  `Expected Leo reaction to wing_t2, got: ${partDlg.mainText}`
);
assert(partDlg.contextTag?.includes('WG-204'), 'Part dialogue should include specCode contextTag');
assert(
  partDlg.partnerReply?.partnerName === hoMember.name,
  `Expected Ho partnerReply when Leo+Ho coexist, got ${partDlg.partnerReply?.partnerName}`
);

// Selected action reaction + doubled action tag
const actionDlg = getCrewInteractiveDialogue(initial, leoMember, ['aero_rd'], null);
assert(
  actionDlg.contextTag?.includes('專長'),
  `Expected specialist contextTag for Leo on aero_rd, got ${actionDlg.contextTag}`
);
assert(
  actionDlg.partnerReply?.partnerName === hoMember.name,
  'Action dialogue should trigger coexisting partner banter'
);
const doubledDlg = getCrewInteractiveDialogue(initial, leoMember, ['aero_rd', 'aero_rd'], null);
assert(
  doubledDlg.contextTag?.includes('雙輪'),
  `Expected doubled action contextTag, got ${doubledDlg.contextTag}`
);

// Coexisting ron + tung pair check
const ronTungState = { ...initial, crew: [ronMember, tungMember, leoMember] };
const ronDlg = getCrewInteractiveDialogue(ronTungState, ronMember, ['rest'], null);
assert(
  ronDlg.partnerReply?.partnerName === tungMember.name,
  `Expected Tung partnerReply when Ron+Tung coexist, got ${ronDlg.partnerReply?.partnerName}`
);

// Non-coexisting fallback (jay is NOT in crewSix; sze is NOT in crewSix; leo without ho)
const soloLeoState = { ...initial, crew: [leoMember, jayMember] };
const soloDlg = getCrewInteractiveDialogue(soloLeoState, leoMember, ['aero_rd'], 'sidepod_t2');
assert(
  soloDlg.partnerReply === undefined,
  'Non-coexisting pair must not emit partnerReply'
);

// Idle fallback matches getCrewBubbleText tone
const idleDlg = getCrewInteractiveDialogue(initial, leoMember, [], null);
assert(
  idleDlg.mainText === getCrewBubbleText(initial, leoMember),
  'Idle dialogue mainText must match getCrewBubbleText'
);

const underweightDlg = getCrewInteractiveDialogue(underweightState, leoMember, [], null);
assert(
  underweightDlg.mainText === getCrewBubbleText(underweightState, leoMember),
  'Underweight idle dialogue must match getCrewBubbleText'
);
assert(
  underweightDlg.contextTag === '低於 50.0g',
  `Expected underweight contextTag, got ${underweightDlg.contextTag}`
);

// 9. v5.0 Livery & Parametric CAD Tuning (including 46.0g floor symmetry)
assert(
  initial.livery.primaryColor === DEFAULT_LIVERY.primaryColor &&
    initial.livery.accentColor === DEFAULT_LIVERY.accentColor &&
    initial.livery.pattern === DEFAULT_LIVERY.pattern &&
    initial.livery.racingNumber === DEFAULT_LIVERY.racingNumber,
  'Initial state must initialize default livery'
);
assert(
  initial.tuning.noseLength === DEFAULT_TUNING.noseLength &&
    initial.tuning.wingAngle === DEFAULT_TUNING.wingAngle &&
    initial.tuning.ballastShift === DEFAULT_TUNING.ballastShift,
  'Initial state must initialize default tuning'
);
assert(
  updateCarLivery(initial, { racingNumber: '0' }).livery.racingNumber === '01',
  'racingNumber 0 must clamp to 01'
);
assert(
  updateCarLivery(initial, { racingNumber: '125' }).livery.racingNumber === '99',
  'racingNumber 125 must clamp to 99'
);
assert(
  updateCarLivery(initial, { racingNumber: '7' }).livery.racingNumber === '07',
  'racingNumber 7 must pad to 07'
);
assert(
  updateCarLivery(initial, { racingNumber: 'abc' }).livery.racingNumber === '11',
  'Invalid racingNumber must fall back to default 11'
);

let floorTuningState: GameState = {
  ...initial,
  carWeight: 47.0,
  baseCarWeight: undefined,
};
floorTuningState = updateCarTuning(floorTuningState, { ballastShift: -1.5 });
assert(
  floorTuningState.carWeight === 46.0 && floorTuningState.baseCarWeight === 47.0,
  `Expected 46.0g floor and 47.0g base, got ${floorTuningState.carWeight}/${floorTuningState.baseCarWeight}`
);
floorTuningState = updateCarTuning(floorTuningState, { ballastShift: 1.0 });
assert(
  floorTuningState.carWeight === 48.0,
  `Sliding ballast back up must not drift from 46.0g floor, expected 48.0g, got ${floorTuningState.carWeight}`
);
const clampedTuning = updateCarTuning(initial, {
  noseLength: 5,
  wingAngle: -9,
  ballastShift: 10,
});
assert(
  clampedTuning.tuning.noseLength === 2 &&
    clampedTuning.tuning.wingAngle === -2 &&
    clampedTuning.tuning.ballastShift === 2.5,
  'Tuning sliders must clamp strictly to [-2,2], [-2,2], [-1.5,2.5]'
);

const neutralTime = calculateTrackTime(garageState, 0.15, false).trackTime;
const aeroTunedState = updateCarTuning(garageState, {
  noseLength: 2,
  wingAngle: -1,
});
const aeroTunedTime = calculateTrackTime(aeroTunedState, 0.15, false).trackTime;
assert(
  aeroTunedTime < neutralTime,
  `Longer nose + trimmed wing must improve track time (${aeroTunedTime} vs ${neutralTime})`
);

const borderlineScrutState: GameState = {
  ...initial,
  selectedTalents: [],
  flags: [],
  stats: { ...initial.stats, compliance: 45 },
};
const borderlinePass = evaluateScrutineering(borderlineScrutState).find(
  (c) => c.id === 'exclusion'
);
const extremeNoseScrut = evaluateScrutineering(
  updateCarTuning(borderlineScrutState, { noseLength: 2 })
).find((c) => c.id === 'exclusion');
assert(
  borderlinePass?.status === 'PASS' && extremeNoseScrut?.status === 'WARN',
  'Aggressive +2 noseLength must tighten exclusion zone scrutineering margin'
);

// Regression: aero_rd + track_test + updateCarTuning ballastShift/baseCarWeight coherence
let weightCoherenceState: GameState = {
  ...initial,
  selectedTalents: [],
  flags: [],
  budget: 5000,
  stamina: 90,
  carWeight: 47.0,
  baseCarWeight: undefined,
};
weightCoherenceState = updateCarTuning(weightCoherenceState, { ballastShift: -1.5 });
assert(
  weightCoherenceState.carWeight === 46.0 && weightCoherenceState.baseCarWeight === 47.0,
  'Precondition: ballastShift -1.5 on 47.0g must clamp to 46.0g with base 47.0g'
);
const afterAeroRest = executeWeeklyActionsDetailed(weightCoherenceState, ['aero_rd', 'rest']);
assert(
  afterAeroRest.steps[0].intermediateState.carWeight <= 46.0,
  `aero_rd must never increase carWeight from 46.0g floor, got ${afterAeroRest.steps[0].intermediateState.carWeight}`
);
const afterResetBallast = updateCarTuning(afterAeroRest.nextState, { ballastShift: 0 });
assert(
  afterResetBallast.carWeight === 46.5 && afterResetBallast.baseCarWeight === 46.5,
  `Resetting ballastShift to 0 after aero_rd must yield 46.5g without upward drift, got ${afterResetBallast.carWeight}/${afterResetBallast.baseCarWeight}`
);
const afterTrackReset = executeWeeklyActionsDetailed(weightCoherenceState, ['aero_rd', 'track_test']);
assert(
  afterTrackReset.steps[0].intermediateState.carWeight <= 46.0 &&
    afterTrackReset.steps[1].intermediateState.carWeight === 50.5,
  'aero_rd must stay <= 46.0g and track_test must restore underweight car to 50.5g'
);
const trackBallastReset = updateCarTuning(afterTrackReset.nextState, { ballastShift: 0 });
assert(
  trackBallastReset.carWeight === 52.0 && trackBallastReset.baseCarWeight === 52.0,
  `Resetting ballastShift from -1.5 to 0 after 50.5g track_test must yield 52.0g, got ${trackBallastReset.carWeight}`
);

// 10. v5.0 Dual-Card Combos (all 10 order-independent + execution bonus)
assert(CARD_COMBOS.length === 10, `Expected 10 card combos, got ${CARD_COMBOS.length}`);
for (const combo of CARD_COMBOS) {
  const [a, b] = combo.actions;
  const fwd = findCardCombo([a, b]);
  const rev = findCardCombo([b, a]);
  assert(
    fwd?.id === combo.id && rev?.id === combo.id,
    `Combo ${combo.id} must match in both orders`
  );
}
assert(
  findCardCombo(['aero_rd', 'rest']) === null,
  'Non-combo pair must return null'
);
const comboReport = executeWeeklyActionsDetailed(initial, ['cnc_mfg', 'aero_rd']);
assert(
  comboReport.comboTriggered?.id === 'combo_rapid_proto',
  `Expected combo_rapid_proto, got ${comboReport.comboTriggered?.id}`
);
assert(
  comboReport.nextState.usedComboIds.includes('combo_rapid_proto'),
  'Triggered combo must be recorded in usedComboIds'
);

// 11. v5.0 Crew Bonds, 1-Free Weekly Reassignment, & Overdrives
assert(getCrewBondLevel(0) === 1, 'Bond 0 -> Lv.1');
assert(getCrewBondLevel(49) === 1, 'Bond 49 -> Lv.1');
assert(getCrewBondLevel(50) === 2, 'Bond 50 -> Lv.2');
assert(getCrewBondLevel(99) === 2, 'Bond 99 -> Lv.2');
assert(getCrewBondLevel(100) === 3, 'Bond 100 -> Lv.3');

const stationedLeo = {
  ...initial,
  weeklyStationedCrew: {
    aero_rd: ['leo'],
    cnc_mfg: ['ho'],
    track_test: ['him', 'marcus'],
    docs_pit: ['zoe'],
    sponsor: ['chloe'],
    rest: [],
  },
  crewBonds: { ...initial.crewBonds, leo: 0 },
};
const lv1Station = getStationBonusInfo(stationedLeo, 'aero_rd');
const lv2Station = getStationBonusInfo(
  { ...stationedLeo, crewBonds: { ...stationedLeo.crewBonds, leo: 50 } },
  'aero_rd'
);
assert(
  Math.abs(lv2Station.mult - (lv1Station.mult + 0.08)) < 1e-9,
  'Lv.2+ stationed crew member must add +0.08 to station mult'
);

// Reassign no-op if already at targetAction
const sameStationNoop = reassignCrewMember(stationedLeo, 'leo', 'aero_rd');
assert(
  sameStationNoop === stationedLeo && !sameStationNoop.weeklyReassignUsed,
  'Reassigning member to current station must be a no-op without consuming quota'
);
const reassigned = reassignCrewMember(stationedLeo, 'leo', 'cnc_mfg');
assert(
  reassigned.weeklyReassignUsed === true &&
    reassigned.weeklyStationedCrew.cnc_mfg.includes('leo') &&
    !reassigned.weeklyStationedCrew.aero_rd.includes('leo'),
  'First weekly reassign must move member and mark weeklyReassignUsed'
);
const secondReassignNoop = reassignCrewMember(reassigned, 'ho', 'rest');
assert(
  secondReassignNoop === reassigned,
  'Second weekly reassign in same week must be a no-op'
);
assert(
  advanceWeekAfterEvents(reassigned).weeklyReassignUsed === false,
  'advanceWeekAfterEvents must reset weeklyReassignUsed'
);
assert(
  finishMidSeasonRace(reassigned, true, 1.15).weeklyReassignUsed === false,
  'finishMidSeasonRace must reset weeklyReassignUsed'
);
assert(
  transitionToWorldFinals(reassigned).weeklyReassignUsed === false,
  'transitionToWorldFinals must reset weeklyReassignUsed'
);

// Bond gain clamping + level up reporting
const nearCapBonds = {
  ...stationedLeo,
  crewBonds: { ...stationedLeo.crewBonds, leo: 42, ho: 95 },
};
const bondExec = executeWeeklyActionsDetailed(nearCapBonds, ['aero_rd', 'cnc_mfg']);
assert(
  bondExec.nextState.crewBonds.leo === 61,
  `Expected Leo bond 42 + 16(specialist) + 3(combo bondAll) = 61, got ${bondExec.nextState.crewBonds.leo}`
);
assert(
  bondExec.nextState.crewBonds.ho === 100,
  `Expected Ho bond clamped at 100, got ${bondExec.nextState.crewBonds.ho}`
);
const leoBondDelta = bondExec.bondDeltas?.find((b) => b.crewId === 'leo');
const hoBondDelta = bondExec.bondDeltas?.find((b) => b.crewId === 'ho');
assert(
  leoBondDelta?.leveledUpTo === 2 && hoBondDelta?.leveledUpTo === 3,
  'bondDeltas must flag leveledUpTo 2 and 3 when crossing thresholds'
);

// Overdrive gating + Marcus reflex bonus
assert(
  Object.keys(CREW_OVERDRIVES).length === 10,
  'All 10 crew members must have Overdrive definitions'
);
const lowBondOverdriveNoop = triggerCrewOverdrive(initial, 'marcus');
assert(
  lowBondOverdriveNoop === initial,
  'Overdrive must not trigger below bond 100'
);
const readyMarcus: GameState = {
  ...garageState,
  selectedTalents: [],
  flags: [],
  crewBonds: { ...garageState.crewBonds, marcus: 100 },
};
const afterMarcusOverdrive = triggerCrewOverdrive(readyMarcus, 'marcus');
assert(
  afterMarcusOverdrive.crewOverdriveUsedIds.includes('marcus') &&
    afterMarcusOverdrive.flags.includes('marcus_overdrive_reflex') &&
    afterMarcusOverdrive.log[0]?.tag === 'OVERDRIVE',
  'Marcus overdrive at bond 100 must set flag, mark used, and log OVERDRIVE'
);
assert(
  triggerCrewOverdrive(afterMarcusOverdrive, 'marcus') === afterMarcusOverdrive,
  'Overdrive must only trigger once per crew member'
);
const baseReaction = calculateTrackTime(readyMarcus, 0.14, false).effectiveReaction;
const overdriveReaction = calculateTrackTime(
  afterMarcusOverdrive,
  0.14,
  false
).effectiveReaction;
assert(
  Math.abs(baseReaction - overdriveReaction - 0.012) < 1e-6,
  `Marcus overdrive must subtract 0.012s reaction time (${baseReaction} -> ${overdriveReaction})`
);

// 12. v5.0 Tiered Sponsor Contracts & Evaluation
assert(
  SPONSOR_CONTRACTS.length === 8,
  `Expected 8 sponsor contracts, got ${SPONSOR_CONTRACTS.length}`
);
let spState = {
  ...initial,
  week: 9,
  budget: 1000,
  stats: { ...initial.stats, presentation: 55, mfg: 25, aero: 45 },
};
assert(canSignSponsor(spState, 'sp_bronze_polyfoam').ok, 'Should allow signing first bronze sponsor');
spState = signSponsorContract(spState, 'sp_bronze_polyfoam');
assert(spState.budget === 1650, `Upfront bonus +650 expected, got ${spState.budget}`);
spState = signSponsorContract(spState, 'sp_bronze_caliper');
assert(spState.budget === 2350, `Second upfront bonus +700 expected, got ${spState.budget}`);
const thirdCheck = canSignSponsor(spState, 'sp_gold_ansys');
assert(!thirdCheck.ok, 'Must enforce max 2 simultaneous active sponsor contracts');

// Regression: midseason_win sponsor cannot be signed at week >= 8 or after midSeasonDone
assert(
  canSignSponsor(
    { ...initial, week: 7, midSeasonDone: false, stats: { ...initial.stats, presentation: 40 } },
    'sp_silver_trackday'
  ).ok === true,
  'sp_silver_trackday should be signable before week 8'
);
assert(
  canSignSponsor(
    { ...initial, week: 8, midSeasonDone: false, stats: { ...initial.stats, presentation: 40 } },
    'sp_silver_trackday'
  ).ok === false,
  'sp_silver_trackday must be rejected at week 8'
);
assert(
  canSignSponsor(
    { ...initial, week: 9, midSeasonDone: true, stats: { ...initial.stats, presentation: 40 } },
    'sp_silver_trackday'
  ).ok === false,
  'sp_silver_trackday must be rejected when midSeasonDone is true'
);

// Weekly completion (stat_min) & failure (weight_safe < 50.0g)
const spWeeklyEval = evaluateActiveSponsors(
  {
    ...spState,
    carWeight: 49.4,
    stats: { ...spState.stats, mfg: 36 },
  },
  'weekly'
);
assert(
  spWeeklyEval.events.some(
    (e) => e.contractId === 'sp_bronze_polyfoam' && e.status === 'completed' && e.cashDelta === 850
  ),
  'sp_bronze_polyfoam must complete early when mfg >= 34'
);
assert(
  spWeeklyEval.events.some(
    (e) => e.contractId === 'sp_bronze_caliper' && e.status === 'failed' && e.cashDelta === -350
  ),
  'sp_bronze_caliper must fail immediately when weight < 50.0g'
);
assert(
  spWeeklyEval.nextState.completedSponsorIds.includes('sp_bronze_polyfoam'),
  'Completed sponsor ID must be recorded'
);

// Raceday rank_max & season_end settlement
let spRaceState = {
  ...initial,
  week: 16,
  maxWeek: 16,
  budget: 2000,
  stats: { ...initial.stats, presentation: 55 },
};
spRaceState = signSponsorContract(spRaceState, 'sp_gold_harbour');
const passRankEval = evaluateActiveSponsors(spRaceState, 'raceday', {
  ...regResult,
  rank: 2,
});
assert(
  passRankEval.events.some(
    (e) => e.contractId === 'sp_gold_harbour' && e.status === 'completed' && e.cashDelta === 2800
  ),
  'sp_gold_harbour must complete on rank <= 3 raceday'
);
const failRankEval = evaluateActiveSponsors(spRaceState, 'raceday', {
  ...regResult,
  rank: 4,
  qualifiedForWorld: false,
});
assert(
  failRankEval.events.some(
    (e) => e.contractId === 'sp_gold_harbour' && e.status === 'failed' && e.cashDelta === -1000
  ),
  'sp_gold_harbour must fail on rank > 3 raceday'
);

let spSeasonEndState = {
  ...initial,
  week: 15,
  maxWeek: 16,
  budget: 1000,
  carWeight: 55.0,
  stats: { ...initial.stats, presentation: 55 },
};
spSeasonEndState = signSponsorContract(spSeasonEndState, 'sp_bronze_caliper');
const seasonEndEval = evaluateActiveSponsors(spSeasonEndState, 'season_end');
assert(
  seasonEndEval.events.some(
    (e) => e.contractId === 'sp_bronze_caliper' && e.status === 'completed'
  ),
  'season_end must settle active weight_safe contract even before deadlineWeek'
);

// 13. v5.0 Rival Standings & Competition Sync
const regStandingsW2 = getWeeklyRivalStandings({ ...initial, week: 2 }, 1.25);
const regStandingsW12 = getWeeklyRivalStandings({ ...initial, week: 12 }, 1.25);
assert(
  regStandingsW2.length === 5 && regStandingsW2.some((e) => e.isPlayer),
  'getWeeklyRivalStandings must return 4 rivals + 1 player'
);
const apexW2 = regStandingsW2.find((e) => e.id === 'reg_apex_hk')!;
const apexW12 = regStandingsW12.find((e) => e.id === 'reg_apex_hk')!;
assert(
  apexW12.estTime < apexW2.estTime && apexW12.estScore > apexW2.estScore,
  'Rival standing must progress faster & higher score in later weeks'
);
const worldStandingsW20 = getWeeklyRivalStandings({ ...initial, week: 20 }, 1.05);
assert(
  WORLD_RIVAL_DEFS.every((d) => worldStandingsW20.some((e) => e.id === d.id)),
  'Weeks 17-24 standings must use WORLD_RIVAL_DEFS'
);
for (const def of REGIONAL_RIVAL_DEFS) {
  assert(
    regResult.leaderboard.some((entry) => entry.teamName === def.name),
    `Regional leaderboard must include ${def.name}`
  );
}
for (const def of WORLD_RIVAL_DEFS) {
  assert(
    worldResult.leaderboard.some((entry) => entry.teamName === def.name),
    `World leaderboard must include ${def.name}`
  );
}
assert(
  regResult.leaderboard.length === 8 && worldResult.leaderboard.length === 8,
  'Both regional and world leaderboards must have 8 entries'
);

// 14. v5.0 Achievements (all 22)
assert(
  ACHIEVEMENTS.length === 22,
  `Expected 22 achievements, got ${ACHIEVEMENTS.length}`
);
assert(
  new Set(ACHIEVEMENTS.map((a) => a.id)).size === 22,
  'Achievement IDs must be unique'
);
const allAchState = {
  ...worldSim,
  mode: 'zero_budget' as const,
  budget: 9000,
  carVersion: 'V.3' as const,
  stats: { ...worldSim.stats, aero: 82 },
  livery: { ...DEFAULT_LIVERY, pattern: 'chevron' as const, racingNumber: '88' },
  tuning: { noseLength: 1, wingAngle: -1, ballastShift: 0.5 },
  usedComboIds: ['combo_rapid_proto', 'combo_cnc_cal', 'combo_cfd_bench', 'combo_pitch_loop'],
  crewOverdriveUsedIds: ['leo'],
  completedSponsorIds: ['sp_bronze_polyfoam', 'sp_silver_resin'],
  crewBonds: { leo: 60, ho: 70, chloe: 55, him: 10, zoe: 0, marcus: 0 },
  midSeasonWon: true,
  selectedTalents: [
    {
      id: 'cursed_test',
      name: 'Cursed',
      tier: 'cursed' as const,
      summary: 'Test',
      effectText: 'Test',
      effects: {},
    },
  ],
  flags: ['sponsor_story_done'],
  regionalResult: {
    ...regResult,
    rank: 1,
    qualifiedForWorld: true,
    combinedTime: 0.985,
    totalScore: 915,
    scrutineeringPenalty: 0,
    knockoutWins: 2,
    awards: ['Fastest Car 最速賽車獎'],
    scrutineering: [
      { id: 'weight', label: 'w', spec: '49.6', status: 'WARN' as const, penalty: 15, detail: 'd' },
    ],
  },
  worldResult: {
    ...worldResult,
    rank: 1,
  },
};
const allUnlocked = evaluateNewAchievements(allAchState, []);
assert(
  allUnlocked.length === 22,
  `Expected all 22 achievements unlockable, got ${allUnlocked.length}`
);

// 15. v5.0 Storage Pure Helpers (ActiveRunSave, MetaProgress v4.2 compat, Hall of Fame cap 8)
assert(parseActiveRunSave('not-json{{{') === null, 'Corrupt JSON must return null');
assert(
  parseActiveRunSave(JSON.stringify({ version: 4, savedAt: '2026-01-01', gameState: initial })) === null,
  'Wrong save version must return null'
);
assert(
  parseActiveRunSave(
    JSON.stringify({ version: 5, savedAt: '2026-01-01', gameState: { ...initial, phase: 'ending' } })
  ) === null,
  'Ending-phase save must be rejected'
);
const validSave = parseActiveRunSave(
  JSON.stringify({ version: 5, savedAt: '2026-12-25T00:00:00Z', gameState: initial })
);
assert(validSave !== null && validSave.gameState.teamName === initial.teamName, 'Valid v5 save must parse');

for (const missingKey of [
  'selectedTalents',
  'flags',
  'log',
  'weeklyStationedCrew',
  'challenges',
] as const) {
  const partialState = { ...initial } as Record<string, unknown>;
  delete partialState[missingKey];
  assert(
    parseActiveRunSave(
      JSON.stringify({ version: 5, savedAt: '2026-12-25T00:00:00Z', gameState: partialState })
    ) === null,
    `parseActiveRunSave must reject partial gameState missing ${missingKey}`
  );
}

const v42Meta = normalizeMetaProgress({
  unlockedAchievements: ['ach_v3_spec'],
  unlockedEndings: ['world_champion'],
  fastestRuns: [],
  totalRuns: 3,
});
assert(
  Array.isArray(v42Meta.hallOfFame) && v42Meta.hallOfFame.length === 0 && v42Meta.totalRuns === 3,
  'v4.2 MetaProgress without hallOfFame must normalize hallOfFame to []'
);

let hof: SavedCarBlueprint[] = [];
for (let i = 0; i < 10; i++) {
  const entry: SavedCarBlueprint = {
    id: `car_${i}`,
    teamName: `Team ${i}`,
    carVersion: 'V.3',
    equippedParts: initial.equippedParts,
    livery: initial.livery,
    tuning: initial.tuning,
    bestTime: 1.0 + i * 0.01,
    stage: 'world',
    aero: 75,
    mfg: 70,
    dateStr: '2026-12-25',
  };
  hof = appendHallOfFame(hof, entry);
}
assert(hof.length === 8, `Hall of Fame must cap at 8 entries, got ${hof.length}`);

console.log(
  `ALL CHECKS PASSED (${GAME_EVENTS.length} events, ${CREW_CANDIDATES.length} crew, ${ACHIEVEMENTS.length} achievements) | Regional=${regResult.totalScore} (P${regResult.rank}), World=${worldResult.totalScore} (P${worldResult.rank}), Ending="${ending.title}", Unlocked=${unlockedAchs.length} achievements`
);
