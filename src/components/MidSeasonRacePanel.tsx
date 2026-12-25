import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { calculateTrackTime, evaluateScrutineering } from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { SprintCarSvg } from './Graphics.tsx';
import type { GameState } from '../types.ts';

interface MidSeasonRacePanelProps {
  state: GameState;
  onFinish: (won: boolean, playerTime: number) => void;
}

type Phase = 'idle' | 'countdown' | 'go' | 'running' | 'done';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function computeInstantSpeedMs(trackTimeSec: number, progress: number): number {
  const avgSpeed = 20 / Math.max(0.5, trackTimeSec);
  if (progress <= 0) return 0;
  if (progress < 0.72) {
    const t = progress / 0.72;
    return avgSpeed * (0.45 + 0.79 * Math.sin((t * Math.PI) / 2));
  }
  const coastT = (progress - 0.72) / 0.28;
  return avgSpeed * (1.24 - 0.14 * coastT);
}

export function MidSeasonRacePanel({ state, onFinish }: MidSeasonRacePanelProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [litLights, setLitLights] = useState(0);
  const [jumpStart, setJumpStart] = useState(false);
  const [playerProgress, setPlayerProgress] = useState(0);
  const [rivalProgress, setRivalProgress] = useState(0);
  const [playerTime, setPlayerTime] = useState(0);
  const [playerTrackTime, setPlayerTrackTime] = useState(0);
  const [playerReaction, setPlayerReaction] = useState(0);
  const [liveSpeedMs, setLiveSpeedMs] = useState(0);
  const [liveGapSec, setLiveGapSec] = useState(0);
  const [shutterFlash, setShutterFlash] = useState(false);

  const rivalTime = useMemo(
    () => Number((1.135 + Math.random() * 0.055).toFixed(3)),
    []
  );
  const preChecks = useMemo(() => evaluateScrutineering(state), [state]);

  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const goTsRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const startSprint = useCallback(
    (rtSec: number, isJump: boolean) => {
      const calc = calculateTrackTime(state, rtSec, isJump);
      setPlayerTime(calc.combinedTime);
      setPlayerTrackTime(calc.trackTime);
      setPlayerReaction(calc.effectiveReaction);
      setLiveSpeedMs(0);
      setLiveGapSec(0);
      setPhase('running');
      sound.play('launch');

      const finishRace = () => {
        setPlayerProgress(1);
        setRivalProgress(1);
        setLiveSpeedMs(20 / Math.max(0.5, calc.trackTime));
        setLiveGapSec(calc.combinedTime - rivalTime);
        setPhase('done');
        sound.play('shutter');
        sound.play(calc.combinedTime <= rivalTime ? 'success' : 'fail');
        if (!prefersReducedMotion()) {
          setShutterFlash(true);
          const flashTimer = window.setTimeout(() => setShutterFlash(false), 300);
          timersRef.current.push(flashTimer);
        }
      };

      if (prefersReducedMotion()) {
        const doneTimer = window.setTimeout(finishRace, 120);
        timersRef.current.push(doneTimer);
        return;
      }

      const maxDuration = Math.max(calc.combinedTime, rivalTime) * 1000;
      const start = performance.now();

      const step = (now: number) => {
        const elapsed = now - start;
        const pPlayer = Math.min(1, elapsed / (calc.combinedTime * 1000));
        const pRival = Math.min(1, elapsed / (rivalTime * 1000));
        const easedPlayer = 1 - Math.pow(1 - pPlayer, 1.8);
        const easedRival = 1 - Math.pow(1 - pRival, 1.8);
        setPlayerProgress(easedPlayer);
        setRivalProgress(easedRival);
        setLiveSpeedMs(computeInstantSpeedMs(calc.trackTime, easedPlayer));
        setLiveGapSec((easedRival - easedPlayer) * Math.max(calc.combinedTime, rivalTime));
        if (elapsed < maxDuration) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          finishRace();
        }
      };
      rafRef.current = window.requestAnimationFrame(step);
    },
    [state, rivalTime]
  );

  const beginCountdown = () => {
    clearTimers();
    setJumpStart(false);
    setPlayerProgress(0);
    setRivalProgress(0);
    setLiveSpeedMs(0);
    setLiveGapSec(0);
    setShutterFlash(false);
    setLitLights(0);
    setPhase('countdown');

    for (let i = 1; i <= 5; i++) {
      const t = window.setTimeout(() => {
        setLitLights(i);
        sound.play('beep');
      }, i * 480);
      timersRef.current.push(t);
    }

    const delay = 900 + Math.floor(Math.random() * 1400);
    const goTimer = window.setTimeout(() => {
      setLitLights(0);
      goTsRef.current = performance.now();
      setPhase('go');
      sound.play('go');
    }, 5 * 480 + delay);
    timersRef.current.push(goTimer);
  };

  const triggerLaunch = useCallback(() => {
    if (phase === 'countdown') {
      clearTimers();
      setLitLights(0);
      setJumpStart(true);
      startSprint(0.22, true);
      return;
    }
    if (phase === 'go') {
      const rt = Math.max(0.095, (performance.now() - goTsRef.current) / 1000);
      setJumpStart(false);
      startSprint(rt, false);
    }
  }, [phase, clearTimers, startSprint]);

  useEffect(() => {
    if (phase !== 'countdown' && phase !== 'go') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        triggerLaunch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, triggerLaunch]);

  const won = playerTime > 0 && playerTime <= rivalTime;
  const finishGap = playerTime - rivalTime;
  const absFinishGap = Math.abs(finishGap);
  const closeFinish = phase === 'done' && absFinishGap < 0.035;
  const gapForPhotoOffset = Math.max(-0.08, Math.min(0.08, finishGap));
  const playerPhotoX = finishGap <= 0 ? 228 : Math.max(150, 228 - gapForPhotoOffset * 900);
  const rivalPhotoX = finishGap > 0 ? 228 : Math.max(150, 228 + gapForPhotoOffset * 900);

  const thrustText =
    phase === 'idle' || phase === 'countdown' || phase === 'go'
      ? 'CO2 氣瓶待機'
      : phase === 'running'
        ? `${liveGapSec <= 0 ? '領先' : '落後'} ${Math.abs(liveGapSec).toFixed(3)}s · ${
            playerProgress < 0.72 ? 'CO2 推進' : '慣性滑行'
          }`
        : `${won ? '領先' : '落後'} ${absFinishGap.toFixed(3)}s`;

  return (
    <div
      className={`panel ${shutterFlash ? 'shutter-flash' : ''}`}
      style={{ borderTop: '4px solid #0284c7' }}
    >
      <div className="section-header">
        <div>
          <span className="section-tag">第 8 週・校際模擬測速賽</span>
          <h2 className="section-title" style={{ marginTop: 4 }}>
            中期友校 20m 模擬對抗＋免費預檢診斷
          </h2>
        </div>
        <span className="tag tag-gold">勝出獎金 +HK$1,200</span>
      </div>

      <p style={{ margin: '0 0 12px', fontSize: 13, color: '#475569' }}>
        第 8 週跨校聯測日！本場不計入正式扣分，但能提前診斷檢錄隱患並與友校標竿車（本輪目標 <strong className="mono">{rivalTime.toFixed(3)}s</strong>）雙道直面衝刺！
      </p>

      <div className="lights-gantry">
        <div className="gantry-box">
          <div className="gantry-truss" aria-label="起跑五紅燈燈架">
            <div className="lights-row">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="light-lamp-bezel">
                  <div className={`light-lamp ${litLights >= n ? 'on' : ''}`} />
                </div>
              ))}
            </div>
          </div>
          <div
            className={`gantry-go-bar ${phase === 'go' ? 'is-go' : ''}`}
            aria-hidden="true"
          />

          {phase === 'idle' && (
            <button type="button" className="btn" onClick={beginCountdown}>
              雙道就位・開始發射對決
            </button>
          )}
          {(phase === 'countdown' || phase === 'go') && (
            <button
              type="button"
              className={`btn ${phase === 'go' ? 'btn-go-action' : 'btn-danger'}`}
              style={{ minWidth: 240, padding: '12px 20px', fontSize: 15 }}
              onClick={triggerLaunch}
            >
              {phase === 'go' ? '五燈全滅・立即發射 (SPACE)' : '紅燈亮起中・請勿偷跑'}
            </button>
          )}
          {(phase === 'running' || phase === 'done') && (
            <div className="gantry-readout mono">
              {jumpStart ? '偷跑罰秒 +0.250s · ' : ''}
              我方 {playerTime.toFixed(3)}s VS 友校 {rivalTime.toFixed(3)}s
            </div>
          )}
        </div>
      </div>

      <div className="track-svg-wrap">
        <svg viewBox="0 0 800 138" width="100%" height="138" aria-label="雙道模擬測速">
          {/* Start gate & checkered finish arch */}
          <rect x="24" y="10" width="6" height="104" fill="#e0f2fe" opacity="0.28" />
          <g aria-hidden="true">
            <rect x="760" y="6" width="20" height="8" rx="2" fill="#2a211b" stroke="#f5c84b" strokeWidth="1.2" />
            <rect x="760" y="112" width="20" height="6" rx="1.5" fill="#2a211b" />
            {Array.from({ length: 12 }, (_, row) =>
              [0, 1].map((col) => {
                const isDark = (row + col) % 2 === 0;
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={762 + col * 8}
                    y={14 + row * 8.1}
                    width="8"
                    height="8.2"
                    fill={isDark ? '#1e293b' : '#fffdf8'}
                  />
                );
              })
            )}
          </g>

          {/* 20m meter ticks along bottom rail */}
          <line x1="30" y1="114" x2="762" y2="114" stroke="rgba(255,253,248,0.45)" strokeWidth="1.2" />
          {Array.from({ length: 21 }, (_, m) => {
            const x = 30 + (m / 20) * 732;
            const isMajor = m % 5 === 0;
            return (
              <g key={m}>
                <line
                  x1={x}
                  y1={isMajor ? 108 : 111}
                  x2={x}
                  y2={isMajor ? 120 : 117}
                  stroke={m === 20 ? '#f5c84b' : isMajor ? '#fffdf8' : 'rgba(255,253,248,0.5)'}
                  strokeWidth={isMajor ? 1.8 : 1}
                />
                {isMajor && (
                  <text
                    x={x}
                    y="133"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="Space Grotesk, sans-serif"
                    fill={m === 20 ? '#f5c84b' : '#d7ebe4'}
                  >
                    {m}m
                  </text>
                )}
              </g>
            );
          })}

          {/* Lane 1: Player */}
          <text x="34" y="23" fontSize="11" fontWeight="700" fill="#ffffff">
            第一跑道：{state.teamName}
          </text>
          <line x1="30" y1="47" x2="762" y2="47" stroke="#f5c84b" strokeWidth="2.5" />
          <g transform={`translate(${30 + playerProgress * 658}, 23)`}>
            <SprintCarSvg
              bodyColor={state.livery?.primaryColor ?? '#fbf6ec'}
              accentColor={state.livery?.accentColor ?? '#e05328'}
              livery={state.livery}
              running={phase === 'running'}
              thrustActive={phase === 'running' && playerProgress < 0.72}
            />
          </g>

          {/* Lane 2: Rival */}
          <text x="34" y="75" fontSize="11" fontWeight="700" fill="#d7ebe4">
            第二跑道：友校標竿測試車
          </text>
          <line x1="30" y1="99" x2="762" y2="99" stroke="#d7ebe4" strokeWidth="2" />
          <g transform={`translate(${30 + rivalProgress * 658}, 75)`}>
            <SprintCarSvg
              bodyColor="#94a3b8"
              accentColor="#475569"
              running={phase === 'running'}
              thrustActive={phase === 'running' && rivalProgress < 0.72}
              isRival
            />
          </g>
        </svg>
      </div>

      {/* 4-cell live 20m sprint telemetry strip */}
      <div className="sprint-telemetry-strip summary-grid-4" style={{ marginBottom: 12 }}>
        <div className="telemetry-cell panel-muted">
          <div className="resource-label">反應時間</div>
          <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
            {phase === 'running' || phase === 'done'
              ? `${playerReaction.toFixed(3)}s`
              : '--.---s'}
          </div>
          {jumpStart && (phase === 'running' || phase === 'done') && (
            <div className="tabular" style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 800 }}>
              偷跑 +0.250s
            </div>
          )}
        </div>
        <div className="telemetry-cell panel-muted">
          <div className="resource-label">推進距離</div>
          <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
            {(playerProgress * 20).toFixed(1)} m / 20.0 m
          </div>
        </div>
        <div className="telemetry-cell panel-muted">
          <div className="resource-label">即時車速</div>
          <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
            {phase === 'running'
              ? `${liveSpeedMs.toFixed(1)} m/s`
              : phase === 'done'
                ? `${(20 / Math.max(0.5, playerTrackTime)).toFixed(1)} m/s`
                : '0.0 m/s'}
          </div>
        </div>
        <div className="telemetry-cell panel-muted">
          <div className="resource-label">即時秒差與推力</div>
          <div
            className="telemetry-val mono"
            style={{
              fontSize: 14,
              fontWeight: 900,
              color:
                phase === 'done'
                  ? won
                    ? 'var(--ok)'
                    : 'var(--danger)'
                  : 'var(--ink)',
            }}
          >
            {thrustText}
          </div>
        </div>
      </div>

      {phase === 'done' && (
        <div style={{ marginTop: 14 }}>
          <div
            className="photo-finish-card panel-muted"
            style={{
              borderColor: 'var(--ink)',
              background: 'var(--card-ivory)',
              marginBottom: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <strong style={{ fontSize: 13.5 }}>
                終點線高速攝影判讀 (Photo-Finish · 20.000m)
              </strong>
              <span className={`tag ${won ? 'tag-ok' : closeFinish ? 'tag-gold' : 'tag-danger'}`}>
                {won ? 'WIN' : closeFinish ? 'CLOSE FINISH' : 'FINISH'}
              </span>
            </div>

            <svg
              viewBox="0 0 360 66"
              width="100%"
              height="66"
              aria-label="終點線高速攝影定格圖"
              style={{
                background: '#1d4a3f',
                borderRadius: 10,
                border: '2px solid #2a211b',
                display: 'block',
                marginBottom: 8,
              }}
            >
              <line x1="298" y1="4" x2="298" y2="62" stroke="#ef4444" strokeWidth="2" strokeDasharray="3 2" />
              <text x="303" y="14" fontSize="9" fontWeight="800" fontFamily="Space Grotesk, sans-serif" fill="#fecaca">
                20.000m
              </text>
              <line x1="12" y1="26" x2="348" y2="26" stroke="#f5c84b" strokeWidth="1.5" />
              <g transform={`translate(${playerPhotoX}, 5)`}>
                <SprintCarSvg
                  bodyColor={state.livery?.primaryColor ?? '#fbf6ec'}
                  accentColor={state.livery?.accentColor ?? '#e05328'}
                  livery={state.livery}
                  running={false}
                />
              </g>
              <line x1="12" y1="53" x2="348" y2="53" stroke="#94a3b8" strokeWidth="1.5" />
              <g transform={`translate(${rivalPhotoX}, 32)`}>
                <SprintCarSvg
                  bodyColor="#94a3b8"
                  accentColor="#475569"
                  running={false}
                  isRival
                />
              </g>
            </svg>

            <div className="mono" style={{ fontSize: 12.5, color: 'var(--ink)' }}>
              反應 <strong>{playerReaction.toFixed(3)}s</strong> + 車跑{' '}
              <strong>{playerTrackTime.toFixed(3)}s</strong>
              {jumpStart ? ' + 偷跑 0.250s' : ''} ={' '}
              <strong>{playerTime.toFixed(3)}s</strong> vs 友校{' '}
              <strong>{rivalTime.toFixed(3)}s</strong>（差距{' '}
              <strong>
                {won ? '-' : '+'}
                {absFinishGap.toFixed(3)}s
              </strong>
              ）
            </div>
          </div>

          <div
            className="panel-muted"
            style={{
              borderColor: won ? 'var(--ok)' : 'var(--warn)',
              background: won ? 'var(--ok-bg)' : 'var(--warn-bg)',
              marginBottom: 12,
            }}
          >
            <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 4 }}>
              {won
                ? `勝出！跑出 ${playerTime.toFixed(3)}s 擊敗友校！(+HK$1,200 · 體力 +15 · 氣動 +3)`
                : `惜敗 (${playerTime.toFixed(3)}s vs ${rivalTime.toFixed(3)}s)，領取 +HK$450 測試補助與診斷`}
            </div>
            <div style={{ fontSize: 12, color: '#334155' }}>
              免費預檢結果（本輪不扣正式分）：
              {preChecks
                .map((c) => `${c.label.split(' ')[0]}[${c.status}]`)
                .join(' · ')}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onFinish(won, playerTime)}
          >
            領取回饋並開始第 8 週排程
          </button>
        </div>
      )}
    </div>
  );
}
