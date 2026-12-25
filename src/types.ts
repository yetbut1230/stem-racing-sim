export type StatKey =
  | 'aero'
  | 'mfg'
  | 'compliance'
  | 'portfolio'
  | 'presentation';

export type Stats = Record<StatKey, number>;

export type TalentTier = 'common' | 'rare' | 'epic' | 'cursed';

export interface TalentEffect {
  stats?: Partial<Stats>;
  budget?: number;
  stamina?: number;
  carWeight?: number;
  aeroGainMult?: number;
  mfgGainMult?: number;
  docsGainMult?: number;
  sponsorGainMult?: number;
  cncCostMult?: number;
  reactionOffset?: number;
  scrutineeringBonus?: number;
  ignoreBurnout?: boolean;
  staminaCostDelta?: number;
}

export interface Talent {
  id: string;
  name: string;
  tier: TalentTier;
  summary: string;
  effectText: string;
  effects: TalentEffect;
}

export type WeeklyActionId =
  | 'aero_rd'
  | 'cnc_mfg'
  | 'track_test'
  | 'docs_pit'
  | 'sponsor'
  | 'rest';

export interface WeeklyActionDef {
  id: WeeklyActionId;
  code: string;
  name: string;
  subtitle: string;
  budgetCost: number;
  staminaDelta: number;
  effectHint: string;
}

export interface EffectDelta {
  stats?: Partial<Stats>;
  budget?: number;
  stamina?: number;
  carWeight?: number;
  setFlags?: string[];
}

export type DifficultyLevel = 'easy' | 'normal' | 'hard';

export interface ChallengeFlags {
  zeroBudget: boolean;
  sub1s: boolean;
}

export interface DifficultyDef {
  id: DifficultyLevel;
  badge: string;
  name: string;
  description: string;
  ruleHint: string;
}

export type ChallengeMode = 'standard' | 'zero_budget' | 'sub_1s';

export interface ChallengeModeDef {
  id: ChallengeMode;
  badge: string;
  name: string;
  description: string;
  modifierHint: string;
}

export type CrewMood = 'great' | 'good' | 'tired' | 'burnout';

export interface CrewEffect {
  stats?: Partial<Stats>;
  budget?: number;
  stamina?: number;
  aeroStationBonus?: number;
  aeroStaminaExtra?: number;
  cncCostMult?: number;
  sponsorGainMult?: number;
  docsExtraCost?: number;
  trackComplianceExtra?: number;
  aeroWeightTrimOffset?: number;
  docsGainMult?: number;
  reactionOffset?: number;
  trackAeroExtra?: number;
  trackExtraCost?: number;
  wheelCoatingPartCostMult?: number;
  allActionCostMult?: number;
  t3ReqExtra?: number;
  restStaminaExtra?: number;
  restPresExtra?: number;
  lowStaminaGainMult?: number;
  lowStaminaCompPenalty?: number;
}

export interface CrewMember {
  id: string;
  name: string;
  nickname: string;
  roleTitle: string;
  favAction: WeeklyActionId;
  accentColor: string;
  avatarStyle: {
    hair: 'spiky' | 'short' | 'bob' | 'ponytail' | 'curly' | 'cap';
    accessory: 'glasses' | 'goggles' | 'headset' | 'none';
  };
  proText: string;
  conText: string;
  quotes: {
    normal: string;
    busy: string;
    lowCash: string;
    underweight: string;
    tired: string;
  };
  effects: CrewEffect;
}

export type StationedCrewMap = Record<WeeklyActionId, string[]>;

export type PartSlot = 'wing' | 'sidepod' | 'wheels' | 'coating';

export interface CarPart {
  id: string;
  slot: PartSlot;
  tier: 1 | 2 | 3;
  name: string;
  specCode: string;
  summary: string;
  cost: number;
  reqStat?: { key: StatKey; min: number };
  aeroBonus: number;
  mfgBonus: number;
  complianceBonus: number;
  weightDelta: number;
  visualKey: string;
}

export type EquippedParts = Record<PartSlot, string>;

export interface ChoiceRequirement {
  stat?: { key: StatKey; min: number };
  talentId?: string;
  partTierMin?: { slot: PartSlot; tier: number };
  flag?: string;
  label: string;
}

export interface RiskCheck {
  stat: StatKey;
  baseChance: number;
  scale: number;
  successOutcome: string;
  successDelta: EffectDelta;
  failOutcome: string;
  failDelta: EffectDelta;
}

