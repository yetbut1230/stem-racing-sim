import { useEffect, useRef, useState } from 'react';
import {
  checkChoiceRequirement,
  computeRiskChance,
  STAT_LABELS,
} from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { CategoryIllustration, UiIcon } from './Graphics.tsx';
import type { DecisionChoice, GameState } from '../types.ts';

interface DecisionPanelProps {
  state: GameState;
  id: string;
  isMilestone: boolean;
  code: string;
  chainTag?: string;
  title: string;
  description: string;
  choices: DecisionChoice[];
  pendingOutcome: {
    title: string;
    chosenLabel: string;
    outcomeText: string;
    appliedDeltaText: string;
    riskStatus?: 'success' | 'fail';
  } | null;
  onSelectChoice: (choice: DecisionChoice, forcedRollSuccess?: boolean) => void;
  onContinue: () => void;
}

export function DecisionPanel({
  state,
  id,
  isMilestone,
  code,
  chainTag,
  title,
  description,
  choices,
  pendingOutcome,
  onSelectChoice,
  onContinue,
}: DecisionPanelProps) {
  const [rollingChoice, setRollingChoice] = useState<{
    choice: DecisionChoice;
    chance: number;
    rollTarget: number;
    passed: boolean;
    pointerPct: number;
    settled: boolean;
  } | null>(null);

  const rafRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);
  const committedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, []);

  const commitRoll = (choice: DecisionChoice, passed: boolean) => {
    if (committedRef.current) return;
    committedRef.current = true;
    setRollingChoice(null);
    onSelectChoice(choice, passed);
  };

  const handleClickChoice = (ch: DecisionChoice) => {
    if (!ch.riskCheck) {
      sound.play('click');
      onSelectChoice(ch);
      return;
    }

    const chance = computeRiskChance(state, ch.riskCheck);
    const rollTarget = Math.round(Math.random() * 98) + 1;
    const passed = rollTarget <= chance;
    committedRef.current = false;

    setRollingChoice({
      choice: ch,
      chance,
      rollTarget,
      passed,
      pointerPct: 0,
      settled: false,
    });

    const start = performance.now();
    const duration = 950;
    let lastTick = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic to exact rollTarget
      const eased = 1 - Math.pow(1 - t, 3);
      const curPct = eased * rollTarget;

      if (now - lastTick > 110 && t < 0.9) {
        lastTick = now;
        sound.play('tick');
      }

      setRollingChoice((prev) =>
        prev ? { ...prev, pointerPct: curPct, settled: t >= 1 } : null
      );

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        sound.play(passed ? 'success' : 'fail');
        doneTimerRef.current = window.setTimeout(() => {
          commitRoll(ch, passed);
        }, 550);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <div
      className={`panel decision-dossier ${isMilestone ? 'is-milestone' : ''}`}
    >
      <div className="magazine-banner">
        <span style={{ fontWeight: 800, fontSize: 13.5, color: '#ffffff' }}>
          {code}
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {chainTag && (
            <span className="tag tag-gold">
              <UiIcon name="chain" size={12} /> {chainTag}
            </span>
          )}
          <span className={`tag ${isMilestone ? 'tag-epic' : 'tag-rare'}`}>
            {isMilestone ? '工程關鍵節點' : '本週突發狀況'}
          </span>
        </div>
      </div>

      <div className="decision-head-grid">
        <CategoryIllustration code={code} id={id} />
        <div>
          <h2 className="section-title" style={{ fontSize: 20, marginBottom: 6 }}>
            {title}
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: '#334155' }}>
            {description}
          </p>
        </div>
      </div>

      {rollingChoice && (
        <div className="risk-roll-box">
          <div className="exec-progress-head">
            <span className="mono" style={{ fontWeight: 700, fontSize: 13 }}>
              {STAT_LABELS[rollingChoice.choice.riskCheck!.stat]} 風險檢定中（成功率{' '}
              {rollingChoice.chance}%）
            </span>
            <span
              className={`tag ${
                rollingChoice.settled
                  ? rollingChoice.passed
                    ? 'tag-ok'
                    : 'tag-danger'
                  : 'tag-rare'
              }`}
            >
              {rollingChoice.settled
                ? rollingChoice.passed
                  ? '風險檢定大成功'
                  : '現場出現失誤'
                : '檢定擲骰中...'}
            </span>
          </div>

          <div className="risk-bar-track">
            <div
              className="risk-zone-ok"
              style={{ width: `${rollingChoice.chance}%` }}
            />
            <div
              className="risk-zone-fail"
              style={{ width: `${100 - rollingChoice.chance}%` }}
            />
            <div
              className="risk-pointer"
              style={{ left: `${rollingChoice.pointerPct}%` }}
            />
          </div>

          <div
            style={{
              marginTop: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="tabular" style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              判定點：{Math.round(rollingChoice.pointerPct)} / 100（小於等於{' '}
              {rollingChoice.chance} 即成功）
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                commitRoll(rollingChoice.choice, rollingChoice.passed)
              }
            >
              立即查看結果
            </button>
          </div>
        </div>
      )}

      {!pendingOutcome && !rollingChoice && (
        <div className="choice-list stage-tab-view">
          {choices.map((ch) => {
            const reqCheck = checkChoiceRequirement(state, ch.requirement);
            const riskChance = ch.riskCheck
              ? computeRiskChance(state, ch.riskCheck)
              : null;

            return (
              <button
                key={ch.id}
                type="button"
                className={`choice-btn ${
                  !reqCheck.met
                    ? 'locked'
                    : ch.requirement
                      ? 'exclusive'
                      : ch.riskCheck
                        ? 'risky'
                        : ''
                }`}
                disabled={!reqCheck.met}
                onClick={() => handleClickChoice(ch)}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="choice-label">{ch.label}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {ch.requirement && (
                      <span
                        className={`tag ${reqCheck.met ? 'tag-gold' : 'tag-danger'}`}
                      >
                        <UiIcon name={reqCheck.met ? 'bolt' : 'lock'} size={12} />
                        {reqCheck.met
                          ? `條件解鎖 (${reqCheck.reason})`
                          : reqCheck.reason}
                      </span>
                    )}
                    {riskChance !== null && (
                      <span className="tag tag-rare">
                        <UiIcon name="dice" size={12} /> {riskChance}% 成功率
                      </span>
                    )}
                  </div>
                </div>
                <span className="choice-hint">{ch.hint}</span>
              </button>
            );
          })}
        </div>
      )}

      {pendingOutcome && (
        <div className="stage-tab-view">
          <div className="chosen-recap-box">
            <div className="section-tag" style={{ marginBottom: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
              <UiIcon name="check" size={13} />
              <span>
                已選擇方案
                {pendingOutcome.riskStatus === 'success' && '・檢定大成功'}
                {pendingOutcome.riskStatus === 'fail' && '・現場出現失誤'}
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              {pendingOutcome.chosenLabel}
            </div>
          </div>

          <div
            className="panel-muted"
            style={{
              borderColor:
                pendingOutcome.riskStatus === 'fail' ? 'var(--danger)' : 'var(--mat-green)',
              background:
                pendingOutcome.riskStatus === 'fail' ? 'var(--danger-bg)' : '#ecfdf5',
            }}
          >
            <div
              className="section-tag"
              style={{
                marginBottom: 6,
                color:
                  pendingOutcome.riskStatus === 'fail' ? 'var(--danger)' : 'var(--mat-green)',
              }}
            >
              工坊處理結果
            </div>
            <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 500 }}>
              {pendingOutcome.outcomeText}
            </p>
            <div
              className="tabular"
              style={{
                fontSize: 13,
                fontWeight: 700,
                padding: '8px 10px',
                background: 'var(--paper)',
                border: '1.5px solid var(--border)',
                borderRadius: 10,
                marginBottom: 14,
              }}
            >
              數值變動：{pendingOutcome.appliedDeltaText}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                sound.play('click');
                onContinue();
              }}
            >
              繼續推進賽季
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
