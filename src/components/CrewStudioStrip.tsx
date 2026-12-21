import { useEffect, useState } from 'react';
import {
  getCrewInteractiveDialogue,
  getCrewMood,
} from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { CrewAvatarGraphic, PlumbobIcon } from './Graphics.tsx';
import type { CrewMood, GameState, WeeklyActionId } from '../types.ts';

interface CrewStudioStripProps {
  state: GameState;
  selectedActions?: WeeklyActionId[];
  lastEquippedPartId?: string | null;
  activeIdx?: number;
  onSelectIdx?: (idx: number) => void;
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

          return (
            <button
              key={member.id}
              type="button"
              className={`polaroid-card ${isSelected ? 'active' : ''}`}
              onClick={() => {
                sound.play('click');
                updateActiveIdx(idx);
                setCycleKey((k) => k + 1);
              }}
            >
              <CrewAvatarGraphic member={member} mood={mood} size={40} />
              <div className="polaroid-name">{member.name}</div>
              <div className="polaroid-role">{member.roleTitle}</div>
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
