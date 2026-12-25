import { useEffect, useRef, useState } from 'react';
import { CrewAvatarGraphic, CrewActivityGraphic, UiIcon } from './Graphics.tsx';
import type { CrewMember, WeeklyExecutionReport } from '../types.ts';

interface WeekExecutionPanelProps {
  report: WeeklyExecutionReport;
  crew: CrewMember[];
  onStepReach: (stepIndex: number) => void;
  onComplete: () => void;
}

const EXEC_DURATION_MS = 2300;
const HOLD_AT_END_MS = 320;
const DAY_LABELS = ['週一', '週二', '週三', '週四', '週五', '下週'];

export function WeekExecutionPanel({
  report,
  crew,
  onStepReach,
  onComplete,
}: WeekExecutionPanelProps) {
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);
  const stepReachedRef = useRef<[boolean, boolean]>([false, false]);
  const onStepReachRef = useRef(onStepReach);
  const onCompleteRef = useRef(onComplete);

  onStepReachRef.current = onStepReach;
  onCompleteRef.current = onComplete;

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    completedRef.current = false;
    stepReachedRef.current = [false, false];
    setProgress(0);

    let rafId = 0;
    let holdTimer: number | null = null;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const pct = Math.min(100, (elapsed / EXEC_DURATION_MS) * 100);
      setProgress(pct);

      if (pct >= 15 && !stepReachedRef.current[0]) {
        stepReachedRef.current[0] = true;
        onStepReachRef.current(0);
      }
      if (pct >= 60 && !stepReachedRef.current[1]) {
        stepReachedRef.current[1] = true;
        onStepReachRef.current(1);
      }

      if (pct < 100) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        holdTimer = window.setTimeout(() => {
          finishOnce();
        }, HOLD_AT_END_MS);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (holdTimer !== null) {
        window.clearTimeout(holdTimer);
      }
    };
  }, [report]);

  const roundedPct = Math.round(progress);
  const statusText =
    progress < 50
      ? '週初進度・執行工作牌 1 / 2'
      : progress < 100
        ? '週末進度・執行工作牌 2 / 2'
        : `100% 完成，前往 ${report.nextLabel}`;

  return (
    <div className="panel week-exec-panel">
      <div className="section-header">
        <div>
          <span className="section-tag">
            第 {report.week} 週・工坊實際分工推演
          </span>
          <h2 className="section-title" style={{ marginTop: 4 }}>
            車隊成員分工實況與週次推進
          </h2>
        </div>
        <span
          className={`tag ${progress >= 100 ? 'tag-ok' : 'tag-rare'}`}
          style={{ fontSize: 12 }}
        >
          {statusText}
        </span>
      </div>

      <div className="exec-progress-box">
        <div className="exec-progress-head">
          <span className="tabular" style={{ fontSize: 13, fontWeight: 800 }}>
            週進度推進至 {report.nextLabel}
          </span>
          <span className="tabular" style={{ fontSize: 16, fontWeight: 900, color: 'var(--accent)' }}>
            {roundedPct}%
          </span>
        </div>

        <div className="exec-progress-track">
          <div className="exec-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="exec-days-row">
          {DAY_LABELS.map((day, idx) => {
            const threshold = (idx / (DAY_LABELS.length - 1)) * 100;
            const reached = progress >= threshold;
            return (
              <span
                key={day}
                className={`exec-day-tick ${reached ? 'reached' : ''}`}
              >
                {day}
              </span>
            );
          })}
        </div>
      </div>

      {report.comboTriggered && (
        <div className="combo-stamp-banner">
          <div className="combo-stamp-head">
            <span className="tag tag-gold">
              <UiIcon name="spark" size={12} /> 雙卡連招觸發
            </span>
            <strong className="combo-stamp-title">{report.comboTriggered.name}</strong>
            <span className="combo-stamp-badge tabular">
              {report.comboTriggered.badgeText}
            </span>
          </div>
          <div className="combo-stamp-desc">{report.comboTriggered.description}</div>
        </div>
      )}

      <div className="crew-cards-grid">
        {report.steps.map((step, idx) => {
          const isSlot1 = idx === 0;
          const isStarted = isSlot1 ? progress >= 0 : progress >= 50;
          const isDone = isSlot1 ? progress >= 50 : progress >= 100;
          const isActive = isStarted && !isDone;
          const showDeltas = isSlot1 ? progress >= 15 : progress >= 60;
          const stepMembers = step.assignedCrewIds
            .map((id) => crew.find((c) => c.id === id))
            .filter((c): c is CrewMember => Boolean(c));

          return (
            <div
              key={`${step.slot}-${step.actionId}`}
              className={`crew-card act-${step.actionId} ${
                isActive ? 'active' : isDone ? 'done' : 'queued'
              }`}
            >
              <div className="crew-card-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="tag">牌槽 {step.slot}</span>
                  {stepMembers.map((m) => (
                    <CrewAvatarGraphic
                      key={m.id}
                      member={m}
                      mood={isDone ? 'great' : 'good'}
                      size={28}
                      showPlumbob={false}
                    />
                  ))}
                </div>
                <span
                  className={`tag ${
                    isDone ? 'tag-ok' : isActive ? 'tag-rare' : ''
                  }`}
                >
                  {isDone ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <UiIcon name="check" size={12} /> 完成
                    </span>
                  ) : isActive ? (
                    '製作中'
                  ) : (
                    '排隊中'
                  )}
                </span>
              </div>

              <div className="crew-card-body">
                <CrewActivityGraphic actionId={step.actionId} active={isActive} />
                <div style={{ minWidth: 0 }}>
                  <div className="crew-role">{step.crewRole}</div>
                  <div className="crew-action-name">{step.actionName}</div>
                  <div className="crew-activity-text">{step.activityText}</div>
                </div>
              </div>

              <div className="exec-quote-bubble">
                「{step.crewQuote}」
              </div>

              <div className="delta-chip-row">
                {showDeltas ? (
                  step.deltas.map((d, dIdx) => (
                    <span
                      key={`${d.label}-${dIdx}`}
                      className={`delta-chip tone-${d.tone}`}
                    >
                      {d.label}
                    </span>
                  ))
                ) : (
                  <span className="mono" style={{ fontSize: 11, color: '#64748b' }}>
                    等待隊員回傳進度...
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {((report.bondDeltas && report.bondDeltas.length > 0) ||
        (report.sponsorEvents && report.sponsorEvents.length > 0)) && (
        <div className="exec-post-summary">
          {report.bondDeltas && report.bondDeltas.length > 0 && (
            <div className="delta-chip-row" style={{ marginTop: 0 }}>
              <span className="tag">羈絆提升</span>
              {report.bondDeltas.map((b) => (
                <span key={b.crewId} className="delta-chip tone-pos">
                  {b.crewName} +{b.delta} ({b.newBond}/100)
                  {b.leveledUpTo ? ` · 升至 Lv.${b.leveledUpTo}` : ''}
                </span>
              ))}
            </div>
          )}

          {report.sponsorEvents && report.sponsorEvents.length > 0 && (
            <div className="delta-chip-row">
              <span className="tag tag-gold">贊助結算</span>
              {report.sponsorEvents.map((ev) => (
                <span
                  key={ev.contractId}
                  className={`delta-chip ${ev.status === 'completed' ? 'tone-pos' : 'tone-neg'}`}
                >
                  {ev.name} {ev.status === 'completed' ? '履約' : '違約'}{' '}
                  {ev.cashDelta >= 0
                    ? `+HK$${ev.cashDelta.toLocaleString()}`
                    : `-HK$${Math.abs(ev.cashDelta).toLocaleString()}`}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          marginTop: 14,
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <button type="button" className="btn btn-primary" onClick={finishOnce}>
          略過動畫直接結算（{report.nextLabel}）
        </button>
      </div>
    </div>
  );
}
