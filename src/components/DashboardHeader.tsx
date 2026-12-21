import {
  estimateTrackTime,
  getActionCost,
  STAT_LABELS,
  WEEKLY_ACTIONS,
} from '../engine/simulation.ts';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import { StatIcon, UiIcon } from './Graphics.tsx';
import type { GameState, StatKey, WeeklyActionId } from '../types.ts';

interface DashboardHeaderProps {
  state: GameState;
  selectedActions?: WeeklyActionId[];
  showStatsStrip?: boolean;
  flashKey?: number;
}

const STAT_KEYS: StatKey[] = [
  'aero',
  'mfg',
  'compliance',
  'portfolio',
  'presentation',
];

const MILESTONE_WEEKS = new Set([4, 9, 13, 20]);
const RACE_WEEKS = new Set([8, 16, 24]);

export function DashboardHeader({
  state,
  selectedActions = [],
  showStatsStrip = false,
  flashKey = 0,
}: DashboardHeaderProps) {
  const isUnderweight = state.carWeight < 50.0;
  const isLowStamina = state.stamina < 20;
  const isDebt = state.budget < 0;
  const estTime = estimateTrackTime(state);

  let previewBudgetDelta = 0;
  let previewStamDelta = 0;
  for (const actId of selectedActions) {
    const cost = getActionCost(state, actId);
    previewBudgetDelta -= cost;
    const def = WEEKLY_ACTIONS.find((a) => a.id === actId);
    if (def) previewStamDelta += def.staminaDelta;
  }

  const nextEventText =
    state.maxWeek > 16
      ? `距離世界總決賽剩 ${Math.max(0, 24 - state.week)} 週`
      : state.week < 8
        ? `距第 8 週校際測速賽剩 ${8 - state.week} 週`
        : `距第 16 週港澳區賽剩 ${Math.max(0, 16 - state.week)} 週`;

  const weeks = Array.from({ length: state.maxWeek }, (_, i) => i + 1);

  return (
    <section
      key={flashKey}
      className={`cork-header-board ${flashKey > 0 ? 'telemetry-flash' : ''}`}
      aria-label="車隊工作板總覽"
    >
      <div className="cork-top-row">
        <div className="team-identity">
          <span className="team-name-badge">{state.teamName}</span>
          <span className="week-title-text tabular">
            第 {state.week} 週（{state.maxWeek > 16 ? '世界總決賽 24 週' : '港澳區賽 16 週'}）
          </span>
          <span className="version-sticker">{state.carVersion}</span>
          <span
            className={`tag ${
              state.difficulty === 'easy'
                ? 'tag-ok'
                : state.difficulty === 'hard'
                  ? 'tag-danger'
                  : 'tag-rare'
            }`}
          >
            {state.difficulty === 'easy'
              ? '簡單模式'
              : state.difficulty === 'hard'
                ? '困難模式'
                : '標準模式'}
          </span>
          {state.challenges.zeroBudget && (
            <span className="tag tag-cursed">零預算挑戰</span>
          )}
          {state.challenges.sub1s && (
            <span className="tag tag-rare">極速破秒挑戰</span>
          )}
          <span className="countdown-pill tabular">{nextEventText}</span>
        </div>

        <div className="resource-row-tactile tabular">
          <div className="resource-envelope">
            <UiIcon name="envelope" size={15} />
            <span style={{ color: isDebt ? 'var(--danger)' : undefined }}>
              經費{' '}
              <AnimatedNumber
                value={state.budget}
                format={(v) => `HK$${Math.round(v).toLocaleString()}`}
              />
              {isDebt ? '（赤字）' : ''}
            </span>
            {previewBudgetDelta !== 0 && (
              <span className="preview-delta">
                ({previewBudgetDelta > 0 ? '+' : ''}
                {previewBudgetDelta})
              </span>
            )}
          </div>

          <div
            className={`resource-pill ${isUnderweight ? 'resource-alert-pulse' : ''}`}
          >
            <UiIcon name={isUnderweight ? 'warning' : 'scale'} size={15} />
            <span>
              實車 {state.carWeight.toFixed(1)} g {isUnderweight ? '過輕警示' : ''}
            </span>
          </div>

          <div
            className={`resource-cup ${isLowStamina ? 'resource-alert-pulse is-warn' : ''}`}
          >
            <UiIcon name={isLowStamina ? 'warning' : 'cup'} size={15} />
            <span>
              體力 {state.stamina} / 100{isLowStamina ? '（過勞減半）' : ''}
            </span>
            {previewStamDelta !== 0 && (
              <span className="preview-delta">
                ({previewStamDelta > 0 ? '+' : ''}
                {previewStamDelta})
              </span>
            )}
          </div>

          <div className="resource-pill" style={{ background: '#e0f2fe', color: '#0c4a6e' }}>
            <UiIcon name="clock" size={15} />
            <span>
              預估{' '}
              <AnimatedNumber
                value={estTime}
                format={(v) => `${v.toFixed(3)} 秒`}
              />
            </span>
          </div>
        </div>
      </div>

      {state.selectedTalents.length > 0 && (
        <div className="talent-tags-row">
          {state.selectedTalents.map((t) => (
            <span
              key={t.id}
              className={`tag tag-${t.tier}`}
              title={t.effectText}
            >
              {t.name}
            </span>
          ))}
        </div>
      )}

      {(isUnderweight || isLowStamina) && (
        <div
          className={`workshop-alert-banner ${isUnderweight ? '' : 'is-warn'}`}
          role="alert"
        >
          <UiIcon name="warning" size={16} />
          <div className="workshop-alert-text">
            {isUnderweight && (
              <span>
                車重警示：實車 {state.carWeight.toFixed(1)} g 低於 50.0 g 規則下限，檢錄將扣分！請至車庫或加工補強配重。
              </span>
            )}
            {isLowStamina && (
              <span>
                體力警示：目前體力僅 {state.stamina} / 100，低於 20 將觸發過勞減半效果！建議安排休整恢復。
              </span>
            )}
          </div>
        </div>
      )}

      <div
        className={`cork-pin-ruler ${state.maxWeek > 16 ? 'cols-24' : 'cols-16'}`}
        aria-label="賽季軟木圖釘週次尺"
      >
        {weeks.map((w) => {
          const isDone = w < state.week;
          const isCurrent = w === state.week;
          const isRace = RACE_WEEKS.has(w);
          const isMs = MILESTONE_WEEKS.has(w);
          return (
            <div
              key={w}
              className={`cork-pin ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''} ${isRace ? 'race' : isMs ? 'milestone' : ''}`}
              title={
                w === 8
                  ? '第 8 週：校際模擬測速賽'
                  : w === 16
                    ? '第 16 週：港澳區賽決賽'
                    : w === 24
                      ? '第 24 週：世界總決賽'
                      : isMs
                        ? `第 ${w} 週：工程關鍵節點`
                        : `第 ${w} 週`
              }
            >
              <span>{w}</span>
            </div>
          );
        })}
      </div>

      <div className="cork-legend" aria-label="週次尺圖例">
        <span className="cork-legend-item">
          <span className="cork-legend-chip is-done" />
          <span>已完成</span>
        </span>
        <span className="cork-legend-item">
          <span className="cork-legend-chip is-current" />
          <span>本週</span>
        </span>
        <span className="cork-legend-item">
          <span className="cork-legend-dot is-milestone" />
          <span>關鍵節點</span>
        </span>
        <span className="cork-legend-item">
          <span className="cork-legend-dot is-race" />
          <span>測速與決賽</span>
        </span>
      </div>

      {showStatsStrip && (
        <div className="metrics-grid">
          {STAT_KEYS.map((key) => (
            <div key={key} className={`metric-box stat-${key}`}>
              <div className="metric-head">
                <span className="metric-label-icon">
                  <StatIcon stat={key} size={14} />
                  <span>{STAT_LABELS[key]}</span>
                </span>
                <span className="mono">{state.stats[key]}</span>
              </div>
              <div className="bar-track">
                <div
                  className={`bar-fill stat-${key}`}
                  style={{ width: `${Math.min(100, state.stats[key])}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
