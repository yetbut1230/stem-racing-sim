import { useEffect, useRef, useState } from 'react';
import { CAR_PARTS } from '../data/parts.ts';
import { SPONSOR_CONTRACTS } from '../data/sponsors.ts';
import {
  canUnlockPart,
  estimateTrackTime,
  findCardCombo,
  getActionCost,
  getCrewMood,
  getStationBonusInfo,
  STAT_LABELS,
  WEEKLY_ACTIONS,
} from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import { CrewStudioStrip } from './CrewStudioStrip.tsx';
import {
  ActionIcon,
  CarProfileGraphic,
  CrewAvatarGraphic,
  RadarChartGraphic,
  StatIcon,
  UiIcon,
} from './Graphics.tsx';
import { GaragePanel } from './GaragePanel.tsx';
import { SponsorsRivalsPanel } from './SponsorsRivalsPanel.tsx';
import { StudioCustomPanel } from './StudioCustomPanel.tsx';
import type {
  CarTuning,
  GameState,
  LiveryConfig,
  PartSlot,
  StatKey,
  Stats,
  WeeklyActionId,
} from '../types.ts';

interface WeeklyPhaseProps {
  state: GameState;
  selectedActions: WeeklyActionId[];
  onToggleAction: (id: WeeklyActionId) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onClearActions: () => void;
  onConfirmWeek: () => void;
  onEquipPart: (partId: string) => void;
  onUpdateLivery: (patch: Partial<LiveryConfig>) => void;
  onUpdateTuning: (patch: Partial<CarTuning>) => void;
  onReassignCrew: (crewId: string, targetAction: WeeklyActionId) => void;
  onTriggerOverdrive: (crewId: string) => void;
  onSignSponsor: (contractId: string) => void;
  upgradeFlashKey?: number;
}

type MatTab = 'bench' | 'garage' | 'studio' | 'sponsors' | 'log';

interface FlyingGhost {
  id: number;
  actionId: WeeklyActionId;
  actionName: string;
  accent: string;
  from: { left: number; top: number; width: number; height: number };
  dx: number;
  dy: number;
  reverse: boolean;
}

const STAT_KEYS: StatKey[] = [
  'aero',
  'mfg',
  'compliance',
  'portfolio',
  'presentation',
];

const STAT_BAR_COLORS: Record<StatKey, string> = {
  aero: '#0284c7',
  mfg: '#d97706',
  compliance: '#059669',
  portfolio: '#4f46e5',
  presentation: '#dc2626',
};

const ACTION_ACCENTS: Record<WeeklyActionId, string> = {
  aero_rd: '#0284c7',
  cnc_mfg: '#d97706',
  track_test: '#059669',
  docs_pit: '#4f46e5',
  sponsor: '#0d9488',
  rest: '#64748b',
};

const FAN_ANGLES = [-3.5, -1.8, -0.6, 0.6, 1.8, 3.5];
const FAN_OFFSETS = [7, 2, 0, 0, 2, 7];

const PART_SLOT_SPECIALISTS: Record<PartSlot, string[]> = {
  wing: ['leo', 'him', 'zoe'],
  sidepod: ['leo', 'ho', 'tung'],
  wheels: ['jay', 'ho', 'marcus'],
  coating: ['him', 'sze', 'jay', 'chloe'],
};

const ACTION_PREVIEW_DELTAS: Record<
  WeeklyActionId,
  Partial<Record<StatKey, string>>
> = {
  aero_rd: { aero: '+7' },
  cnc_mfg: { mfg: '+7', compliance: '+3' },
  track_test: { compliance: '+6', mfg: '+3', aero: '+2' },
  docs_pit: { portfolio: '+7', presentation: '+6' },
  sponsor: { presentation: '+2' },
  rest: { compliance: '+1' },
};

interface GaugeFloatDelta {
  key: number;
  label: string;
  positive: boolean;
}

function getLogClass(tag: string): string {
  if (tag.includes('MILESTONE')) return 'log-milestone';
  if (tag.includes('EVENT')) return 'log-event';
  if (tag.includes('RACE') || tag.includes('MIDSEASON')) return 'log-race';
  if (tag.includes('WORLD') || tag.includes('GARAGE') || tag.includes('OVERDRIVE')) {
    return 'log-world';
  }
  return 'log-action';
}

