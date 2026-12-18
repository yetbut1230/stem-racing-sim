import { useState } from 'react';
import { ACHIEVEMENTS } from './data/achievements.ts';
import {
  continueAfterOutcome,
  createInitialState,
  determineEnding,
  evaluateNewAchievements,
  executeWeeklyActionsDetailed,
  finishMidSeasonRace,
  resolveDecisionChoice,
  transitionToWorldFinals,
  unlockAndEquipPart,
} from './engine/simulation.ts';
import { sound } from './engine/sound.ts';
import { loadMetaProgress, recordCompletedRun } from './engine/storage.ts';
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
  ChallengeFlags,
  CrewMember,
  DecisionChoice,
  DifficultyLevel,
  GameState,
  MetaProgress,
  RaceResult,
  RecordEntry,
  Stats,
  Talent,
  WeeklyActionId,
  WeeklyExecutionReport,
} from './types.ts';

export function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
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

  const handleToggleMute = () => {
    setMuted(sound.toggleMute());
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

  const handleConfirmWeek = () => {
    if (!gameState || selectedActions.length < 2) return;
    const report = executeWeeklyActionsDetailed(gameState, selectedActions);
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

    const updatedMeta = recordCompletedRun({
      endingId: ending.id,
      newAchievements: newAchs,
      records,
      countAsFinishedRun: true,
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
      const updated: GameState = { ...gameState, regionalResult: result };
      if (result.qualifiedForWorld) {
        setGameState(transitionToWorldFinals(updated));
      } else {
        finalizeToEnding(updated);
      }
      return;
    }

    finalizeToEnding({ ...gameState, worldResult: result });
  };

  const handleRestart = () => {
    sound.play('click');
    setGameState(null);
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
          <SetupScreen onStart={handleStartSeason} />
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
