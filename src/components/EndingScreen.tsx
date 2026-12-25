import { useCallback, useRef, useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievements.ts';
import { SPONSOR_CONTRACTS } from '../data/sponsors.ts';
import { exportSeasonPosterPng } from '../engine/posterExport.ts';
import { determineEnding, STAT_LABELS } from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { CarShowcaseStage } from './CarShowcaseStage.tsx';
import { ConfettiBurst } from './ConfettiBurst.tsx';
import {
  CrewAvatarGraphic,
  StatIcon,
  TrophyGraphic,
  UiIcon,
} from './Graphics.tsx';
import type { GameState, StatKey } from '../types.ts';

interface EndingScreenProps {
  state: GameState;
  onRestart: () => void;
  onOpenTrophyWall: () => void;
}

const STAT_KEYS: StatKey[] = [
  'aero',
  'mfg',
  'compliance',
  'portfolio',
  'presentation',
];

export function EndingScreen({
  state,
  onRestart,
  onOpenTrophyWall,
}: EndingScreenProps) {
  const captureSnapshotRef = useRef<(() => string | null) | null>(null);
  const [exportingPoster, setExportingPoster] = useState(false);
  const [posterExported, setPosterExported] = useState(false);

  const handleSnapshotReady = useCallback((capture: () => string | null) => {
    captureSnapshotRef.current = capture;
  }, []);

  const ending = determineEnding(state);
  const allAwards = Array.from(
    new Set([
      ...(state.regionalResult?.awards ?? []),
      ...(state.worldResult?.awards ?? []),
    ])
  );
  const bestTime = Math.min(
    state.regionalResult?.combinedTime ?? 9.99,
    state.worldResult?.combinedTime ?? 9.99
  );
  const newlyUnlocked = (state.newAchievements ?? [])
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const sponsorDecals = Array.from(
    new Set([
      ...(state.activeSponsors ?? [])
        .filter((s) => s.status !== 'failed')
        .map((s) => s.contractId),
      ...(state.completedSponsorIds ?? []),
    ])
  )
    .map((id) => SPONSOR_CONTRACTS.find((c) => c.id === id)?.shortCode)
    .filter((code): code is string => Boolean(code))
    .slice(0, 2);

  const handleExportPoster = async () => {
    if (exportingPoster) return;
    setExportingPoster(true);
    try {
      const snapshotDataUrl = captureSnapshotRef.current?.() ?? null;
      await exportSeasonPosterPng({
        state,
        ending,
        snapshotDataUrl,
        bestTime: bestTime < 9 ? bestTime : 0,
        awards: allAwards,
      });
      sound.play('shutter');
      setPosterExported(true);
    } finally {
      setExportingPoster(false);
    }
  };

  return (
    <div className="panel" style={{ maxWidth: 880, margin: '0 auto', position: 'relative' }}>
      <ConfettiBurst active={ending.tier === 'gold'} />

      <div className="section-header">
        <span
          className={`tag ${
            ending.tier === 'gold'
              ? 'tag-epic'
              : ending.tier === 'disaster'
                ? 'tag-danger'
                : 'tag-rare'
          }`}
        >
          {ending.badge}
        </span>
        <span className="section-tag">賽季畢業紀念冊（{state.carVersion}）</span>
      </div>

      <div className="ending-hero">
        <TrophyGraphic tier={ending.tier} size={68} />
        <div style={{ flex: 1, minWidth: 240 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 900 }}>
            {ending.title}
          </h2>
          <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)' }}>
            {ending.verdict}
          </p>
        </div>
      </div>

      {newlyUnlocked.length > 0 && (
        <div className="panel-muted" style={{ marginBottom: 16, borderColor: '#d97706', background: '#fffbeb' }}>
          <div className="section-tag" style={{ color: '#b45309', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
            <UiIcon name="star" size={14} />
            <span>本局新收集成就貼紙</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {newlyUnlocked.map((a) => (
              <span key={a.id} className="tag tag-gold">
                <UiIcon name="star" size={11} /> {a.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="car-preview-box" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#d7ebe4', marginBottom: 4 }}>
          {state.teamName} 終局實車檔案（{state.carVersion}）
        </div>
        <CarShowcaseStage
          aero={state.stats.aero}
          mfg={state.stats.mfg}
          carWeight={state.carWeight}
          flags={state.flags}
          equippedParts={state.equippedParts}
          carVersion={state.carVersion}
          livery={state.livery}
          tuning={state.tuning}
          sponsorDecals={sponsorDecals}
          onSnapshotReady={handleSnapshotReady}
        />
      </div>

      {state.crew.length > 0 && (
        <div className="panel-muted" style={{ marginBottom: 16 }}>
          <div className="section-tag" style={{ marginBottom: 8 }}>
            6 人車隊畢業合影
          </div>
          <div className="crew-roster-row">
            {state.crew.map((member) => (
              <div key={member.id} className="crew-seat-card">
                <CrewAvatarGraphic
                  member={member}
                  mood={ending.tier === 'disaster' ? 'tired' : 'great'}
                  size={38}
                />
                <div className="crew-seat-meta">
                  <div className="crew-seat-name">{member.name}</div>
                  <div className="crew-seat-role">{member.roleTitle}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="summary-grid-4" style={{ marginBottom: 16 }}>
        <div className="panel-muted">
          <div className="resource-label">最佳 20m 實戰成績</div>
          <div className="mono" style={{ fontSize: 20, fontWeight: 900, color: '#0284c7' }}>
            {bestTime < 9 ? `${bestTime.toFixed(3)}s` : 'N/A'}
          </div>
        </div>
        <div className="panel-muted">
          <div className="resource-label">最終賽車重量</div>
          <div className="mono" style={{ fontSize: 20, fontWeight: 900 }}>
            {state.carWeight.toFixed(1)} g
          </div>
        </div>
        <div className="panel-muted">
          <div className="resource-label">港澳區賽成績</div>
          <div className="mono" style={{ fontSize: 20, fontWeight: 900 }}>
            {state.regionalResult
              ? `P${state.regionalResult.rank} (${state.regionalResult.totalScore})`
              : '—'}
          </div>
        </div>
        <div className="panel-muted">
          <div className="resource-label">世界總決賽成績</div>
          <div className="mono" style={{ fontSize: 20, fontWeight: 900, color: '#b45309' }}>
            {state.worldResult
              ? `P${state.worldResult.rank} (${state.worldResult.totalScore})`
              : '未晉級'}
          </div>
        </div>
      </div>

      <div className="panel-muted" style={{ marginBottom: 16 }}>
        <div className="section-tag" style={{ marginBottom: 8 }}>
          終局五維能力與結算經費
        </div>
        <div className="metrics-grid">
          {STAT_KEYS.map((k) => (
            <div key={k} className={`metric-box stat-${k}`}>
              <div className="metric-head">
                <span className="metric-label-icon">
                  <StatIcon stat={k} size={14} />
                  <span>{STAT_LABELS[k]}</span>
                </span>
                <span className="mono">{state.stats[k]}</span>
              </div>
              <div className="bar-track">
                <div
                  className={`bar-fill stat-${k}`}
                  style={{ width: `${Math.min(100, state.stats[k])}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="mono" style={{ marginTop: 10, fontSize: 12 }}>
          結算餘額：HK${state.budget.toLocaleString()} · 剩餘體力：{state.stamina}/100
        </div>
      </div>

      {allAwards.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div className="section-tag" style={{ marginBottom: 6 }}>
            本季獲得榮譽獎項
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {allAwards.map((aw) => (
              <span key={aw} className="tag tag-gold">
                {aw}
              </span>
            ))}
          </div>
        </div>
      )}

      {Object.keys(state.milestoneChoices).length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div className="section-tag" style={{ marginBottom: 6 }}>
            工程關鍵里程碑回顧
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {Object.entries(state.milestoneChoices).map(([wk, label]) => (
              <div key={wk} style={{ fontSize: 13 }}>
                <span className="tabular" style={{ fontWeight: 800, color: '#b45309' }}>
                  第 {wk} 週：
                </span>
                {label}
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={onRestart}>
          重開新賽季
        </button>
        <button
          type="button"
          className="btn"
          disabled={exportingPoster}
          onClick={() => void handleExportPoster()}
        >
          {exportingPoster ? '產生海報中...' : '下載賽季戰報海報 (PNG)'}
        </button>
        <button type="button" className="btn" onClick={onOpenTrophyWall}>
          查看成就貼紙牆與最速榜
        </button>
        {posterExported && (
          <span className="tag tag-ok" role="status">
            <UiIcon name="check" size={12} /> 海報已下載
          </span>
        )}
      </div>
    </div>
  );
}
