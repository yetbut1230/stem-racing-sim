import { useEffect, useState } from 'react';
import { ACHIEVEMENTS } from './data/achievements.ts';
import {
  continueAfterOutcome,
  createInitialState,
  determineEnding,
  estimateTrackTime,
  evaluateActiveSponsors,
  evaluateNewAchievements,
  executeWeeklyActionsDetailed,
  finishMidSeasonRace,
  reassignCrewMember,
  resolveDecisionChoice,
  signSponsorContract,
  transitionToWorldFinals,
  triggerCrewOverdrive,
  unlockAndEquipPart,
  updateCarLivery,
  updateCarTuning,
} from './engine/simulation.ts';
import { sound } from './engine/sound.ts';
import {
  clearActiveRun,
  loadActiveRun,
  loadMetaProgress,
  recordCompletedRun,
  saveActiveRun,
} from './engine/storage.ts';
import { SetupScreen } from './components/SetupScreen.tsx';
import { DashboardHeader } from './components/DashboardHeader.tsx';
import { WeeklyPhase } from './components/WeeklyPhase.tsx';
import { WeekExecutionPanel } from './components/WeekExecutionPanel.tsx';
import { MidSeasonRacePanel } from './components/MidSeasonRacePanel.tsx';
import { DecisionPanel } from './components/DecisionPanel.tsx';
import { RaceDayScreen } from './components/RaceDayScreen.tsx';
import { EndingScreen } from './components/EndingScreen.tsx';
import { TrophyWallModal } from './components/TrophyWallModal.tsx';
import { CheckeredEmblem, UiIcon } from './components/Graphics.tsx';
import type {
  ActiveRunSave,
  CarTuning,
  ChallengeFlags,
  CrewMember,
  DecisionChoice,
  DifficultyLevel,
  GameState,
  LiveryConfig,
  MetaProgress,
  RaceResult,
  RecordEntry,
  SavedCarBlueprint,
  Stats,
  Talent,
  WeeklyActionId,
  WeeklyExecutionReport,
} from './types.ts';