export interface DecisionChoice {
  id: string;
  label: string;
  hint: string;
  outcome: string;
  delta: EffectDelta;
  requirement?: ChoiceRequirement;
  riskCheck?: RiskCheck;
}

export interface Milestone {
  id: string;
  week: number;
  worldOnly?: boolean;
  title: string;
  code: string;
  description: string;
  choices: DecisionChoice[];
}

export interface GameEvent {
  id: string;
  code: string;
  title: string;
  description: string;
  minWeek: number;
  maxWeek: number;
  worldOnly?: boolean;
  requireFlags?: string[];
  excludeFlags?: string[];
  chainTag?: string;
  choices: DecisionChoice[];
}

export interface JudgeOption {
  id: string;
  label: string;
  scoreRatio: number; // 0 to 1
  commentary: string;
}

export interface JudgeQuestion {
  id: string;
  category: string;
  prompt: string;
  options: JudgeOption[];
}

export interface ScrutineeringCheck {
  id: string;
  label: string;
  spec: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  penalty: number;
  detail: string;
}

export interface CompetitorScore {
  teamName: string;
  isPlayer: boolean;
  trackTime: number;
  totalScore: number;
  trackScore: number;
  portfolioScore: number;
  enterpriseScore: number;
  verbalScore: number;
  penalty: number;
}

export interface KnockoutRoundResult {
  round: 1 | 2;
  opponentName: string;
  playerTime: number;
  opponentTime: number;
  won: boolean;
}

export interface RaceResult {
  stage: 'regional' | 'world';
  scrutineering: ScrutineeringCheck[];
  scrutineeringPenalty: number;
  debtPenalty: number;
  reactionTime: number;
  jumpStart: boolean;
  trackTime: number;
  combinedTime: number;
  knockoutWins?: number;
  knockoutBonus?: number;
  knockoutRounds?: KnockoutRoundResult[];
  qaScore: number;
  trackScore: number;
  portfolioScore: number;
  enterpriseScore: number;
  verbalScore: number;
  totalScore: number;
  rank: number;
  leaderboard: CompetitorScore[];
  awards: string[];
  qualifiedForWorld: boolean;
}

export interface EndingResult {
  id: string;
  badge: string;
  title: string;
  verdict: string;
  tier: 'gold' | 'silver' | 'bronze' | 'disaster';
}

export interface LogEntry {
  week: number;
  tag: string;
  text: string;
}

export interface ActionDeltaChip {
  label: string;
  tone: 'up' | 'down' | 'neutral';
}

export interface WeeklyExecutionStep {
  slot: 1 | 2;
  actionId: WeeklyActionId;
  actionName: string;
  crewRole: string;
  activityText: string;
  assignedCrewIds: string[];
  crewQuote: string;
  deltas: ActionDeltaChip[];
  burnedOut: boolean;
  intermediateState: Pick<GameState, 'stats' | 'budget' | 'stamina' | 'carWeight'>;
}

export type LiveryPattern = 'solid' | 'stripe' | 'chevron';

export interface LiveryConfig {
  primaryColor: string;
  accentColor: string;
  pattern: LiveryPattern;
  racingNumber: string; // '01'..'99'
}

export interface CarTuning {
  noseLength: number;   // -2.0 .. +2.0 (step 0.5, default 0)
  wingAngle: number;    // -2.0 .. +2.0 (step 0.5, default 0)
  ballastShift: number; // -1.5 .. +2.5 g (step 0.1, default 0)
}

export interface CardCombo {
  id: string;
  name: string;
  actions: [WeeklyActionId, WeeklyActionId]; // order-independent
  badgeText: string;
  description: string;
  bonus: {
    stats?: Partial<Stats>;
    budget?: number;
    stamina?: number;
    carWeight?: number;
    bondAll?: number;
  };
}

export interface CrewOverdriveDef {
  crewId: string;
  title: string;
  effectText: string;
  delta: EffectDelta;
}

export type SponsorTier = 'bronze' | 'silver' | 'gold' | 'factory';

export interface SponsorGoal {
  type: 'stat_min' | 'car_version' | 'weight_safe' | 'rank_max' | 'midseason_win';
  statKey?: StatKey;
  minVal?: number;
  minVersion?: 'V.2' | 'V.3';
  maxRank?: number; // used exclusively when type === 'rank_max' (e.g., 3 or 1)
  label: string;
}

