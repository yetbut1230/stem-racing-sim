import { useEffect, useState } from 'react';
import {
  DEFAULT_TUNING,
  LIVERY_ACCENT_COLORS,
  LIVERY_PATTERNS,
  LIVERY_PRIMARY_COLORS,
  normalizeRacingNumber,
} from '../data/livery.ts';
import { SPONSOR_CONTRACTS } from '../data/sponsors.ts';
import {
  calculateTrackTime,
  estimateTrackTime,
  evaluateScrutineering,
} from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import { CarShowcaseStage } from './CarShowcaseStage.tsx';
import { UiIcon } from './Graphics.tsx';
import type {
  CarTuning,
  GameState,
  LiveryConfig,
  LiveryPattern,
} from '../types.ts';

interface StudioCustomPanelProps {
  state: GameState;
  onUpdateLivery: (patch: Partial<LiveryConfig>) => void;
  onUpdateTuning: (patch: Partial<CarTuning>) => void;
}

const SCRUT_SHORT_LABELS: Record<string, string> = {
  weight: '賽車總重',
  exclusion: '鼻錐禁區',
  chamber: 'CO2 壁厚',
  wheels_drawings: '輪組尺寸',
  wheels: '輪組尺寸',
};

function PatternMiniPreview({
  pattern,
  primary,
  accent,
}: {
  pattern: LiveryPattern;
  primary: string;
  accent: string;
}) {
  return (
    <svg
      width="68"
      height="24"
      viewBox="0 0 68 24"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', borderRadius: 6, border: '1.5px solid #2a211b' }}
    >
      <rect x="0" y="0" width="68" height="24" fill={primary} />
      {pattern === 'stripe' && (
        <>
          <rect x="0" y="7" width="68" height="3.5" fill={accent} />
          <rect x="0" y="13.5" width="68" height="3.5" fill={accent} />
        </>
      )}
      {pattern === 'chevron' && (
        <>
          <polygon points="10,24 22,12 10,0 19,0 31,12 19,24" fill={accent} />
          <polygon points="32,24 44,12 32,0 41,0 53,12 41,24" fill={accent} />
        </>
      )}
    </svg>
  );
}