export function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [activeSave, setActiveSave] = useState<ActiveRunSave | null>(() =>
    loadActiveRun()
  );
  const [selectedActions, setSelectedActions] = useState<WeeklyActionId[]>([]);
  const [executionReport, setExecutionReport] =
    useState<WeeklyExecutionReport | null>(null);
  const [previewSnapshot, setPreviewSnapshot] = useState<Pick<
    GameState,
    'stats' | 'budget' | 'stamina' | 'carWeight'
  > | null>(null);
  const [headerFlashKey, setHeaderFlashKey] = useState(0);
  const [upgradeFlashKey, setUpgradeFlashKey] = useState(0);
  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [showTrophyWall, setShowTrophyWall] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());

  useEffect(() => {
    if (!gameState) return;
    if (gameState.phase === 'ending') {
      clearActiveRun();
      setActiveSave(null);
    } else if (gameState.phase !== 'setup') {
      saveActiveRun(gameState);
    }
  }, [gameState]);

  const handleToggleMute = () => {
    setMuted(sound.toggleMute());
  };

  const handleResumeSave = () => {
    if (!activeSave) return;
    sound.play('equip');
    setGameState(activeSave.gameState);
    setSelectedActions([]);
    setExecutionReport(null);
    setPreviewSnapshot(null);
    setHeaderFlashKey(0);
    setUpgradeFlashKey(0);
  };

  const handleDiscardSave = () => {
    sound.play('click');
    clearActiveRun();
    setActiveSave(null);
  };

  const handleStartSeason = (
    teamName: string,
    selectedTalents: Talent[],
    allocatedPoints: Stats,
    extraBudgetUnits: number,
    difficulty: DifficultyLevel,
    challenges: ChallengeFlags,
    selectedCrew: CrewMember[]
  ) => {
    clearActiveRun();
    setActiveSave(null);
    setGameState(
      createInitialState(
        teamName,
        selectedTalents,
        allocatedPoints,
        extraBudgetUnits,
        difficulty,
        challenges,
        selectedCrew
      )
    );
    setSelectedActions([]);
    setExecutionReport(null);
    setPreviewSnapshot(null);
    setHeaderFlashKey(0);
    setUpgradeFlashKey(0);
  };

  const handleToggleAction = (id: WeeklyActionId) => {
    setSelectedActions((prev) => {
      if (prev.length < 2) return [...prev, id];
      return [prev[1], id];
    });
  };

  const handleRemoveSlot = (slotIndex: number) => {
    setSelectedActions((prev) => prev.filter((_, idx) => idx !== slotIndex));
  };

  const handleEquipPart = (partId: string) => {
    if (!gameState) return;
    const next = unlockAndEquipPart(gameState, partId);
    if (next !== gameState) {
      sound.play('equip');
      setGameState(next);
      setHeaderFlashKey((k) => k + 1);
      setUpgradeFlashKey((k) => k + 1);
    }
  };

  const handleUpdateLivery = (patch: Partial<LiveryConfig>) => {
    if (!gameState) return;
    setGameState(updateCarLivery(gameState, patch));
  };

  const handleUpdateTuning = (patch: Partial<CarTuning>) => {
    if (!gameState) return;
    setGameState(updateCarTuning(gameState, patch));
  };

  const handleReassignCrew = (crewId: string, targetAction: WeeklyActionId) => {
    if (!gameState) return;
    const next = reassignCrewMember(gameState, crewId, targetAction);
    if (next !== gameState) {
      sound.play('click');
      setGameState(next);
    }
  };

  const handleTriggerOverdrive = (crewId: string) => {
    if (!gameState) return;
    const next = triggerCrewOverdrive(gameState, crewId);
    if (next !== gameState) {
      sound.play('bondUp');
      setGameState(next);
      setHeaderFlashKey((k) => k + 1);
    }
  };

  const handleSignSponsor = (contractId: string) => {
    if (!gameState) return;
    const next = signSponsorContract(gameState, contractId);
    if (next !== gameState) {
      sound.play('contract');
      setGameState(next);
      setHeaderFlashKey((k) => k + 1);
    }
  };

  const handleConfirmWeek = () => {
    if (!gameState || selectedActions.length < 2) return;
    const report = executeWeeklyActionsDetailed(gameState, selectedActions);
    if (report.comboTriggered) {
      sound.play('combo');
    }
    setExecutionReport(report);
    setPreviewSnapshot(null);
    setSelectedActions([]);
  };

  const handleStepReach = (stepIndex: number) => {
    if (!executionReport) return;
    const step = executionReport.steps[stepIndex];
    if (!step) return;
    setPreviewSnapshot(step.intermediateState);
    setHeaderFlashKey((k) => k + 1);
  };

  const handleExecutionComplete = () => {
    if (!executionReport) return;
    setGameState(executionReport.nextState);
    setExecutionReport(null);
    setPreviewSnapshot(null);
    setHeaderFlashKey((k) => k + 1);
  };

  const handleFinishMidSeason = (won: boolean, playerTime: number) => {
    if (!gameState) return;
    setGameState(finishMidSeasonRace(gameState, won, playerTime));
    setHeaderFlashKey((k) => k + 1);
  };

  const handleSelectDecision = (
    choice: DecisionChoice,
    forcedRollSuccess?: boolean
  ) => {
    if (!gameState) return;
    if (gameState.phase === 'milestone') {
      setGameState(
        resolveDecisionChoice(gameState, 'milestone', choice, forcedRollSuccess)
      );
    } else if (gameState.phase === 'event') {
      setGameState(
        resolveDecisionChoice(gameState, 'event', choice, forcedRollSuccess)
      );
    }
    setHeaderFlashKey((k) => k + 1);
  };

  const handleContinueDecision = () => {
    if (!gameState) return;
    setGameState(continueAfterOutcome(gameState));
  };

  const finalizeToEnding = (finalState: GameState) => {
    clearActiveRun();
    setActiveSave(null);

    const endedState: GameState = { ...finalState, phase: 'ending' };
    const ending = determineEnding(endedState);
    const newAchs = evaluateNewAchievements(
      endedState,
      meta.unlockedAchievements
    );
    const records: RecordEntry[] = [];
    const today = new Date().toISOString().slice(0, 10);
    const modeLabel = [
      endedState.difficulty,
      endedState.challenges.zeroBudget ? '零預算' : '',
      endedState.challenges.sub1s ? '破秒' : '',
    ]
      .filter(Boolean)
      .join('+');

    if (endedState.regionalResult) {
      records.push({
        teamName: endedState.teamName,
        time: endedState.regionalResult.combinedTime,
        stage: 'regional',
        carVersion: endedState.carVersion,
        mode: modeLabel,
        dateStr: today,
      });
    }
    if (endedState.worldResult) {
      records.push({
        teamName: endedState.teamName,
        time: endedState.worldResult.combinedTime,
        stage: 'world',
        carVersion: endedState.carVersion,
        mode: modeLabel,
        dateStr: today,
      });
    }

    const bestTime = endedState.worldResult
      ? Math.min(
          endedState.regionalResult?.combinedTime ?? 9.99,
          endedState.worldResult.combinedTime
        )
      : endedState.regionalResult?.combinedTime ?? estimateTrackTime(endedState);

    const carBlueprint: SavedCarBlueprint = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      teamName: endedState.teamName,
      carVersion: endedState.carVersion,
      equippedParts: { ...endedState.equippedParts },
      livery: { ...endedState.livery },
      tuning: { ...endedState.tuning },
      bestTime,
      stage: endedState.worldResult ? 'world' : 'regional',
      aero: endedState.stats.aero,
      mfg: endedState.stats.mfg,
      dateStr: today,
    };

    const updatedMeta = recordCompletedRun({
      endingId: ending.id,
      newAchievements: newAchs,
      records,
      countAsFinishedRun: true,
      carBlueprint,
    });
    setMeta(updatedMeta);
    setGameState({ ...endedState, newAchievements: newAchs });
    if (ending.tier === 'gold') {
      sound.play('fanfare');
    }
  };

  const handleFinishRaceDay = (result: RaceResult) => {
    if (!gameState) return;
    if (result.stage === 'regional') {
      let nextState: GameState = { ...gameState, regionalResult: result };
      nextState = evaluateActiveSponsors(nextState, 'raceday', result).nextState;
      if (result.qualifiedForWorld) {
        setGameState(transitionToWorldFinals(nextState));
      } else {
        nextState = evaluateActiveSponsors(nextState, 'season_end').nextState;
        finalizeToEnding(nextState);
      }
      return;
    }

    let nextState: GameState = { ...gameState, worldResult: result };
    nextState = evaluateActiveSponsors(nextState, 'raceday', result).nextState;
    nextState = evaluateActiveSponsors(nextState, 'season_end').nextState;
    finalizeToEnding(nextState);
  };

  const handleRestart = () => {
    sound.play('click');
    setGameState(null);
    setActiveSave(loadActiveRun());
    setSelectedActions([]);
    setExecutionReport(null);
    setPreviewSnapshot(null);
    setHeaderFlashKey(0);
    setUpgradeFlashKey(0);
  };

  const displayState: GameState | null =
    gameState && previewSnapshot
      ? { ...gameState, ...previewSnapshot }
      : gameState;

  return (
    <div className="app-shell">
      <header className="workshop-topbar">
        <div className="brand-left">
          <CheckeredEmblem size={30} />
          <div>
            <h1 className="brand-title">STEM Racing 模擬人生</h1>
            <span className="brand-sub">香港中學車隊手作工坊與賽季推演</span>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              sound.play('click');
              setShowTrophyWall(true);
            }}
          >
            <UiIcon name="trophy" size={15} />
            <span>
              工坊成就貼紙 ({meta.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            aria-label={muted ? '開啟音效' : '靜音'}
            onClick={handleToggleMute}
          >
            <UiIcon name={muted ? 'volume-off' : 'volume-on'} size={15} />
            <span>{muted ? '靜音' : '音效'}</span>
          </button>
        </div>
      </header>

      {!gameState && (
        <div key="phase-setup" className="phase-enter">
          <SetupScreen
            onStart={handleStartSeason}
            activeSave={activeSave}
            onResumeSave={handleResumeSave}
            onDiscardSave={handleDiscardSave}
          />
        </div>
      )}

      {displayState && displayState.phase !== 'ending' && (
        <DashboardHeader
          state={displayState}
          selectedActions={selectedActions}
          showStatsStrip={Boolean(executionReport) || displayState.phase !== 'weekly'}
          flashKey={headerFlashKey}
        />
      )}

      {gameState && executionReport && (
        <div key={`phase-exec-${executionReport.week}`} className="phase-enter">
          <WeekExecutionPanel
            report={executionReport}
            crew={gameState.crew}
            onStepReach={handleStepReach}
            onComplete={handleExecutionComplete}
          />
        </div>
      )}

      {gameState && !executionReport && gameState.phase === 'weekly' && (
        <div key="phase-weekly" className="phase-enter">
          <WeeklyPhase
            state={gameState}
            selectedActions={selectedActions}
            onToggleAction={handleToggleAction}
            onRemoveSlot={handleRemoveSlot}
            onClearActions={() => setSelectedActions([])}
            onConfirmWeek={handleConfirmWeek}
            onEquipPart={handleEquipPart}
            onUpdateLivery={handleUpdateLivery}
            onUpdateTuning={handleUpdateTuning}
            onReassignCrew={handleReassignCrew}
            onTriggerOverdrive={handleTriggerOverdrive}
            onSignSponsor={handleSignSponsor}
            upgradeFlashKey={upgradeFlashKey}
          />
        </div>
      )}

      {gameState && !executionReport && gameState.phase === 'midseason' && (
        <div key="phase-midseason" className="phase-enter">
          <MidSeasonRacePanel
            state={gameState}
            onFinish={handleFinishMidSeason}
          />
        </div>
      )}

      {gameState &&
        !executionReport &&
        gameState.phase === 'milestone' &&
        gameState.activeMilestone && (
          <div key={`phase-ms-${gameState.activeMilestone.id}`} className="phase-enter">
            <DecisionPanel
              state={gameState}
              id={gameState.activeMilestone.id}
              isMilestone
              code={gameState.activeMilestone.code}
              title={gameState.activeMilestone.title}
              description={gameState.activeMilestone.description}
              choices={gameState.activeMilestone.choices}
              pendingOutcome={gameState.pendingOutcome}
              onSelectChoice={handleSelectDecision}
              onContinue={handleContinueDecision}
            />
          </div>
        )}

      {gameState &&
        !executionReport &&
        gameState.phase === 'event' &&
        gameState.activeEvent && (
          <div key={`phase-ev-${gameState.week}-${gameState.activeEvent.id}`} className="phase-enter">
            <DecisionPanel
              state={gameState}
              id={gameState.activeEvent.id}
              isMilestone={false}
              code={`第 ${gameState.week} 週・${gameState.activeEvent.code}`}
              chainTag={gameState.activeEvent.chainTag}
              title={gameState.activeEvent.title}
              description={gameState.activeEvent.description}
              choices={gameState.activeEvent.choices}
              pendingOutcome={gameState.pendingOutcome}
              onSelectChoice={handleSelectDecision}
              onContinue={handleContinueDecision}
            />
          </div>
        )}

      {gameState && !executionReport && gameState.phase === 'raceday' && (
        <div key={`phase-race-${gameState.week}`} className="phase-enter">
          <RaceDayScreen
            key={`race-${gameState.week}`}
            state={gameState}
            onFinishRaceDay={handleFinishRaceDay}
          />
        </div>
      )}

      {gameState && !executionReport && gameState.phase === 'ending' && (
        <div key="phase-ending" className="phase-enter">
          <EndingScreen
            state={gameState}
            onRestart={handleRestart}
            onOpenTrophyWall={() => setShowTrophyWall(true)}
          />
        </div>
      )}

      {showTrophyWall && (
        <TrophyWallModal
          meta={meta}
          onClose={() => {
            sound.play('click');
            setShowTrophyWall(false);
          }}
        />
      )}
    </div>
  );
}
