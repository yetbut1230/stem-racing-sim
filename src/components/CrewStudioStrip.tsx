import { useEffect, useState } from 'react';
import {
  getCrewBubbleText,
  getCrewMood,
  WEEKLY_ACTIONS,
} from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { CrewAvatarGraphic, PlumbobIcon } from './Graphics.tsx';
import type { CrewMood, GameState, WeeklyActionId } from '../types.ts';

interface CrewStudioStripProps {
  state: GameState;
}

const MOOD_LABELS: Record<CrewMood, string> = {
  great: '幹勁十足',
  good: '專注製作',
  tired: '略顯疲勞',
  burnout: '過度操勞',
};

export function CrewStudioStrip({ state }: CrewStudioStripProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  useEffect(() => {
    if (paused || state.crew.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % state.crew.length);
      setCycleKey((k) => k + 1);
    }, 4800);
    return () => window.clearInterval(id);
  }, [paused, state.crew.length, activeIdx, cycleKey]);

  const activeMember = state.crew[activeIdx] ?? state.crew[0];
  if (!activeMember) return null;

  const activeMood = getCrewMood(state, activeMember);
  const bubbleText = getCrewBubbleText(state, activeMember);

  const findStationedAction = (memberId: string): WeeklyActionId | null => {
    for (const [actId, ids] of Object.entries(state.weeklyStationedCrew)) {
      if (ids.includes(memberId)) return actId as WeeklyActionId;
    }
    return null;
  };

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
          const stationedAct = WEEKLY_ACTIONS.find(
            (a) => a.id === stationedActId
          );
          const isSpecialist = stationedActId === member.favAction;
          const isSelected = idx === activeIdx;

          return (
            <button
              key={member.id}
              type="button"
              className={`polaroid-card ${isSelected ? 'active' : ''}`}
              onClick={() => {
                sound.play('click');
                setActiveIdx(idx);
                setCycleKey((k) => k + 1);
              }}
            >
              <CrewAvatarGraphic member={member} mood={mood} size={40} />
              <div className="polaroid-name">{member.name}</div>
              <div className="polaroid-role">{member.roleTitle}</div>
              {stationedAct && (
                <div
                  className={`polaroid-station-pill ${isSpecialist ? 'specialist' : ''}`}
                >
                  {stationedAct.name.slice(0, 4)}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="workshop-bubble">
        <div
          key={`${activeMember.id}-${state.week}`}
          className="bubble-body-enter"
        >
          <div className="bubble-speaker-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <PlumbobIcon mood={activeMood} size={11} />
              <strong>
                {activeMember.name}（{activeMember.roleTitle}）
              </strong>
            </span>
            <span className={`tag mood-tag-${activeMood}`}>
              {MOOD_LABELS[activeMood]}
            </span>
          </div>
          <p className="bubble-quote">「{bubbleText}」</p>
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
