import { CREW_CANDIDATES } from '../data/crew.ts';
import { GAME_EVENTS } from '../data/events.ts';
import {
  advanceWeekAfterEvents,
  calculateCompetitionScores,
  calculateTrackTime,
  checkChoiceRequirement,
  computeRiskChance,
  continueAfterOutcome,
  createInitialState,
  determineEnding,
  drawTalents,
  estimateTrackTime,
  evaluateNewAchievements,
  evaluateScrutineering,
  executeWeeklyActions,
  executeWeeklyActionsDetailed,
  finishMidSeasonRace,
  getCrewBubbleText,
  getCrewInteractiveDialogue,
  resolveDecisionChoice,
  transitionToWorldFinals,
  unlockAndEquipPart,
} from './simulation.ts';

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

console.log(
  `ALL CHECKS PASSED (${GAME_EVENTS.length} events, ${CREW_CANDIDATES.length} crew) // Regional=${regResult.totalScore} (P${regResult.rank}), World=${worldResult.totalScore} (P${worldResult.rank}), Ending="${ending.title}", Unlocked=${unlockedAchs.length} achievements`
);