function getLogTagLabel(tag: string): string {
  if (tag.includes('GARAGE')) return '車庫升級';
  if (tag.includes('INIT')) return '車隊立項';
  if (tag.includes('WORLD')) return '晉級世界賽';
  if (tag.includes('MIDSEASON')) return '校際測速';
  if (tag.includes('RACE')) return '正式決賽';
  if (tag.includes('MILESTONE')) return '工程節點';
  if (tag.includes('EVENT')) return '突發狀況';
  if (tag.includes('COMBO')) return '雙卡連招';
  if (tag.includes('OVERDRIVE')) return '王牌覺醒';
  if (tag.includes('SPONSOR')) return '贊助合約';
  if (tag.includes('CREW')) return '隊員調派';
  return '工坊排程';
}

function FlyingCardOverlay({
  ghost,
  onDone,
}: {
  ghost: FlyingGhost;
  onDone: (id: number) => void;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const el = elRef.current;
    if (!el || typeof el.animate !== 'function') {
      onDoneRef.current(ghost.id);
      return;
    }

    const anim = el.animate(
      ghost.reverse
        ? [
            {
              transform: 'translate(0px, 0px) scale(0.55) rotate(3deg)',
              opacity: 0.92,
            },
            {
              transform: `translate(${ghost.dx * 0.5}px, ${ghost.dy * 0.5 - 32}px) scale(0.86) rotate(-2deg)`,
              opacity: 1,
            },
            {
              transform: `translate(${ghost.dx}px, ${ghost.dy}px) scale(1) rotate(0deg)`,
              opacity: 0.25,
            },
          ]
        : [
            {
              transform: 'translate(0px, 0px) scale(1) rotate(0deg)',
              opacity: 1,
            },
            {
              transform: `translate(${ghost.dx * 0.48}px, ${ghost.dy * 0.48 - 44}px) scale(0.86) rotate(-5deg)`,
              opacity: 1,
            },
            {
              transform: `translate(${ghost.dx}px, ${ghost.dy}px) scale(0.46) rotate(2deg)`,
              opacity: 0.15,
            },
          ],
      {
        duration: ghost.reverse ? 250 : 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      }
    );

    anim.onfinish = () => onDoneRef.current(ghost.id);
    return () => anim.cancel();
  }, [ghost]);

  return (
    <div
      ref={elRef}
      className="flying-card-ghost"
      aria-hidden="true"
      style={{
        left: ghost.from.left,
        top: ghost.from.top,
        width: ghost.from.width,
        height: ghost.from.height,
        borderColor: ghost.accent,
      }}
    >
      <div className="playing-card-inner" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <span className="card-emblem-circle" style={{ borderColor: ghost.accent }}>
          <ActionIcon actionId={ghost.actionId} size={18} />
        </span>
        <div className="playing-card-title">{ghost.actionName}</div>
      </div>
    </div>
  );
}