export interface SponsorContractDef {
  id: string;
  name: string;
  shortCode: string; // 3-7 chars for 3D sidepod decal & UI badge
  tier: SponsorTier;
  decalColor: string;
  minPresentation: number;
  minWeek: number;
  upfrontBonus: number;
  completionPayout: number;
  failurePenalty: number;
  durationWeeks: number;
  goal: SponsorGoal;
  summary: string;
}

export interface ActiveSponsorContract {
  contractId: string;
  signedWeek: number;
  deadlineWeek: number;
  status: 'active' | 'completed' | 'failed';
}

export interface RivalTeamDef {
  id: string;
  name: string;
  region: 'regional' | 'world';
  baseScore: number;
  weeklyScoreGain: number;
  baseTime: number;
  weeklyTimeGain: number;
  signatureTech: string;
  paddockNotes: string[];
}

export interface RivalStandingEntry {
  id: string;
  name: string;
  isPlayer: boolean;
  estTime: number;
  estScore: number;
  gapSec: number; // playerEstTime - rivalEstTime (negative means player is faster)
  signatureTech: string;
  headline: string;
}

export interface SavedCarBlueprint {
  id: string;
  teamName: string;
  carVersion: 'V.1' | 'V.2' | 'V.3';
  equippedParts: EquippedParts;
  livery: LiveryConfig;
  tuning: CarTuning;
  bestTime: number;
  stage: 'regional' | 'world';
  aero: number;
  mfg: number;
  dateStr: string;
}

export interface ActiveRunSave {
  version: 5;
  savedAt: string;
  gameState: GameState;
}

export interface WeeklyExecutionReport {
  week: number;
  steps: WeeklyExecutionStep[];
  nextState: GameState;
  nextLabel: string;
  comboTriggered?: CardCombo | null;
  bondDeltas?: Array<{
    crewId: string;
    crewName: string;
    delta: number;
    newBond: number;
    leveledUpTo?: 2 | 3;
  }>;
  sponsorEvents?: Array<{
    contractId: string;
    name: string;
    status: 'completed' | 'failed';
    cashDelta: number;
  }>;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  iconKey: string;
  tier: 'gold' | 'blue' | 'red' | 'teal';
}

export interface RecordEntry {
  teamName: string;
  time: number;
  stage: 'regional' | 'world';
  carVersion: string;
  mode: string;
  dateStr: string;
}

export interface MetaProgress {
  unlockedAchievements: string[];
  unlockedEndings: string[];
  fastestRuns: RecordEntry[];
  totalRuns: number;
  hallOfFame?: SavedCarBlueprint[];
}

export type GamePhase =
  | 'setup'
  | 'weekly'
  | 'midseason'
  | 'milestone'
  | 'event'
  | 'raceday'
  | 'ending';

export interface GameState {
  teamName: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  challenges: ChallengeFlags;
  crew: CrewMember[];
  weeklyStationedCrew: StationedCrewMap;
  week: number;
  maxWeek: number;
  phase: GamePhase;
  stats: Stats;
  budget: number;
  stamina: number;
  carWeight: number;
  baseCarWeight?: number;
  equippedParts: EquippedParts;
  unlockedPartIds: string[];
  carVersion: 'V.1' | 'V.2' | 'V.3';
  livery: LiveryConfig;
  tuning: CarTuning;
  crewBonds: Record<string, number>;
  crewOverdriveUsedIds: string[];
  weeklyReassignUsed: boolean;
  activeSponsors: ActiveSponsorContract[];
  completedSponsorIds: string[];
  usedComboIds: string[];
  midSeasonDone: boolean;
  midSeasonWon: boolean;
  selectedTalents: Talent[];
  apRemaining: number;
  selectedActions: WeeklyActionId[];
  seenEventIds: string[];
  resolvedMilestones: number[];
  milestoneChoices: Record<number, string>;
  activeMilestone: Milestone | null;
  activeEvent: GameEvent | null;
  pendingOutcome: {
    source: 'milestone' | 'event';
    title: string;
    chosenLabel: string;
    outcomeText: string;
    appliedDeltaText: string;
    riskStatus?: 'success' | 'fail';
  } | null;
  flags: string[];
  log: LogEntry[];
  regionalResult: RaceResult | null;
  worldResult: RaceResult | null;
  newAchievements?: string[];
}
