import { useEffect, useState } from 'react';
import { CREW_OVERDRIVES } from '../data/combos.ts';
import {
  getCrewBondLevel,
  getCrewInteractiveDialogue,
  getCrewMood,
  WEEKLY_ACTIONS,
} from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { CrewAvatarGraphic, PlumbobIcon, UiIcon } from './Graphics.tsx';
import type { CrewMood, GameState, WeeklyActionId } from '../types.ts';

interface CrewStudioStripProps {
  state: GameState;
  selectedActions?: WeeklyActionId[];
  lastEquippedPartId?: string | null;
  activeIdx?: number;
  onSelectIdx?: (idx: number) => void;
  onReassignCrew?: (crewId: string, targetAction: WeeklyActionId) => void;
  onTriggerOverdrive?: (crewId: string) => void;
}

const MOOD_LABELS: Record<CrewMood, string> = {
  great: '幹勁十足',
  good: '專注製作',
  tired: '略顯疲勞',
  burnout: '過度操勞',
};

const STATION_SHORT_LABELS: Record<WeeklyActionId, string> = {
  aero_rd: '氣動',
  cnc_mfg: 'CNC',
  track_test: '實測',
  docs_pit: '檔案',
  sponsor: '贊助',
  rest: '休整',
};

export function CrewStudioStrip({
  state,
  selectedActions,
  lastEquippedPartId,
  activeIdx: controlledActiveIdx,
  onSelectIdx,
  onReassignCrew,
  onTriggerOverdrive,
}: CrewStudioStripProps) {
  const [internalActiveIdx, setInternalActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  const rawIdx =
    controlledActiveIdx !== undefined ? controlledActiveIdx : internalActiveIdx;
  const activeIdx = state.crew.length > 0 ? rawIdx % state.crew.length : 0;

  const updateActiveIdx = (next: number) => {
    const wrapped =
      state.crew.length > 0
        ? ((next % state.crew.length) + state.crew.length) % state.crew.length
        : 0;
    if (onSelectIdx) {
      onSelectIdx(wrapped);
    } else {
      setInternalActiveIdx(wrapped);
    }
  };

  useEffect(() => {
    if (paused || state.crew.length <= 1) return;
    const id = window.setInterval(() => {
      updateActiveIdx(activeIdx + 1);
      setCycleKey((k) => k + 1);
    }, 4800);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, state.crew.length, activeIdx, cycleKey, onSelectIdx]);

  const activeMember = state.crew[activeIdx] ?? state.crew[0];
  if (!activeMember) return null;

  const activeMood = getCrewMood(state, activeMember);
  const dialogue = getCrewInteractiveDialogue(
    state,
    activeMember,
    selectedActions,
    lastEquippedPartId
  );

  const findStationedAction = (memberId: string): WeeklyActionId | null => {
    for (const [actId, ids] of Object.entries(state.weeklyStationedCrew)) {
      if (ids.includes(memberId)) return actId as WeeklyActionId;
    }
    return null;
  };

  const activeBond = Math.max(0, Math.min(100, state.crewBonds?.[activeMember.id] ?? 0));
  const activeBondLevel = getCrewBondLevel(activeBond);
  const activeStationed = findStationedAction(activeMember.id) ?? activeMember.favAction;
  const activeOverdrive = CREW_OVERDRIVES[activeMember.id];
  const activeOverdriveUsed = (state.crewOverdriveUsedIds ?? []).includes(activeMember.id);
  const canTriggerOverdrive =
    Boolean(onTriggerOverdrive) &&
    Boolean(activeOverdrive) &&
    activeBond >= 100 &&
    !activeOverdriveUsed;

  const bubbleKey = `${activeMember.id}-${state.week}-${lastEquippedPartId ?? 'idle'}-${selectedActions?.join(',') ?? ''}`;

  return (
    <div
      className="crew-polaroid-dock"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="polaroid-row">
        {state.crew.map((member, idx) => {
          const mood = getCrewMood(state, member);
          const stationedActId = findStationedAction(member.id);
          const isSpecialist = stationedActId === member.favAction;
          const isSelected = idx === activeIdx;
          const bond = Math.max(0, Math.min(100, state.crewBonds?.[member.id] ?? 0));
          const bondLv = getCrewBondLevel(bond);
          const odUsed = (state.crewOverdriveUsedIds ?? []).includes(member.id);
          const odReady = bond >= 100 && !odUsed;

          return (
            <button
              key={member.id}
              type="button"
              className={`polaroid-card ${isSelected ? 'active' : ''} ${
                odReady ? 'is-overdrive-ready' : ''
              }`}
              onClick={() => {
                sound.play('click');
                updateActiveIdx(idx);
                setCycleKey((k) => k + 1);
              }}
            >
              <CrewAvatarGraphic member={member} mood={mood} size={38} />
              <div className="polaroid-name">{member.name}</div>
              <div className="polaroid-role">{member.roleTitle}</div>
              <div className="polaroid-bond-meta tabular">
                <span className={`polaroid-lv-badge lv-${bondLv}`}>Lv.{bondLv}</span>
                {odReady && <span className="polaroid-od-pip">王牌</span>}
              </div>
              <div className="polaroid-bond-track" aria-hidden="true">
                <div
                  className="polaroid-bond-fill"
                  style={{ width: `${bond}%` }}
                />
              </div>
              {stationedActId && (
                <div
                  className={`polaroid-station-pill ${isSpecialist ? 'specialist' : ''}`}
                >
                  {STATION_SHORT_LABELS[stationedActId]}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="workshop-bubble">
        <div key={bubbleKey} className="bubble-body-enter">
          <div className="bubble-speaker-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <PlumbobIcon mood={activeMood} size={11} />
              <strong>
                {activeMember.name}（{activeMember.roleTitle}）
              </strong>
              {dialogue.contextTag && (
                <span className="crew-context-tag">{dialogue.contextTag}</span>
              )}
            </span>
            <span className={`tag mood-tag-${activeMood}`}>
              {MOOD_LABELS[activeMood]}
            </span>
          </div>
          <p className="bubble-quote">「{dialogue.mainText}」</p>
          {dialogue.partnerReply && (
            <div className="crew-banter-box">
              <span className="crew-banter-speaker">
                {dialogue.partnerReply.partnerName}（{dialogue.partnerReply.partnerRole}）：
              </span>
              <span>「{dialogue.partnerReply.text}」</span>
            </div>
          )}
          <div className="bubble-traits">
            <span style={{ color: 'var(--ok)' }}>優點：{activeMember.proText}</span>
            <span style={{ color: 'var(--danger)' }}>缺點：{activeMember.conText}</span>
          </div>

          <div className="bubble-crew-controls">
            <div className="bubble-bond-meter tabular">
              <div className="bubble-bond-head">
                <span>
                  默契羈絆 Lv.{activeBondLevel}（{activeBond}/100）
                </span>
                <span style={{ color: 'var(--mat-green)' }}>
                  {activeBondLevel >= 2 ? '駐場協同 +8% 已生效' : '達 50 解鎖協同 +8%'}
                </span>
              </div>
              <div className="polaroid-bond-track">
                <div
                  className="polaroid-bond-fill"
                  style={{ width: `${activeBond}%` }}
                />
              </div>
            </div>

            <div className="bubble-actions-row">
              {onReassignCrew && (
                <label className="crew-reassign-label">
                  <span>
                    本週調派（{state.weeklyReassignUsed ? '已使用' : '免費 1 次'}）
                  </span>
                  <select
                    className="crew-reassign-select"
                    value={activeStationed}
                    disabled={state.weeklyReassignUsed}
                    aria-label={`調派 ${activeMember.name} 至工坊站位`}
                    onChange={(e) => {
                      const target = e.target.value as WeeklyActionId;
                      if (target !== activeStationed) {
                        onReassignCrew(activeMember.id, target);
                      }
                    }}
                  >
                    {WEEKLY_ACTIONS.map((act) => (
                      <option key={act.id} value={act.id}>
                        {act.name}
                        {act.id === activeMember.favAction ? '（專長）' : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {activeOverdrive && (
                <button
                  type="button"
                  className={`btn-craft crew-overdrive-btn ${
                    activeOverdriveUsed ? 'is-used' : canTriggerOverdrive ? 'is-ready' : ''
                  }`}
                  disabled={!canTriggerOverdrive}
                  title={`${activeOverdrive.title}：${activeOverdrive.effectText}`}
                  onClick={() => {
                    if (canTriggerOverdrive && onTriggerOverdrive) {
                      onTriggerOverdrive(activeMember.id);
                    }
                  }}
                >
                  <UiIcon name={activeOverdriveUsed ? 'check' : 'bolt'} size={13} />
                  <span>
                    {activeOverdriveUsed
                      ? `${activeOverdrive.title} · 已啟動`
                      : activeBond >= 100
                        ? `啟動王牌技：${activeOverdrive.title}`
                        : `王牌技（Lv.3 100/100 解鎖）`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="bubble-progress-track" aria-hidden="true">
          <div
            key={`prog-${activeMember.id}-${cycleKey}`}
            className={`bubble-progress-fill ${paused ? 'is-paused' : ''}`}
          />
        </div>
      </div>
    </div>
  );
}