export function WeeklyPhase({
  state,
  selectedActions,
  onToggleAction,
  onRemoveSlot,
  onClearActions,
  onConfirmWeek,
  onEquipPart,
  onUpdateLivery,
  onUpdateTuning,
  onReassignCrew,
  onTriggerOverdrive,
  onSignSponsor,
  upgradeFlashKey = 0,
}: WeeklyPhaseProps) {
  const [matTab, setMatTab] = useState<MatTab>('bench');
  const [activeCrewIdx, setActiveCrewIdx] = useState(0);
  const [lastEquippedPartId, setLastEquippedPartId] = useState<string | null>(null);
  const [gaugeDeltas, setGaugeDeltas] = useState<Partial<Record<StatKey, GaugeFloatDelta>>>({});
  const [weightDeltaFloat, setWeightDeltaFloat] = useState<GaugeFloatDelta | null>(null);
  const [ghosts, setGhosts] = useState<FlyingGhost[]>([]);
  const [landedSlot, setLandedSlot] = useState<{ idx: number; key: number } | null>(null);
  const [caughtCard, setCaughtCard] = useState<{ id: WeeklyActionId; key: number } | null>(null);

  const cardRefs = useRef<Partial<Record<WeeklyActionId, HTMLButtonElement | null>>>({});
  const slotRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const prevStatsRef = useRef<Stats>(state.stats);
  const prevWeightRef = useRef<number>(state.carWeight);
  const deltaSeqRef = useRef(0);
  const ghostSeqRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const pushGaugeDeltas = (entries: Partial<Record<StatKey, { label: string; positive: boolean }>>) => {
    const keys = Object.keys(entries) as StatKey[];
    if (keys.length === 0) return;
    const seq = ++deltaSeqRef.current;
    setGaugeDeltas((prev) => {
      const next = { ...prev };
      for (const k of keys) {
        const entry = entries[k];
        if (entry) next[k] = { key: seq, ...entry };
      }
      return next;
    });
    const t = window.setTimeout(() => {
      setGaugeDeltas((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const k of keys) {
          if (next[k]?.key === seq) {
            delete next[k];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1250);
    timersRef.current.push(t);
  };

  useEffect(() => {
    const prevStats = prevStatsRef.current;
    const changes: Partial<Record<StatKey, { label: string; positive: boolean }>> = {};
    for (const k of STAT_KEYS) {
      const diff = state.stats[k] - prevStats[k];
      if (diff !== 0) {
        changes[k] = {
          label: diff > 0 ? `+${diff}` : `${diff}`,
          positive: diff > 0,
        };
      }
    }
    prevStatsRef.current = state.stats;
    if (Object.keys(changes).length > 0) {
      pushGaugeDeltas(changes);
    }

    const wDiff = Math.round((state.carWeight - prevWeightRef.current) * 10) / 10;
    prevWeightRef.current = state.carWeight;
    if (wDiff !== 0) {
      const seq = ++deltaSeqRef.current;
      setWeightDeltaFloat({
        key: seq,
        label: `${wDiff > 0 ? '+' : ''}${wDiff.toFixed(1)}g`,
        positive: state.carWeight >= 50.0,
      });
      const t = window.setTimeout(() => {
        setWeightDeltaFloat((cur) => (cur?.key === seq ? null : cur));
      }, 1350);
      timersRef.current.push(t);
    }
  }, [state.stats, state.carWeight]);

  useEffect(() => {
    setLastEquippedPartId(null);
  }, [state.week]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
      timersRef.current = [];
    };
  }, []);

  const handleEquipPartAndFocus = (partId: string) => {
    const part = CAR_PARTS.find((p) => p.id === partId);
    setLastEquippedPartId(partId);
    if (part && state.crew.length > 0) {
      const prefs = PART_SLOT_SPECIALISTS[part.slot];
      const matchIdx = prefs
        .map((id) => state.crew.findIndex((c) => c.id === id))
        .find((idx) => idx >= 0);
      if (matchIdx !== undefined && matchIdx >= 0) {
        setActiveCrewIdx(matchIdx);
      }
    }
    onEquipPart(partId);
  };

  const spawnGhost = (
    actionId: WeeklyActionId,
    fromEl: HTMLElement | null,
    toEl: HTMLElement | null,
    reverse: boolean
  ) => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !fromEl || !toEl) return;

    const act = WEEKLY_ACTIONS.find((a) => a.id === actionId);
    if (!act) return;

    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();
    const dx =
      toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
    const dy =
      toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);

    const id = ++ghostSeqRef.current;
    setGhosts((prev) => [
      ...prev,
      {
        id,
        actionId,
        actionName: act.name,
        accent: ACTION_ACCENTS[actionId],
        from: {
          left: fromRect.left,
          top: fromRect.top,
          width: fromRect.width,
          height: fromRect.height,
        },
        dx,
        dy,
        reverse,
      },
    ]);
  };

  const handlePlayAction = (actId: WeeklyActionId) => {
    const targetSlotIdx = selectedActions.length < 2 ? selectedActions.length : 1;
    sound.play('flip');
    spawnGhost(
      actId,
      cardRefs.current[actId] ?? null,
      slotRefs.current[targetSlotIdx] ?? null,
      false
    );
    const preview = ACTION_PREVIEW_DELTAS[actId];
    const previewEntries: Partial<Record<StatKey, { label: string; positive: boolean }>> = {};
    for (const [k, label] of Object.entries(preview) as [StatKey, string][]) {
      previewEntries[k] = { label: `${label} 預估`, positive: true };
    }
    setLastEquippedPartId(null);
    pushGaugeDeltas(previewEntries);
    onToggleAction(actId);

    const t = window.setTimeout(() => {
      setLandedSlot((prev) => ({
        idx: targetSlotIdx,
        key: (prev?.key ?? 0) + 1,
      }));
    }, 180);
    timersRef.current.push(t);
  };

  const handleReturnSlot = (slotIdx: number) => {
    const actId = selectedActions[slotIdx];
    sound.play('returnCard');
    if (actId) {
      spawnGhost(
        actId,
        slotRefs.current[slotIdx] ?? null,
        cardRefs.current[actId] ?? null,
        true
      );
      const t = window.setTimeout(() => {
        setCaughtCard((prev) => ({ id: actId, key: (prev?.key ?? 0) + 1 }));
      }, 150);
      timersRef.current.push(t);
    }
    onRemoveSlot(slotIdx);
  };

  const slotLabelsMap: Partial<Record<WeeklyActionId, string>> = {};
  selectedActions.forEach((id, idx) => {
    const label = idx === 0 ? '時段 I' : '時段 II';
    slotLabelsMap[id] = slotLabelsMap[id] ? '時段 I 與 II' : label;
  });

  const isReady = selectedActions.length === 2;
  const activeCombo = findCardCombo(selectedActions);
  const activeSponsorDecals = (state.activeSponsors ?? [])
    .filter((s) => s.status === 'active')
    .map((s) => SPONSOR_CONTRACTS.find((c) => c.id === s.contractId)?.shortCode)
    .filter((code): code is string => Boolean(code));
  const activeSponsorCount = activeSponsorDecals.length;

  const estTime = estimateTrackTime(state);
  const avgStat =
    Math.round(
      (STAT_KEYS.reduce((s, k) => s + state.stats[k], 0) / STAT_KEYS.length) * 10
    ) / 10;

  const readyPartsCount = CAR_PARTS.filter(
    (p) => !state.unlockedPartIds.includes(p.id) && canUnlockPart(state, p).ok
  ).length;

  return (
    <div>
      {ghosts.map((g) => (
        <FlyingCardOverlay
          key={g.id}
          ghost={g}
          onDone={(doneId) =>
            setGhosts((prev) => prev.filter((item) => item.id !== doneId))
          }
        />
      ))}

      {/* CENTER WORKBENCH: GREEN CUTTING MAT + WOODEN WORK CLIPBOARD */}
      <div className="workbench-layout">
        <section className="cutting-mat-stage" aria-label="車房切割墊工作檯">
          <div className="mat-stage-header">
            <div className="mat-folder-tabs" role="tablist" aria-label="工作檯分頁">
              <button
                type="button"
                role="tab"
                aria-selected={matTab === 'bench'}
                className={`mat-tab-btn ${matTab === 'bench' ? 'active' : ''}`}
                onClick={() => {
                  sound.play('click');
                  setMatTab('bench');
                }}
              >
                <UiIcon name="spark" size={14} />
                <span>工坊展台</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={matTab === 'garage'}
                className={`mat-tab-btn ${matTab === 'garage' ? 'active' : ''}`}
                onClick={() => {
                  sound.play('click');
                  setMatTab('garage');
                }}
              >
                <UiIcon name="wrench" size={14} />
                <span>車庫藍圖（{state.carVersion}）</span>
                {readyPartsCount > 0 && (
                  <span className="tab-alert-dot">{readyPartsCount}</span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={matTab === 'studio'}
                className={`mat-tab-btn ${matTab === 'studio' ? 'active' : ''}`}
                onClick={() => {
                  sound.play('click');
                  setMatTab('studio');
                }}
              >
                <UiIcon name="star" size={14} />
                <span>塗裝調校</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={matTab === 'sponsors'}
                className={`mat-tab-btn ${matTab === 'sponsors' ? 'active' : ''}`}
                onClick={() => {
                  sound.play('click');
                  setMatTab('sponsors');
                }}
              >
                <UiIcon name="trophy" size={14} />
                <span>贊助宿敵</span>
                {activeSponsorCount > 0 && (
                  <span className="tab-alert-dot">{activeSponsorCount}/2</span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={matTab === 'log'}
                className={`mat-tab-btn ${matTab === 'log' ? 'active' : ''}`}
                onClick={() => {
                  sound.play('click');
                  setMatTab('log');
                }}
              >
                <UiIcon name="notebook" size={14} />
                <span>日誌（{state.log.length}）</span>
              </button>
            </div>

            <span className="mat-week-pill tabular">
              第 {state.week} 週
            </span>
          </div>

          <div key={matTab} className="stage-tab-view">
            {matTab === 'bench' && (
              <>
                <div className="mat-main-grid" style={{ marginBottom: 14 }}>
                  <div
                    key={`bench-${upgradeFlashKey}`}
                    className={`mat-car-bench ${upgradeFlashKey > 0 ? 'stage-upgrade-flash' : ''}`}
                  >
                    <div className="sticky-spec-note tabular" style={{ position: 'relative' }}>
                      <span>{state.carVersion} 現役車體</span>
                      <span>
                        實車 {state.carWeight.toFixed(1)} g
                        {weightDeltaFloat && (
                          <span
                            key={weightDeltaFloat.key}
                            className="gauge-delta-float"
                            style={{
                              color: weightDeltaFloat.positive
                                ? 'var(--ok)'
                                : 'var(--danger)',
                              marginLeft: 4,
                            }}
                          >
                            {weightDeltaFloat.label}
                          </span>
                        )}
                      </span>
                      <span>
                        預估{' '}
                        <AnimatedNumber
                          value={estTime}
                          format={(v) => `${v.toFixed(3)} 秒`}
                        />
                      </span>
                    </div>
                    <CarProfileGraphic
                      aero={state.stats.aero}
                      mfg={state.stats.mfg}
                      carWeight={state.carWeight}
                      flags={state.flags}
                      equippedParts={state.equippedParts}
                      carVersion={state.carVersion}
                      upgradeKey={upgradeFlashKey}
                      livery={state.livery}
                      tuning={state.tuning}
                      sponsorDecals={activeSponsorDecals}
                    />
                    <div className="mat-ruler-ticks" aria-hidden="true" />
                  </div>

                  <div className="workshop-gauges-card">
                    <div className="gauges-card-head">
                      <span>設計與製造進度尺</span>
                      <span className="tabular" style={{ fontSize: 12, color: 'var(--mat-green)' }}>
                        五維均值 {avgStat}
                      </span>
                    </div>
                    {STAT_KEYS.map((key) => {
                      const delta = gaugeDeltas[key];
                      return (
                        <div key={key} className="gauge-row" style={{ position: 'relative' }}>
                          <span className="metric-label-icon">
                            <StatIcon stat={key} size={13} />
                            <span>{STAT_LABELS[key]}</span>
                          </span>
                          <div className="gauge-track">
                            <div
                              className="gauge-fill"
                              style={{
                                width: `${Math.min(100, state.stats[key])}%`,
                                background: STAT_BAR_COLORS[key],
                              }}
                            />
                          </div>
                          <span className="tabular" style={{ textAlign: 'right', position: 'relative' }}>
                            {state.stats[key]}
                            {delta && (
                              <span
                                key={delta.key}
                                className="gauge-delta-float"
                                style={{
                                  color: delta.positive ? 'var(--ok)' : 'var(--danger)',
                                }}
                              >
                                {delta.label}
                              </span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 2 }}>
                      <RadarChartGraphic stats={state.stats} size={114} />
                    </div>
                  </div>
                </div>

                <CrewStudioStrip
                  state={state}
                  selectedActions={selectedActions}
                  lastEquippedPartId={lastEquippedPartId}
                  activeIdx={activeCrewIdx}
                  onSelectIdx={setActiveCrewIdx}
                  onReassignCrew={onReassignCrew}
                  onTriggerOverdrive={onTriggerOverdrive}
                />
              </>
            )}

            {matTab === 'garage' && (
              <GaragePanel state={state} onEquipPart={handleEquipPartAndFocus} />
            )}

            {matTab === 'studio' && (
              <StudioCustomPanel
                state={state}
                onUpdateLivery={onUpdateLivery}
                onUpdateTuning={onUpdateTuning}
              />
            )}

            {matTab === 'sponsors' && (
              <SponsorsRivalsPanel
                state={state}
                onSignSponsor={onSignSponsor}
              />
            )}

            {matTab === 'log' && (
              <div className="notebook-log-sheet">
                <div className="section-header">
                  <h2 className="section-title">車隊工坊筆記本與工程線索</h2>
                  <span className="section-tag">共 {state.log.length} 條紀錄</span>
                </div>
                {state.flags.length > 0 && (
                  <div style={{ marginBottom: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {state.flags.map((fl) => (
                      <span key={fl} className="tag tag-rare">
                        標記：{fl}
                      </span>
                    ))}
                  </div>
                )}
                <div className="log-list">
                  {state.log.map((entry, idx) => (
                    <div
                      key={`${entry.week}-${idx}`}
                      className={`log-item ${getLogClass(entry.tag)}`}
                    >
                      <div className="log-meta tabular">
                        <span>第 {entry.week} 週</span>
                        <span>{getLogTagLabel(entry.tag)}</span>
                      </div>
                      <div>{entry.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT WOODEN WORK CLIPBOARD (PLAYED CARD SLOTS) */}
        <aside className="work-clipboard" aria-label="本週工坊出牌夾板">
          <div className="clipboard-metal" aria-hidden="true" />
          <div className="clipboard-sheet">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 15.5 }}>本週工坊工作單</strong>
              <span className={`tag ${isReady ? 'tag-ok' : 'tag-rare'} tabular`}>
                已排 {selectedActions.length} / 2 牌
              </span>
            </div>

            {[0, 1].map((slotIdx) => {
              const actionId = selectedActions[slotIdx];
              const act = actionId
                ? WEEKLY_ACTIONS.find((a) => a.id === actionId)
                : null;
              const actCost = act ? getActionCost(state, act.id) : 0;
              const isJustLanded = landedSlot?.idx === slotIdx;

              return (
                <div
                  key={`${slotIdx}-${isJustLanded ? landedSlot.key : 0}`}
                  ref={(el) => {
                    slotRefs.current[slotIdx] = el;
                  }}
                  className={`play-card-slot ${act ? 'filled' : ''} ${
                    isJustLanded && act ? 'slot-landed' : ''
                  }`}
                >
                  {act ? (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                        <span className="card-emblem-circle" style={{ margin: 0, width: 34, height: 34, flexShrink: 0 }}>
                          <ActionIcon actionId={act.id} size={17} />
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 11, fontWeight: 800, color: '#7c5821' }}>
                            放學時段 {slotIdx === 0 ? 'I' : 'II'}
                            {actCost > 0 ? ` · -HK$${actCost}` : ''}
                          </div>
                          <div style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--ink)' }}>
                            {act.name}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-craft"
                        onClick={() => handleReturnSlot(slotIdx)}
                      >
                        收回
                      </button>
                    </>
                  ) : (
                    <div className="slot-deboss-mark">
                      放學時段 {slotIdx === 0 ? 'I' : 'II'}（從下方打出 1 張行動手牌）
                    </div>
                  )}
                </div>
              );
            })}

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeCombo && (
                <div className="clipboard-combo-box">
                  <div className="clipboard-combo-title">
                    <UiIcon name="spark" size={13} />
                    <span>連招：{activeCombo.name}</span>
                  </div>
                  <div className="clipboard-combo-bonus tabular">
                    {activeCombo.badgeText}
                  </div>
                </div>
              )}

              <button
                type="button"
                className="btn-craft"
                disabled={selectedActions.length === 0}
                onClick={() => {
                  sound.play('returnCard');
                  onClearActions();
                }}
              >
                清空重選手牌
              </button>
              <button
                type="button"
                className={`btn btn-persimmon ${isReady ? 'cta-ready' : ''}`}
                style={{ width: '100%', padding: '12px 14px', fontSize: 15.5 }}
                disabled={!isReady}
                onClick={() => {
                  sound.play('click');
                  onConfirmWeek();
                }}
              >
                {isReady ? '開始本週製作' : '請打出 2 張行動手牌'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* PERSISTENT BOTTOM FANNED HAND OF 6 IVORY PLAYING CARDS */}
      <section className="hand-tray-section" aria-label="本週可用行動手牌">
        <div className="hand-tray-head">
          <div>
            <strong style={{ fontSize: 15 }}>本週行動手牌（每週分配 2 點 AP）</strong>
            <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginLeft: 10 }}>
              點擊手牌飛入右側木夾板牌槽；可重複選同一張牌連做兩輪
            </span>
          </div>
          <span className="tag tag-gold tabular">已選 {selectedActions.length} / 2 張</span>
        </div>

        <div
          className={`combo-ribbon ${
            activeCombo ? 'is-active' : selectedActions.length === 2 ? 'is-standard' : 'is-hint'
          }`}
          role="status"
        >
          {activeCombo ? (
            <>
              <div className="combo-ribbon-left">
                <span className="combo-ribbon-pill">
                  <UiIcon name="spark" size={12} /> 聯動觸發
                </span>
                <strong className="combo-ribbon-name">{activeCombo.name}</strong>
              </div>
              <span className="combo-ribbon-desc">{activeCombo.description}</span>
              <span className="combo-ribbon-bonus tabular">{activeCombo.badgeText}</span>
            </>
          ) : selectedActions.length === 2 ? (
            <span className="combo-ribbon-desc">
              標準雙時段排程：兩項工作將依序獨立結算。
            </span>
          ) : (
            <span className="combo-ribbon-desc">
              選出 2 張手牌即可觸發對應雙卡連招加成（支援兩張相同牌或特定工程組合）。
            </span>
          )}
        </div>

        <div key={`deal-${state.week}`} className="fanned-hand-row">
          {WEEKLY_ACTIONS.map((act, idx) => {
            const cost = getActionCost(state, act.id);
            const slotBadge = slotLabelsMap[act.id];
            const station = getStationBonusInfo(state, act.id);
            const costText =
              act.id === 'sponsor'
                ? '+HK$900+'
                : cost === 0
                  ? '免費'
                  : `-HK$${cost}`;
            const isCaught = caughtCard?.id === act.id;
            const isComboLit = Boolean(activeCombo && slotBadge);

            return (
              <button
                key={`${act.id}-${isCaught ? caughtCard.key : 0}`}
                ref={(el) => {
                  cardRefs.current[act.id] = el;
                }}
                type="button"
                className={`action-playing-card ${slotBadge ? 'picked' : ''} ${
                  isComboLit ? 'combo-lit' : ''
                } ${isCaught ? 'card-caught' : ''}`}
                style={
                  {
                    '--card-idx': idx,
                    '--fan-rot': `${FAN_ANGLES[idx] ?? 0}deg`,
                    '--fan-y': `${FAN_OFFSETS[idx] ?? 0}px`,
                  } as React.CSSProperties
                }
                onClick={() => handlePlayAction(act.id)}
              >
                <div className="playing-card-inner">
                  <div className="playing-card-corners tabular">
                    <span style={{ color: act.id === 'sponsor' ? '#15803d' : '#7c5821' }}>
                      {costText}
                    </span>
                    {slotBadge ? (
                      <span className="selected-order-badge">{slotBadge}</span>
                    ) : (
                      <span>1 AP</span>
                    )}
                  </div>

                  <div
                    className="card-emblem-circle"
                    style={{ borderColor: ACTION_ACCENTS[act.id] }}
                  >
                    <ActionIcon actionId={act.id} size={19} />
                  </div>

                  <div className="playing-card-title">{act.name}</div>
                  <div className="playing-card-effect">
                    {cost !== act.budgetCost
                      ? `${act.effectHint}（調整後 HK$${cost}）`
                      : act.effectHint}
                  </div>

                  <div className="playing-card-station">
                    {station.stationedMembers.length > 0 ? (
                      <>
                        <div className="station-avatars">
                          {station.stationedMembers.map((m) => (
                            <span
                              key={m.id}
                              className="station-avatar-pill"
                              title={`${m.name}（${m.roleTitle}）`}
                            >
                              <CrewAvatarGraphic
                                member={m}
                                mood={getCrewMood(state, m)}
                                size={18}
                                showPlumbob={false}
                              />
                              <span>{m.name}</span>
                            </span>
                          ))}
                        </div>
                        {station.badgeLabel && <span>{station.badgeLabel}</span>}
                      </>
                    ) : (
                      <span style={{ color: 'var(--ink-muted)' }}>本週無人固定駐場</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