export function StudioCustomPanel({
  state,
  onUpdateLivery,
  onUpdateTuning,
}: StudioCustomPanelProps) {
  const livery = state.livery;
  const tuning = state.tuning;
  const [numberDraft, setNumberDraft] = useState(livery.racingNumber);

  useEffect(() => {
    setNumberDraft(livery.racingNumber);
  }, [livery.racingNumber]);

  const activeSponsorDecals = (state.activeSponsors ?? [])
    .filter((s) => s.status === 'active')
    .map((s) => SPONSOR_CONTRACTS.find((c) => c.id === s.contractId)?.shortCode)
    .filter((code): code is string => Boolean(code));

  const estTime = estimateTrackTime(state);
  const baseWeight =
    state.baseCarWeight ??
    Math.round((state.carWeight - tuning.ballastShift) * 10) / 10;
  const baseTime = calculateTrackTime(
    {
      ...state,
      tuning: DEFAULT_TUNING,
      carWeight: Math.max(46.0, baseWeight),
    },
    0.175,
    false
  ).combinedTime;
  const timeDelta = Math.round((estTime - baseTime) * 1000) / 1000;

  const scrutChecks = evaluateScrutineering(state);
  const scrutPenalty = scrutChecks.reduce((sum, c) => sum + c.penalty, 0);
  const weightSafe = state.carWeight >= 50.0 && state.carWeight <= 60.0;
  const isDefaultTuning =
    tuning.noseLength === 0 &&
    tuning.wingAngle === 0 &&
    tuning.ballastShift === 0;

  const handleNumberStep = (delta: number) => {
    const current = Number.parseInt(livery.racingNumber, 10) || 11;
    const next = Math.max(1, Math.min(99, current + delta));
    sound.play('paint');
    onUpdateLivery({ racingNumber: normalizeRacingNumber(String(next)) });
  };

  const commitNumberDraft = (raw: string) => {
    const normalized = normalizeRacingNumber(raw);
    setNumberDraft(normalized);
    if (normalized !== livery.racingNumber) {
      sound.play('paint');
      onUpdateLivery({ racingNumber: normalized });
    }
  };

  return (
    <div className="studio-custom-wrap">
      <div className="section-header">
        <div>
          <h2 className="section-title">車隊塗裝與參數化 CAD 調校工坊</h2>
          <span className="section-tag">
            即時調整車殼主色、拉花、車號及氣動配重幾何，3D 展台與檢錄預測同步更新
          </span>
        </div>
        <span className="tag tag-gold tabular">
          車號 #{livery.racingNumber}
        </span>
      </div>

      <div className="studio-custom-grid">
        {/* Left: Live 3D Stage & Engineering Readout */}
        <div className="studio-preview-col">
          <div className="mat-car-bench" style={{ paddingBottom: 14 }}>
            <CarShowcaseStage
              aero={state.stats.aero}
              mfg={state.stats.mfg}
              carWeight={state.carWeight}
              flags={state.flags}
              equippedParts={state.equippedParts}
              carVersion={state.carVersion}
              compact
              livery={livery}
              tuning={tuning}
              sponsorDecals={activeSponsorDecals}
            />
          </div>

          <div className="studio-telemetry-card">
            <div className="studio-telemetry-grid tabular">
              <div className="studio-tele-cell">
                <span className="resource-label">預估 20m 成績</span>
                <strong style={{ fontSize: 18, color: '#0284c7' }}>
                  {estTime.toFixed(3)}s
                </strong>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 800,
                    color:
                      timeDelta < 0
                        ? 'var(--ok)'
                        : timeDelta > 0
                          ? 'var(--danger)'
                          : 'var(--ink-muted)',
                  }}
                >
                  {timeDelta === 0
                    ? '調校基準線'
                    : `${timeDelta > 0 ? '+' : ''}${timeDelta.toFixed(3)}s`}
                </span>
              </div>

              <div className="studio-tele-cell">
                <span className="resource-label">實車總重</span>
                <strong
                  style={{
                    fontSize: 18,
                    color: weightSafe ? 'var(--ok)' : 'var(--danger)',
                  }}
                >
                  {state.carWeight.toFixed(1)} g
                </strong>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: weightSafe ? 'var(--ok)' : 'var(--danger)',
                  }}
                >
                  {weightSafe ? '合規 50.0–60.0g' : '低於 50.0g 警示'}
                </span>
              </div>

              <div className="studio-tele-cell">
                <span className="resource-label">檢錄預檢</span>
                <strong
                  style={{
                    fontSize: 18,
                    color: scrutPenalty === 0 ? 'var(--ok)' : 'var(--warn)',
                  }}
                >
                  {scrutPenalty === 0 ? '全綠過關' : `-${scrutPenalty} 分`}
                </strong>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  {scrutChecks.filter((c) => c.status === 'PASS').length} / {scrutChecks.length} 項 PASS
                </span>
              </div>
            </div>

            <div className="studio-scrut-chips">
              {scrutChecks.map((check) => (
                <span
                  key={check.id}
                  className={`tag ${
                    check.status === 'PASS'
                      ? 'tag-ok'
                      : check.status === 'WARN'
                        ? 'tag-gold'
                        : 'tag-danger'
                  }`}
                  title={check.detail}
                >
                  {check.status === 'PASS' && <UiIcon name="check" size={11} />}
                  {check.status !== 'PASS' && <UiIcon name="warning" size={11} />}
                  <span>
                    {SCRUT_SHORT_LABELS[check.id] ?? check.label}：{check.spec}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Livery Swatches, Pattern, Racing Number & CAD Sliders */}
        <div className="studio-controls-col">
          <div className="studio-control-box">
            <div className="studio-box-head">
              <strong>車身主色塗裝</strong>
              <span className="section-tag">
                {LIVERY_PRIMARY_COLORS.find((c) => c.hex === livery.primaryColor)?.name ??
                  livery.primaryColor}
              </span>
            </div>
            <div className="swatch-row">
              {LIVERY_PRIMARY_COLORS.map((c) => {
                const active = livery.primaryColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    className={`swatch-btn ${active ? 'active' : ''}`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={`主色：${c.name}`}
                    title={c.name}
                    onClick={() => {
                      sound.play('paint');
                      onUpdateLivery({ primaryColor: c.hex });
                    }}
                  />
                );
              })}
            </div>

            <div className="studio-box-head" style={{ marginTop: 10 }}>
              <strong>拉花與細節輔色</strong>
              <span className="section-tag">
                {LIVERY_ACCENT_COLORS.find((c) => c.hex === livery.accentColor)?.name ??
                  livery.accentColor}
              </span>
            </div>
            <div className="swatch-row">
              {LIVERY_ACCENT_COLORS.map((c) => {
                const active = livery.accentColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    className={`swatch-btn ${active ? 'active' : ''}`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={`輔色：${c.name}`}
                    title={c.name}
                    onClick={() => {
                      sound.play('paint');
                      onUpdateLivery({ accentColor: c.hex });
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div className="studio-control-box">
            <div className="studio-box-head">
              <strong>拉花幾何與車號設定</strong>
              <div className="racing-num-control">
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-label="車號減一"
                  onClick={() => handleNumberStep(-1)}
                >
                  -
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  aria-label="賽車號碼"
                  className="racing-num-input tabular"
                  value={numberDraft}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                    setNumberDraft(digits);
                    if (digits.length === 2 && digits !== '00') {
                      const normalized = normalizeRacingNumber(digits);
                      if (normalized !== livery.racingNumber) {
                        sound.play('paint');
                        onUpdateLivery({ racingNumber: normalized });
                      }
                    }
                  }}
                  onBlur={() => commitNumberDraft(numberDraft)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-label="車號加一"
                  onClick={() => handleNumberStep(1)}
                >
                  +
                </button>
              </div>
            </div>

            <div className="pattern-grid">
              {LIVERY_PATTERNS.map((pat) => {
                const active = livery.pattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    className={`pattern-card-btn ${active ? 'active' : ''}`}
                    onClick={() => {
                      sound.play('paint');
                      onUpdateLivery({ pattern: pat.id });
                    }}
                  >
                    <PatternMiniPreview
                      pattern={pat.id}
                      primary={livery.primaryColor}
                      accent={livery.accentColor}
                    />
                    <span className="pattern-card-name">{pat.name}</span>
                    <span className="pattern-card-hint">{pat.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="studio-control-box">
            <div className="studio-box-head">
              <strong>參數化 CAD 微調滑桿</strong>
              <button
                type="button"
                className="btn-craft"
                disabled={isDefaultTuning}
                onClick={() => {
                  sound.play('click');
                  onUpdateTuning({ ...DEFAULT_TUNING });
                }}
              >
                重設預設值
              </button>
            </div>

            <div className="slider-stack">
              <label className="slider-row">
                <div className="slider-label-line">
                  <span>鼻錐長度延伸</span>
                  <span className="tabular">
                    {tuning.noseLength > 0 ? '+' : ''}
                    {tuning.noseLength.toFixed(1)} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={-2}
                  max={2}
                  step={0.5}
                  value={tuning.noseLength}
                  onChange={(e) =>
                    onUpdateTuning({ noseLength: Number(e.target.value) })
                  }
                />
                <div className="slider-scale-hints">
                  <span>-2.0 短鼻（餘量寬裕）</span>
                  <span>+2.0 長鼻（降風阻／吃禁區公差）</span>
                </div>
              </label>

              <label className="slider-row">
                <div className="slider-label-line">
                  <span>前／尾翼攻角</span>
                  <span className="tabular">
                    {tuning.wingAngle > 0 ? '+' : ''}
                    {tuning.wingAngle.toFixed(1)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-2}
                  max={2}
                  step={0.5}
                  value={tuning.wingAngle}
                  onChange={(e) =>
                    onUpdateTuning({ wingAngle: Number(e.target.value) })
                  }
                />
                <div className="slider-scale-hints">
                  <span>-2.0° 低阻平切</span>
                  <span>+2.0° 高下壓力穩定</span>
                </div>
              </label>

              <label className="slider-row">
                <div className="slider-label-line">
                  <span>鎢塊配重增減</span>
                  <span className="tabular">
                    {tuning.ballastShift > 0 ? '+' : ''}
                    {tuning.ballastShift.toFixed(1)} g
                  </span>
                </div>
                <input
                  type="range"
                  min={-1.5}
                  max={2.5}
                  step={0.1}
                  value={tuning.ballastShift}
                  onChange={(e) =>
                    onUpdateTuning({ ballastShift: Number(e.target.value) })
                  }
                />
                <div className="slider-scale-hints">
                  <span>-1.5g 極致減重</span>
                  <span>+2.5g 安全保底配重</span>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
