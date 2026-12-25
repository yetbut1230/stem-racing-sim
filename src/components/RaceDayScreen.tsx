import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateCompetitionScores,
  calculateTrackTime,
  evaluateScrutineering,
  pickJudgeQuestions,
} from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { ConfettiBurst } from './ConfettiBurst.tsx';
import { CheckeredEmblem, SprintCarSvg, TrophyGraphic } from './Graphics.tsx';
import type {
  GameState,
  JudgeOption,
  KnockoutRoundResult,
  RaceResult,
  ScrutineeringCheck,
} from '../types.ts';

interface RaceDayScreenProps {
  state: GameState;
  onFinishRaceDay: (result: RaceResult) => void;
}

type RaceStage = 'scrutineering' | 'launch' | 'knockout' | 'qa' | 'results';
type LaunchPhase = 'idle' | 'countdown' | 'go' | 'running' | 'done';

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

export function RaceDayScreen({ state, onFinishRaceDay }: RaceDayScreenProps) {
  const isWorldFinals = state.week >= 24;
  const stageTitle = isWorldFinals
    ? '第 24 週・世界總決賽現場'
    : '第 16 週・港澳區賽決賽現場';

  const [stage, setStage] = useState<RaceStage>('scrutineering');

  // Stage 1: Scrutineering
  const scrutChecks: ScrutineeringCheck[] = useMemo(
    () => evaluateScrutineering(state),
    [state]
  );
  const [revealedCount, setRevealedCount] = useState(1);

  useEffect(() => {
    if (stage !== 'scrutineering') return;
    if (revealedCount >= scrutChecks.length) return;
    const t = window.setTimeout(() => {
      setRevealedCount((c) => Math.min(scrutChecks.length, c + 1));
      sound.play('tick');
    }, 420);
    return () => window.clearTimeout(t);
  }, [stage, revealedCount, scrutChecks.length]);

  const scrutPenalty = scrutChecks.reduce((s, c) => s + c.penalty, 0);

  // Stage 2: 20m Launch
  const [launchPhase, setLaunchPhase] = useState<LaunchPhase>('idle');
  const [litLights, setLitLights] = useState(0);
  const [reactionTime, setReactionTime] = useState<number>(0);
  const [jumpStart, setJumpStart] = useState(false);
  const [carProgress, setCarProgress] = useState(0);
  const [launchSpeedMs, setLaunchSpeedMs] = useState(0);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [trackStats, setTrackStats] = useState<{
    trackTime: number;
    combinedTime: number;
    effectiveReaction: number;
  } | null>(null);

  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lightsOutTimeRef = useRef<number>(0);

  const clearAllLaunchTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => () => clearAllLaunchTimers(), [clearAllLaunchTimers]);

  const startCarSprintAnimation = useCallback(
    (rawReaction: number, isJump: boolean) => {
      const computed = calculateTrackTime(state, rawReaction, isJump);
      setTrackStats(computed);
      setLaunchPhase('running');
      setCarProgress(0);
      setLaunchSpeedMs(0);
      sound.play('launch');

      const finishLaunch = () => {
        setCarProgress(1);
        setLaunchSpeedMs(20 / Math.max(0.5, computed.trackTime));
        setLaunchPhase('done');
        sound.play('shutter');
        sound.play('success');
        if (!prefersReducedMotion()) {
          setShutterFlash(true);
          const flashT = window.setTimeout(() => setShutterFlash(false), 320);
          timersRef.current.push(flashT);
        }
      };

      if (prefersReducedMotion()) {
        const t = window.setTimeout(finishLaunch, 120);
        timersRef.current.push(t);
        return;
      }

      const durationMs = Math.max(650, computed.trackTime * 950);
      const startTs = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTs;
        const p = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - p, 1.85);
        setCarProgress(eased);
        setLaunchSpeedMs(computeInstantSpeedMs(computed.trackTime, eased));
        if (p < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          finishLaunch();
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [state]
  );

  const beginCountdown = () => {
    clearAllLaunchTimers();
    setJumpStart(false);
    setReactionTime(0);
    setTrackStats(null);
    setCarProgress(0);
    setLaunchSpeedMs(0);
    setLitLights(0);
    setLaunchPhase('countdown');

    for (let i = 1; i <= 5; i++) {
      const t = window.setTimeout(() => {
        setLitLights(i);
        sound.play('beep');
      }, i * 500);
      timersRef.current.push(t);
    }

    const randomDelay = 950 + Math.floor(Math.random() * 1650);
    const goTimer = window.setTimeout(() => {
      setLitLights(0);
      lightsOutTimeRef.current = performance.now();
      setLaunchPhase('go');
      sound.play('go');
    }, 5 * 500 + randomDelay);
    timersRef.current.push(goTimer);
  };

  const triggerLaunch = useCallback(() => {
    if (launchPhase === 'countdown') {
      clearAllLaunchTimers();
      setLitLights(0);
      setJumpStart(true);
      setReactionTime(0.0);
      startCarSprintAnimation(0.22, true);
      return;
    }
    if (launchPhase === 'go') {
      const rtSec = Math.max(
        0.095,
        (performance.now() - lightsOutTimeRef.current) / 1000
      );
      setJumpStart(false);
      setReactionTime(rtSec);
      startCarSprintAnimation(rtSec, false);
    }
  }, [launchPhase, clearAllLaunchTimers, startCarSprintAnimation]);

  useEffect(() => {
    if (stage !== 'launch') return;
    if (launchPhase !== 'countdown' && launchPhase !== 'go') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        triggerLaunch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, launchPhase, triggerLaunch]);

  // Stage 3: 1v1 Knockout Racing (2 rounds)
  const [koRound, setKoRound] = useState<1 | 2>(1);
  const [koRunning, setKoRunning] = useState(false);
  const [koPlayerProg, setKoPlayerProg] = useState(0);
  const [koOppProg, setKoOppProg] = useState(0);
  const [koSpeedMs, setKoSpeedMs] = useState(0);
  const [koLiveGapSec, setKoLiveGapSec] = useState(0);
  const [koRounds, setKoRounds] = useState<KnockoutRoundResult[]>([]);
  const koRafRef = useRef<number | null>(null);
  const koTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (koRafRef.current !== null) window.cancelAnimationFrame(koRafRef.current);
      if (koTimerRef.current !== null) window.clearTimeout(koTimerRef.current);
    };
  }, []);

  const runKnockoutRound = (roundNum: 1 | 2) => {
    if (koRunning) return;
    setKoRunning(true);
    setKoPlayerProg(0);
    setKoOppProg(0);
    setKoSpeedMs(0);
    setKoLiveGapSec(0);
    sound.play('launch');

    const oppNames = isWorldFinals
      ? ['Silverstone Apex (GBR)', 'Bavaria Hyperion (GER)']
      : ['Kowloon Aero Lab', 'Apex Dynamics HK'];
    const opponentName = oppNames[roundNum - 1];

    const playerRt = Math.max(
      0.115,
      Math.min(0.24, (trackStats?.effectiveReaction ?? 0.17) + (Math.random() - 0.5) * 0.03)
    );
    const playerCalc = calculateTrackTime(state, playerRt, false);
    const pTime = playerCalc.combinedTime;

    const baseOpp = isWorldFinals
      ? roundNum === 1
        ? 1.07
        : 0.995
      : roundNum === 1
        ? 1.16
        : 1.08;
    const oTime = Number((baseOpp + (Math.random() - 0.5) * 0.035).toFixed(3));
    const won = pTime <= oTime;

    const finishKnockoutRound = () => {
      setKoPlayerProg(1);
      setKoOppProg(1);
      setKoSpeedMs(20 / Math.max(0.5, playerCalc.trackTime));
      setKoLiveGapSec(pTime - oTime);
      setKoRunning(false);
      sound.play('shutter');
      sound.play(won ? 'success' : 'fail');
      if (!prefersReducedMotion()) {
        setShutterFlash(true);
        window.setTimeout(() => setShutterFlash(false), 300);
      }
      setKoRounds((prev) => [
        ...prev,
        { round: roundNum, opponentName, playerTime: pTime, opponentTime: oTime, won },
      ]);
    };

    if (prefersReducedMotion()) {
      koTimerRef.current = window.setTimeout(finishKnockoutRound, 120);
      return;
    }

    const maxMs = Math.max(pTime, oTime) * 1000;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const pp = Math.min(1, elapsed / (pTime * 1000));
      const op = Math.min(1, elapsed / (oTime * 1000));
      const easedP = 1 - Math.pow(1 - pp, 1.8);
      const easedO = 1 - Math.pow(1 - op, 1.8);
      setKoPlayerProg(easedP);
      setKoOppProg(easedO);
      setKoSpeedMs(computeInstantSpeedMs(playerCalc.trackTime, easedP));
      setKoLiveGapSec((easedO - easedP) * Math.max(pTime, oTime));
      if (elapsed < maxMs) {
        koRafRef.current = window.requestAnimationFrame(step);
      } else {
        finishKnockoutRound();
      }
    };
    koRafRef.current = window.requestAnimationFrame(step);
  };

  // Stage 4: Judge Q&A
  const questions = useMemo(() => pickJudgeQuestions(2), []);
  const [qIdx, setQIdx] = useState(0);
  const [qaScore, setQaScore] = useState(0);
  const [lastOption, setLastOption] = useState<JudgeOption | null>(null);
  const [raceResult, setRaceResult] = useState<RaceResult | null>(null);

  const answerJudge = (opt: JudgeOption) => {
    if (lastOption) return;
    sound.play(opt.scoreRatio >= 0.8 ? 'success' : 'click');
    setLastOption(opt);
    setQaScore((prev) => prev + Math.round(opt.scoreRatio * 40));
  };

  const nextQuestionOrResults = () => {
    setLastOption(null);
    if (qIdx + 1 < questions.length) {
      setQIdx((i) => i + 1);
      return;
    }
    const koWins = koRounds.filter((r) => r.won).length;
    const finalRes = calculateCompetitionScores(
      state,
      scrutChecks,
      trackStats?.effectiveReaction ?? reactionTime,
      jumpStart,
      qaScore,
      isWorldFinals,
      koWins,
      koRounds
    );
    setRaceResult(finalRes);
    setStage('results');
    if (finalRes.rank <= 3) {
      sound.play('fanfare');
    }
  };

  const showConfetti = stage === 'results' && (raceResult?.rank ?? 9) <= 3;

  return (
    <div className={`panel ${shutterFlash ? 'shutter-flash' : ''}`} style={{ position: 'relative' }}>
      <ConfettiBurst active={showConfetti} />

      <div className="section-header">
        <div>
          <span className="section-tag">{stageTitle}</span>
          <h2 className="section-title" style={{ marginTop: 4 }}>
            {stage === 'scrutineering' && '階段 1 / 5：官方檢錄掃描 (Scrutineering)'}
            {stage === 'launch' && '階段 2 / 5：20 公尺個人計時發射'}
            {stage === 'knockout' && '階段 3 / 5：1v1 雙車淘汰賽 (Knockout Racing)'}
            {stage === 'qa' && '階段 4 / 5：評審團快問快答 (Judge Q&A)'}
            {stage === 'results' && '階段 5 / 5：官方總分榜與獎項結算'}
          </h2>
        </div>
        <span className="tag">
          {state.teamName}・{state.carVersion} ({state.carWeight.toFixed(1)} g)
        </span>
      </div>

      {stage === 'scrutineering' && (
        <div>
          <p style={{ margin: '0 0 12px', fontSize: 13, color: '#475569' }}>
            檢錄官正逐項核對賽車重量、禁區方塊、氣瓶室安全壁厚與 P-prefix 工程圖規範。
          </p>

          {scrutChecks.slice(0, revealedCount).map((chk) => (
            <div key={chk.id} className={`scrut-row scrut-${chk.status}`}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{chk.label}</div>
                <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                  {chk.detail}
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div className="mono" style={{ fontSize: 12, marginBottom: 4 }}>
                  {chk.spec}
                </div>
                <span
                  className={`tag ${
                    chk.status === 'PASS'
                      ? 'tag-ok'
                      : chk.status === 'WARN'
                        ? 'tag-warn'
                        : 'tag-danger'
                  }`}
                >
                  {chk.status} {chk.penalty > 0 ? `(-${chk.penalty} pts)` : ''}
                </span>
              </div>
            </div>
          ))}

          <div
            style={{
              marginTop: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
              {revealedCount >= scrutChecks.length
                ? `檢錄累計扣分：-${scrutPenalty} pts`
                : '檢錄掃描進行中...'}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={revealedCount < scrutChecks.length}
              onClick={() => {
                sound.play('click');
                setStage('launch');
              }}
            >
              前往 20m 跑道發射區
            </button>
          </div>
        </div>
      )}

      {stage === 'launch' && (
        <div>
          <p style={{ margin: '0 0 12px', fontSize: 13, color: '#475569' }}>
            點擊「準備發射」後五盞紅燈將依序亮起，在<strong>五燈全滅瞬間</strong>按下空白鍵（Space）或點擊發射鈕！偷跑將加罰 +0.250s。
          </p>

          <div className="lights-gantry">
            <div className="gantry-box">
              <div className="gantry-truss" aria-label="起跑五紅燈燈架">
                <div className="lights-row">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className="light-lamp-bezel">
                      <div
                        className={`light-lamp ${litLights >= n ? 'on' : ''}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div
                className={`gantry-go-bar ${launchPhase === 'go' ? 'is-go' : ''}`}
                aria-hidden="true"
              />

              {launchPhase === 'idle' && (
                <button type="button" className="btn" onClick={beginCountdown}>
                  裝填 CO2 氣瓶・準備發射
                </button>
              )}

              {(launchPhase === 'countdown' || launchPhase === 'go') && (
                <button
                  type="button"
                  className={`btn ${launchPhase === 'go' ? 'btn-go-action' : 'btn-danger'}`}
                  style={{ minWidth: 240, padding: '14px 24px', fontSize: 16 }}
                  onClick={triggerLaunch}
                >
                  {launchPhase === 'go'
                    ? '五燈全滅・立即發射 (SPACE)'
                    : '等待紅燈熄滅・請勿偷跑'}
                </button>
              )}

              {(launchPhase === 'running' || launchPhase === 'done') && (
                <div className="gantry-readout mono">
                  {jumpStart
                    ? '偷跑違規罰秒 +0.250s'
                    : `反應時間：${trackStats?.effectiveReaction.toFixed(3)}s`}
                </div>
              )}
            </div>
          </div>

          <div className="track-svg-wrap">
            <svg
              viewBox="0 0 800 108"
              width="100%"
              height="108"
              role="img"
              aria-label="20公尺直道發射動畫"
            >
              <rect x="24" y="16" width="6" height="58" fill="#e0f2fe" opacity="0.28" />
              <g aria-hidden="true">
                <rect x="760" y="10" width="20" height="8" rx="2" fill="#2a211b" stroke="#f5c84b" strokeWidth="1.2" />
                <rect x="760" y="74" width="20" height="6" rx="1.5" fill="#2a211b" />
                {Array.from({ length: 7 }, (_, row) =>
                  [0, 1].map((col) => {
                    const isDark = (row + col) % 2 === 0;
                    return (
                      <rect
                        key={`${row}-${col}`}
                        x={762 + col * 8}
                        y={18 + row * 8}
                        width="8"
                        height="8"
                        fill={isDark ? '#1e293b' : '#fffdf8'}
                      />
                    );
                  })
                )}
              </g>
              <line x1="30" y1="74" x2="762" y2="74" stroke="#f5c84b" strokeWidth="2.5" />
              {Array.from({ length: 21 }, (_, m) => {
                const x = 30 + (m / 20) * 732;
                const isMajor = m % 5 === 0;
                return (
                  <g key={m}>
                    <line
                      x1={x}
                      y1={isMajor ? 66 : 70}
                      x2={x}
                      y2={isMajor ? 81 : 78}
                      stroke={m === 20 ? '#f5c84b' : isMajor ? '#fffdf8' : 'rgba(255,253,248,0.5)'}
                      strokeWidth={isMajor ? 1.8 : 1}
                    />
                    {isMajor && (
                      <text
                        x={x}
                        y="97"
                        textAnchor="middle"
                        fontSize="11"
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
              <line
                x1="30"
                y1="57"
                x2="762"
                y2="57"
                stroke="#94a3b8"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <g transform={`translate(${30 + carProgress * 658}, 32)`}>
                <SprintCarSvg
                  bodyColor={state.livery?.primaryColor ?? '#fbf6ec'}
                  accentColor={state.livery?.accentColor ?? '#e05328'}
                  livery={state.livery}
                  running={launchPhase === 'running'}
                  thrustActive={launchPhase === 'running' && carProgress < 0.72}
                />
              </g>
            </svg>
          </div>

          {/* 4-cell live 20m sprint telemetry strip */}
          <div className="sprint-telemetry-strip summary-grid-4" style={{ marginBottom: 12 }}>
            <div className="telemetry-cell panel-muted">
              <div className="resource-label">反應時間</div>
              <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
                {(launchPhase === 'running' || launchPhase === 'done') && trackStats
                  ? `${trackStats.effectiveReaction.toFixed(3)}s`
                  : '--.---s'}
              </div>
              {jumpStart && (launchPhase === 'running' || launchPhase === 'done') && (
                <div className="tabular" style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 800 }}>
                  偷跑 +0.250s
                </div>
              )}
            </div>
            <div className="telemetry-cell panel-muted">
              <div className="resource-label">推進距離</div>
              <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
                {(carProgress * 20).toFixed(1)} m / 20.0 m
              </div>
            </div>
            <div className="telemetry-cell panel-muted">
              <div className="resource-label">即時車速</div>
              <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
                {launchPhase === 'running'
                  ? `${launchSpeedMs.toFixed(1)} m/s`
                  : launchPhase === 'done' && trackStats
                    ? `${(20 / Math.max(0.5, trackStats.trackTime)).toFixed(1)} m/s`
                    : '0.0 m/s'}
              </div>
            </div>
            <div className="telemetry-cell panel-muted">
              <div className="resource-label">氣瓶推力狀態</div>
              <div className="telemetry-val mono" style={{ fontSize: 14, fontWeight: 900 }}>
                {launchPhase === 'running'
                  ? carProgress < 0.72
                    ? 'CO2 峰值推進'
                    : '慣性滑行衝線'
                  : launchPhase === 'done' && trackStats
                    ? `完賽 ${trackStats.combinedTime.toFixed(3)}s`
                    : 'CO2 氣瓶待機'}
              </div>
            </div>
          </div>

          {launchPhase === 'done' && trackStats && (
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
                  <span className={`tag ${trackStats.combinedTime < 1.0 ? 'tag-ok' : 'tag-gold'}`}>
                    {trackStats.combinedTime < 1.0 ? 'SUB-1.0S FINISH' : 'OFFICIAL FINISH'}
                  </span>
                </div>
                <svg
                  viewBox="0 0 360 46"
                  width="100%"
                  height="46"
                  aria-label="個人計時終點線高速攝影定格"
                  style={{
                    background: '#1d4a3f',
                    borderRadius: 10,
                    border: '2px solid #2a211b',
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  <line x1="298" y1="3" x2="298" y2="43" stroke="#ef4444" strokeWidth="2" strokeDasharray="3 2" />
                  <text x="304" y="13" fontSize="9" fontWeight="800" fontFamily="Space Grotesk, sans-serif" fill="#fecaca">
                    20.000m
                  </text>
                  <line x1="12" y1="32" x2="348" y2="32" stroke="#f5c84b" strokeWidth="1.6" />
                  <g transform="translate(228, 11)">
                    <SprintCarSvg
                      bodyColor={state.livery?.primaryColor ?? '#fbf6ec'}
                      accentColor={state.livery?.accentColor ?? '#e05328'}
                      livery={state.livery}
                      running={false}
                    />
                  </g>
                </svg>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div className="mono" style={{ fontSize: 13 }}>
                    反應時間 <strong>{trackStats.effectiveReaction.toFixed(3)}s</strong>
                    {' + '}車體跑時 <strong>{trackStats.trackTime.toFixed(3)}s</strong>
                    {jumpStart ? ' + 偷跑罰秒 0.250s' : ''}
                    {' = '}
                    <strong style={{ fontSize: 16 }}>
                      總計 {trackStats.combinedTime.toFixed(3)}s
                    </strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      sound.play('click');
                      setStage('knockout');
                    }}
                  >
                    進入 1v1 雙車淘汰賽
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {stage === 'knockout' && (
        <div>
          <p style={{ margin: '0 0 12px', fontSize: 13, color: '#475569' }}>
            Knockout Racing！共兩輪雙車同屏並道淘汰對決（半決賽＋決賽），每勝一輪額外獲得 <strong>+18 賽道加分</strong>（最高 +36 pts）。
          </p>

          <div className="track-svg-wrap" style={{ marginTop: 0, marginBottom: 14 }}>
            <svg viewBox="0 0 800 138" width="100%" height="138" aria-label="1v1 雙車並道賽道">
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

              <text x="34" y="23" fontSize="11" fontWeight="700" fill="#ffffff">
                第一跑道：{state.teamName} ({state.carVersion})
              </text>
              <line x1="30" y1="47" x2="762" y2="47" stroke="#f5c84b" strokeWidth="2" />
              <g transform={`translate(${30 + koPlayerProg * 658}, 23)`}>
                <SprintCarSvg
                  bodyColor={state.livery?.primaryColor ?? '#fbf6ec'}
                  accentColor={state.livery?.accentColor ?? '#e05328'}
                  livery={state.livery}
                  running={koRunning}
                  thrustActive={koRunning && koPlayerProg < 0.72}
                />
              </g>

              <text x="34" y="75" fontSize="11" fontWeight="700" fill="#fecaca">
                第二跑道：{koRound === 1 ? '半決賽強敵' : '決賽頭號對手'}
              </text>
              <line x1="30" y1="99" x2="762" y2="99" stroke="#94a3b8" strokeWidth="2" />
              <g transform={`translate(${30 + koOppProg * 658}, 75)`}>
                <SprintCarSvg
                  bodyColor="#dc2626"
                  accentColor="#f5c84b"
                  running={koRunning}
                  thrustActive={koRunning && koOppProg < 0.72}
                  isRival
                />
              </g>
            </svg>
          </div>

          {/* 4-cell live 20m knockout telemetry strip */}
          {(() => {
            const latestKo = koRounds[koRounds.length - 1];
            const koGapText = koRunning
              ? `${koLiveGapSec <= 0 ? '領先' : '落後'} ${Math.abs(koLiveGapSec).toFixed(3)}s · ${
                  koPlayerProg < 0.72 ? 'CO2 推進' : '慣性滑行'
                }`
              : latestKo
                ? `${latestKo.won ? '領先' : '落後'} ${Math.abs(
                    latestKo.playerTime - latestKo.opponentTime
                  ).toFixed(3)}s`
                : 'CO2 氣瓶待機';
            return (
              <div className="sprint-telemetry-strip summary-grid-4" style={{ marginBottom: 12 }}>
                <div className="telemetry-cell panel-muted">
                  <div className="resource-label">淘汰賽輪次</div>
                  <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
                    第 {koRound} / 2 輪
                  </div>
                </div>
                <div className="telemetry-cell panel-muted">
                  <div className="resource-label">推進距離</div>
                  <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
                    {(koPlayerProg * 20).toFixed(1)} m / 20.0 m
                  </div>
                </div>
                <div className="telemetry-cell panel-muted">
                  <div className="resource-label">即時車速</div>
                  <div className="telemetry-val mono" style={{ fontSize: 16, fontWeight: 900 }}>
                    {koRunning || koPlayerProg >= 1 ? `${koSpeedMs.toFixed(1)} m/s` : '0.0 m/s'}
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
                        !koRunning && latestKo
                          ? latestKo.won
                            ? 'var(--ok)'
                            : 'var(--danger)'
                          : 'var(--ink)',
                    }}
                  >
                    {koGapText}
                  </div>
                </div>
              </div>
            );
          })()}

          {!koRunning && koRounds.length > 0 && (() => {
            const latestKo = koRounds[koRounds.length - 1];
            const koGap = latestKo.playerTime - latestKo.opponentTime;
            const absKoGap = Math.abs(koGap);
            const clampedGap = Math.max(-0.08, Math.min(0.08, koGap));
            const pPhotoX = koGap <= 0 ? 228 : Math.max(150, 228 - clampedGap * 900);
            const oPhotoX = koGap > 0 ? 228 : Math.max(150, 228 + clampedGap * 900);
            const isClose = absKoGap < 0.035;
            return (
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
                    第 {latestKo.round} 輪高速攝影判讀 (Photo-Finish · 20.000m)
                  </strong>
                  <span
                    className={`tag ${
                      latestKo.won ? 'tag-ok' : isClose ? 'tag-gold' : 'tag-danger'
                    }`}
                  >
                    {latestKo.won ? 'WIN' : isClose ? 'CLOSE FINISH' : 'FINISH'}
                  </span>
                </div>
                <svg
                  viewBox="0 0 360 66"
                  width="100%"
                  height="66"
                  aria-label="淘汰賽終點線高速攝影定格"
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
                  <g transform={`translate(${pPhotoX}, 5)`}>
                    <SprintCarSvg
                      bodyColor={state.livery?.primaryColor ?? '#fbf6ec'}
                      accentColor={state.livery?.accentColor ?? '#e05328'}
                      livery={state.livery}
                      running={false}
                    />
                  </g>
                  <line x1="12" y1="53" x2="348" y2="53" stroke="#94a3b8" strokeWidth="1.5" />
                  <g transform={`translate(${oPhotoX}, 32)`}>
                    <SprintCarSvg
                      bodyColor="#dc2626"
                      accentColor="#f5c84b"
                      running={false}
                      isRival
                    />
                  </g>
                </svg>
                <div className="mono" style={{ fontSize: 12.5 }}>
                  我方 <strong>{latestKo.playerTime.toFixed(3)}s</strong> vs{' '}
                  {latestKo.opponentName} <strong>{latestKo.opponentTime.toFixed(3)}s</strong>（差距{' '}
                  <strong>
                    {latestKo.won ? '-' : '+'}
                    {absKoGap.toFixed(3)}s
                  </strong>
                  ）
                </div>
              </div>
            );
          })()}

          {koRounds.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {koRounds.map((kr) => (
                <div
                  key={kr.round}
                  className={`scrut-row ${kr.won ? 'scrut-PASS' : 'scrut-FAIL'}`}
                >
                  <div>
                    <strong>
                      第 {kr.round} 輪 vs {kr.opponentName}
                    </strong>
                    <div className="mono" style={{ fontSize: 12, color: '#475569' }}>
                      我方 {kr.playerTime.toFixed(3)}s vs 對手 {kr.opponentTime.toFixed(3)}s
                    </div>
                  </div>
                  <span className={`tag ${kr.won ? 'tag-ok' : 'tag-danger'}`}>
                    {kr.won ? 'WIN (+18 pts)' : 'LOST (+0)'}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
              目前淘汰賽加分：+{koRounds.filter((r) => r.won).length * 18} pts
            </div>

            {koRounds.length < 2 ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={koRunning}
                onClick={() => {
                  const nextRound = (koRounds.length + 1) as 1 | 2;
                  setKoRound(nextRound);
                  runKnockoutRound(nextRound);
                }}
              >
                {koRunning
                  ? '並道衝刺中...'
                  : `發車！第 ${koRounds.length + 1} 輪對決`}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  sound.play('click');
                  setStage('qa');
                }}
              >
                進入評審快問快答
              </button>
            )}
          </div>
        </div>
      )}

      {stage === 'qa' && (
        <div>
          <div className="tabular" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
            第 {qIdx + 1} / {questions.length} 題・{questions[qIdx].category}
          </div>
          <p style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px' }}>
            {questions[qIdx].prompt}
          </p>

          <div className="choice-list">
            {questions[qIdx].options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="choice-btn"
                disabled={lastOption !== null}
                onClick={() => answerJudge(opt)}
                style={{
                  borderColor:
                    lastOption?.id === opt.id ? '#16324f' : undefined,
                  background:
                    lastOption?.id === opt.id ? '#f0f4f8' : undefined,
                }}
              >
                <span className="choice-label" style={{ fontSize: 14 }}>
                  {opt.label}
                </span>
              </button>
            ))}
          </div>

          {lastOption && (
            <div className="panel-muted" style={{ marginTop: 14, borderColor: '#16324f' }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                評審反饋（本題獲得 {Math.round(lastOption.scoreRatio * 40)} / 40 分）
              </div>
              <div style={{ fontSize: 13, marginBottom: 12 }}>
                {lastOption.commentary}
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={nextQuestionOrResults}
              >
                {qIdx + 1 < questions.length ? '下一題' : '查看比賽總分榜'}
              </button>
            </div>
          )}
        </div>
      )}

      {stage === 'results' && raceResult && (
        <div>
          <div className="ending-hero" style={{ marginBottom: 12 }}>
            <TrophyGraphic
              tier={
                raceResult.rank === 1
                  ? 'gold'
                  : raceResult.rank === 2
                    ? 'silver'
                    : raceResult.rank === 3
                      ? 'bronze'
                      : 'silver'
              }
              size={54}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckeredEmblem size={24} />
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {raceResult.stage === 'world' ? '世界總決賽' : '港澳區賽'}官方成績公佈 —{' '}
                {state.teamName} 排名 P{raceResult.rank}
              </div>
            </div>
          </div>

          <div className="summary-grid-4" style={{ marginBottom: 14 }}>
            <div className="panel-muted">
              <div className="resource-label">最終排名 RANK</div>
              <div className="mono" style={{ fontSize: 22, fontWeight: 900 }}>
                P{raceResult.rank} / 8
              </div>
            </div>
            <div className="panel-muted">
              <div className="resource-label">官方總分 (1000滿分)</div>
              <div className="mono" style={{ fontSize: 22, fontWeight: 900 }}>
                {raceResult.totalScore} pts
              </div>
            </div>
            <div className="panel-muted">
              <div className="resource-label">20m 衝線成績</div>
              <div className="mono" style={{ fontSize: 22, fontWeight: 900 }}>
                {raceResult.combinedTime.toFixed(3)}s
              </div>
            </div>
            <div className="panel-muted">
              <div className="resource-label">淘汰賽加分 / 扣分</div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 900 }}>
                <span style={{ color: 'var(--ok)' }}>
                  +{raceResult.knockoutBonus ?? 0}
                </span>
                {' / '}
                <span
                  style={{
                    color:
                      raceResult.scrutineeringPenalty + raceResult.debtPenalty > 0
                        ? 'var(--danger)'
                        : 'var(--ink)',
                  }}
                >
                  -{raceResult.scrutineeringPenalty + raceResult.debtPenalty}
                </span>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 14, fontSize: 13 }}>
            <strong>分項得分：</strong>
            <span className="mono">
              賽道 {raceResult.trackScore}/320（含淘汰賽 +{raceResult.knockoutBonus ?? 0}） · 工程檔案 {raceResult.portfolioScore}/260 · 展位與企業 {raceResult.enterpriseScore}/220 · 簡報與答辯 {raceResult.verbalScore}/200
            </span>
          </div>

          {raceResult.awards.length > 0 && (
            <div style={{ marginBottom: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {raceResult.awards.map((aw) => (
                <span key={aw} className="tag tag-gold">
                  獎項：{aw}
                </span>
              ))}
            </div>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>名次</th>
                  <th>車隊名稱</th>
                  <th>20m 成績</th>
                  <th>賽道</th>
                  <th>D&E</th>
                  <th>企業展位</th>
                  <th>簡報</th>
                  <th>罰分</th>
                  <th>總分</th>
                </tr>
              </thead>
              <tbody className="mono">
                {raceResult.leaderboard.map((row, idx) => (
                  <tr
                    key={row.teamName}
                    className={row.isPlayer ? 'player-row' : ''}
                  >
                    <td>
                      <span
                        className={`tag ${
                          idx === 0
                            ? 'tag-gold'
                            : idx === 1
                              ? 'tag-silver'
                              : idx === 2
                                ? 'tag-bronze'
                                : ''
                        }`}
                      >
                        P{idx + 1}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--sans)' }}>
                      {row.teamName}
                    </td>
                    <td>{row.trackTime.toFixed(3)}s</td>
                    <td>{row.trackScore}</td>
                    <td>{row.portfolioScore}</td>
                    <td>{row.enterpriseScore}</td>
                    <td>{row.verbalScore}</td>
                    <td>{row.penalty > 0 ? `-${row.penalty}` : '0'}</td>
                    <td>
                      <strong>{row.totalScore}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              marginTop: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700 }}>
              {!isWorldFinals && raceResult.qualifiedForWorld
                ? '恭喜打進港澳區賽前三名！取得世界總決賽代表權！'
                : !isWorldFinals
                  ? '未能打進前三名，本賽季將於港澳區賽後結算。'
                  : '世界總決賽全部賽程完畢！'}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                sound.play('click');
                onFinishRaceDay(raceResult);
              }}
            >
              {!isWorldFinals && raceResult.qualifiedForWorld
                ? '晉級世界總決賽（第 17 至 24 週）'
                : '進入賽季最終結算'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
