import { useEffect, useRef, useState } from 'react';
import { DIFFICULTY_LEVELS } from '../data/achievements.ts';
import { CREW_CANDIDATES } from '../data/crew.ts';
import { TALENTS } from '../data/talents.ts';
import { drawTalents, estimateTrackTime, STAT_LABELS } from '../engine/simulation.ts';
import { sound } from '../engine/sound.ts';
import {
  CarProfileGraphic,
  CrewAvatarGraphic,
  StatIcon,
  UiIcon,
} from './Graphics.tsx';
import type {
  ActiveRunSave,
  ChallengeFlags,
  CrewMember,
  DifficultyLevel,
  StatKey,
  Stats,
  Talent,
  TalentTier,
  WeeklyActionId,
} from '../types.ts';

interface SetupScreenProps {
  onStart: (
    teamName: string,
    selectedTalents: Talent[],
    allocatedPoints: Stats,
    extraBudgetUnits: number,
    difficulty: DifficultyLevel,
    challenges: ChallengeFlags,
    selectedCrew: CrewMember[]
  ) => void;
  activeSave?: ActiveRunSave | null;
  onResumeSave?: () => void;
  onDiscardSave?: () => void;
}

const STAT_KEYS: StatKey[] = [
  'aero',
  'mfg',
  'compliance',
  'portfolio',
  'presentation',
];

const TIER_LABELS: Record<TalentTier, string> = {
  epic: 'EPIC',
  rare: 'RARE',
  common: 'COMMON',
  cursed: 'CURSED',
};

const SPECIALTY_LABELS: Record<WeeklyActionId, string> = {
  aero_rd: '氣動研發',
  cnc_mfg: 'CNC 加工',
  track_test: '跑道實測',
  docs_pit: '檔案展位',
  sponsor: '贊助公關',
  rest: '休整恢復',
};

const TOTAL_POOL = 20;

type SetupStep = 1 | 2 | 3 | 4;

export function SetupScreen({
  onStart,
  activeSave = null,
  onResumeSave,
  onDiscardSave,
}: SetupScreenProps) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [step, setStep] = useState<SetupStep>(1);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');
  const [challenges, setChallenges] = useState<ChallengeFlags>({
    zeroBudget: false,
    sub1s: false,
  });
  const [teamName, setTeamName] = useState('Team Infinity #11');

  // Step 2: 10-pick-6 crew
  const [pickedCrewIds, setPickedCrewIds] = useState<string[]>([]);

  // Step 3: Talents (24-pick-3 in easy, 5-pick-3 in normal/hard)
  const [pool, setPool] = useState<Talent[]>(() => drawTalents(5, 'normal'));
  const [flippedCount, setFlippedCount] = useState(0);
  const [pickedTalentIds, setPickedTalentIds] = useState<string[]>([]);
  const [tierFilter, setTierFilter] = useState<'all' | TalentTier>('all');

  // Step 4: 20-pt allocation
  const [alloc, setAlloc] = useState<Stats>({
    aero: 4,
    mfg: 4,
    compliance: 4,
    portfolio: 4,
    presentation: 4,
  });
  const [extraBudgetUnits, setExtraBudgetUnits] = useState(0);
  const flipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (difficulty === 'easy') {
      setFlippedCount(pool.length);
      return;
    }
    if (flippedCount >= pool.length) return;
    flipTimerRef.current = window.setTimeout(() => {
      setFlippedCount((c) => c + 1);
      sound.play('flip');
    }, 95);
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, [flippedCount, pool.length, difficulty]);

  const handleChangeDifficulty = (nextDiff: DifficultyLevel) => {
    sound.play('click');
    setDifficulty(nextDiff);
    setPickedTalentIds([]);
    if (nextDiff === 'easy') {
      const fullPool = drawTalents(24, 'easy');
      setPool(fullPool);
      setFlippedCount(fullPool.length);
    } else {
      setPool(drawTalents(5, nextDiff));
      setFlippedCount(0);
    }
  };

  const revealAll = () => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
    }
    setFlippedCount(pool.length);
    sound.play('click');
  };

  const redrawTalents = () => {
    if (difficulty === 'easy') return;
    sound.play('flip');
    setPool(drawTalents(5, difficulty));
    setPickedTalentIds([]);
    setFlippedCount(0);
  };

  const toggleCrew = (id: string) => {
    sound.play('click');
    setPickedCrewIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  };

  const quickFillBalancedCrew = () => {
    sound.play('equip');
    setPickedCrewIds(['leo', 'ho', 'chloe', 'him', 'zoe', 'marcus']);
  };

  const toggleTalent = (id: string, revealed: boolean) => {
    if (!revealed) return;
    sound.play('click');
    setPickedTalentIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const usedPoints =
    STAT_KEYS.reduce((sum, k) => sum + alloc[k], 0) + extraBudgetUnits;
  const remainingPoints = TOTAL_POOL - usedPoints;

  const adjustStat = (key: StatKey, delta: number) => {
    if (delta > 0 && remainingPoints <= 0) return;
    if (delta < 0 && alloc[key] <= 0) return;
    sound.play('click');
    setAlloc((prev) => ({ ...prev, [key]: prev[key] + delta }));
  };

  const adjustBudgetUnit = (delta: number) => {
    if (delta > 0 && remainingPoints <= 0) return;
    if (delta < 0 && extraBudgetUnits <= 0) return;
    sound.play('click');
    setExtraBudgetUnits((prev) => prev + delta);
  };

  const selectedCrew = CREW_CANDIDATES.filter((c) =>
    pickedCrewIds.includes(c.id)
  );
  const selectedTalents = (difficulty === 'easy' ? TALENTS : pool).filter((t) =>
    pickedTalentIds.includes(t.id)
  );
  const hasCursedSelected = selectedTalents.some((t) => t.tier === 'cursed');
  const cursedRuleOk = difficulty !== 'hard' || hasCursedSelected;

  const crewReady = selectedCrew.length === 6;
  const talentsReady = selectedTalents.length === 3 && cursedRuleOk;
  const pointsReady = remainingPoints === 0;
  const canStart = crewReady && talentsReady && pointsReady;

  const baseCash = challenges.zeroBudget
    ? 800
    : difficulty === 'easy'
      ? 5000
      : 4000;

  const filteredPool =
    difficulty === 'easy' && tierFilter !== 'all'
      ? pool.filter((t) => t.tier === tierFilter)
      : pool;

  const previewAero =
    20 +
    alloc.aero +
    (challenges.sub1s ? 8 : 0) +
    selectedCrew.reduce((s, c) => s + (c.effects.stats?.aero ?? 0), 0) +
    selectedTalents.reduce((s, t) => s + (t.effects.stats?.aero ?? 0), 0);
  const previewMfg =
    20 +
    alloc.mfg +
    (challenges.sub1s ? 8 : 0) +
    selectedCrew.reduce((s, c) => s + (c.effects.stats?.mfg ?? 0), 0) +
    selectedTalents.reduce((s, t) => s + (t.effects.stats?.mfg ?? 0), 0);
  const previewBudget =
    baseCash +
    extraBudgetUnits * 350 +
    selectedCrew.reduce((s, c) => s + (c.effects.budget ?? 0), 0) +
    selectedTalents.reduce((s, t) => s + (t.effects.budget ?? 0), 0);

  const savedGame = activeSave?.gameState ?? null;
  const savedEstTime = savedGame ? estimateTrackTime(savedGame) : null;

  return (
    <div className="setup-grid setup-with-sticky">
      {savedGame && (
        <div
          className="resume-season-card panel"
          style={{
            background: '#fff3d6',
            borderColor: 'var(--ink)',
            boxShadow: '0 5px 0 var(--card-brass)',
            marginBottom: 0,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span className="tag tag-gold">自動存檔偵測</span>
              <strong style={{ fontSize: 16 }}>{savedGame.teamName}</strong>
              <span className="version-sticker">{savedGame.carVersion}</span>
            </div>
            <div className="tabular" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', fontSize: 13, fontWeight: 700, color: 'var(--ink-muted)' }}>
              <span>進度：第 {savedGame.week} / {savedGame.maxWeek} 週</span>
              <span>經費：HK${savedGame.budget.toLocaleString()}</span>
              <span>預估 20m：{savedEstTime !== null ? `${savedEstTime.toFixed(3)}s` : '--.--s'}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onResumeSave?.();
              }}
            >
              繼續上次賽季
            </button>

            {!confirmDiscard ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  sound.play('click');
                  setConfirmDiscard(true);
                }}
              >
                放棄舊檔重新開局
              </button>
            ) : (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--danger)' }}>
                  確定清除存檔？
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    setConfirmDiscard(false);
                    onDiscardSave?.();
                  }}
                >
                  確認清除
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    sound.play('click');
                    setConfirmDiscard(false);
                  }}
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stepper Navigation */}
      <div className="setup-stepper" role="tablist" aria-label="開局建隊步驟">
        {[
          { num: 1 as SetupStep, title: '一・難度與立項', ok: true },
          {
            num: 2 as SetupStep,
            title: `二・招募隊員 (${selectedCrew.length}/6)`,
            ok: crewReady,
          },
          {
            num: 3 as SetupStep,
            title: `三・抽取天賦牌 (${selectedTalents.length}/3)`,
            ok: talentsReady,
          },
          {
            num: 4 as SetupStep,
            title: `四・能力配點 (${TOTAL_POOL - remainingPoints}/${TOTAL_POOL})`,
            ok: pointsReady,
          },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            className={`step-tab-btn ${step === item.num ? 'active' : ''} ${
              item.ok ? 'ready' : ''
            }`}
            onClick={() => {
              sound.play('click');
              setStep(item.num);
            }}
          >
            <span>{item.title}</span>
            <span className="step-dot">
              {item.ok ? <UiIcon name="check" size={14} /> : '·'}
            </span>
          </button>
        ))}
      </div>

      {/* STEP 1: Difficulty, Challenges & Team Name */}
      {step === 1 && (
        <div key="step-1" className="panel stage-tab-view">
          <div className="section-header">
            <h2 className="section-title">第一步：選擇賽季難度、附加挑戰與車隊名稱</h2>
            <span className="section-tag">開局設定工單</span>
          </div>

          <div className="mode-grid" style={{ marginBottom: 14 }}>
            {DIFFICULTY_LEVELS.map((d) => {
              const active = difficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  className={`ivory-game-card ${active ? 'selected' : ''}`}
                  onClick={() => handleChangeDifficulty(d.id)}
                >
                  <div className="playing-card-inner">
                    <div className="talent-card-head">
                      <span
                        className={`tag ${
                          d.id === 'easy'
                            ? 'tag-ok'
                            : d.id === 'hard'
                              ? 'tag-danger'
                              : 'tag-rare'
                        }`}
                      >
                        {d.badge}
                      </span>
                      {active && (
                        <span className="selected-order-badge">
                          <UiIcon name="check" size={11} /> 已選
                        </span>
                      )}
                    </div>
                    <div style={{ fontFamily: 'var(--font-card)', fontWeight: 700, fontSize: 17, marginTop: 4 }}>
                      {d.name}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      {d.description}
                    </div>
                    <div className="tabular" style={{ marginTop: 'auto', paddingTop: 6, fontSize: 11.5, fontWeight: 800, color: 'var(--mat-green)' }}>
                      {d.ruleHint}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="challenge-toggle-row" style={{ marginBottom: 16 }}>
            <label className={`challenge-pill ${challenges.zeroBudget ? 'active' : ''}`}>
              <input
                type="checkbox"
                checked={challenges.zeroBudget}
                onChange={(e) => {
                  sound.play('click');
                  setChallenges((p) => ({ ...p, zeroBudget: e.target.checked }));
                }}
              />
              <span style={{ marginLeft: 8 }}>
                <strong>附加挑戰：零預算地獄開局</strong>（初始資金壓縮至 HK$800，CNC 與部件費 ×1.2）
              </span>
            </label>
            <label className={`challenge-pill ${challenges.sub1s ? 'active' : ''}`}>
              <input
                type="checkbox"
                checked={challenges.sub1s}
                onChange={(e) => {
                  sound.play('click');
                  setChallenges((p) => ({ ...p, sub1s: e.target.checked }));
                }}
              />
              <span style={{ marginLeft: 8 }}>
                <strong>附加挑戰：極速破秒調校</strong>（氣動與製造 +8，初始車重 -1.5g 衝刺小於 1.000 秒）
              </span>
            </label>
          </div>

          <div className="setup-hero-row">
            <div>
              <label
                htmlFor="team-name-input"
                style={{ display: 'block', fontSize: 13.5, fontWeight: 800, marginBottom: 6 }}
              >
                車隊名稱
              </label>
              <input
                id="team-name-input"
                className="input-field"
                value={teamName}
                maxLength={32}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="例如：Team Infinity #11"
              />
              <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
                16 週港澳區賽備戰（含第 8 週校際模擬測速賽），區賽前 3 名晉級第 17 至 24 週世界總決賽。
              </p>
            </div>
            <div className="car-preview-box">
              <div style={{ fontSize: 12, fontWeight: 800, color: '#d7ebe4', marginBottom: 4 }}>
                基礎車身草模 V.1 預覽
              </div>
              <CarProfileGraphic
                aero={previewAero}
                mfg={previewMfg}
                carWeight={challenges.sub1s ? 54.0 : 55.5}
                flags={[]}
                carVersion="V.1"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: 10-pick-6 Polaroid Crew Recruitment */}
      {step === 2 && (
        <div key="step-2" className="panel stage-tab-view">
          <div className="section-header">
            <div>
              <h2 className="section-title">
                第二步：招募滿編 6 人車隊（10 位候選人選 6 位）
              </h2>
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                每位隊員都有專屬優點與缺點，每週也會駐場在不同行動手牌上協助團隊。
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={`tag ${crewReady ? 'tag-ok' : 'tag-rare'} tabular`}>
                已招募 {selectedCrew.length} / 6
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={quickFillBalancedCrew}
              >
                一鍵推薦六人組
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={pickedCrewIds.length === 0}
                onClick={() => {
                  sound.play('click');
                  setPickedCrewIds([]);
                }}
              >
                清空重選
              </button>
            </div>
          </div>

          <div className="crew-draft-bar">
            {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
              const member = selectedCrew[slotIdx];
              return (
                <div
                  key={slotIdx}
                  className={`crew-draft-slot ${member ? 'filled' : ''}`}
                >
                  {member ? (
                    <>
                      <CrewAvatarGraphic
                        member={member}
                        mood="good"
                        size={34}
                        showPlumbob={false}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 900, fontSize: 12 }}>
                          {member.name}
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                          {member.roleTitle}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-craft"
                        style={{ padding: '2px 6px' }}
                        aria-label={`移除 ${member.name}`}
                        onClick={() => toggleCrew(member.id)}
                      >
                        <UiIcon name="close" size={12} />
                      </button>
                    </>
                  ) : (
                    <span className="tabular" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      席位 #{slotIdx + 1} 待招募
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="crew-pick-grid">
            {CREW_CANDIDATES.map((member) => {
              const idx = pickedCrewIds.indexOf(member.id);
              const isPicked = idx !== -1;
              const specialtyLabel = SPECIALTY_LABELS[member.favAction];

              return (
                <button
                  key={member.id}
                  type="button"
                  className={`polaroid-recruit-card ${isPicked ? 'picked' : ''}`}
                  onClick={() => toggleCrew(member.id)}
                >
                  <div className="crew-pick-head" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <CrewAvatarGraphic
                        member={member}
                        mood={isPicked ? 'great' : 'good'}
                        size={46}
                        showPlumbob={isPicked}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 900, fontSize: 15 }}>
                          {member.name}{' '}
                          <span style={{ fontWeight: 500, fontSize: 12, color: 'var(--ink-muted)' }}>
                            ({member.nickname})
                          </span>
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: member.accentColor }}>
                          {member.roleTitle}
                        </div>
                      </div>
                    </div>
                    {isPicked ? (
                      <span className="selected-order-badge crew-specialty-tag">
                        <UiIcon name="check" size={11} /> 隊員 #{idx + 1}
                      </span>
                    ) : (
                      <span className="tag crew-specialty-tag">擅長：{specialtyLabel}</span>
                    )}
                  </div>

                  <div className="crew-trait-pro">優點：{member.proText}</div>
                  <div className="crew-trait-con">缺點：{member.conText}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 3: Ivory Embossed Talent Cards */}
      {step === 3 && (
        <div key="step-3" className="panel stage-tab-view">
          <div className="section-header">
            <h2 className="section-title">
              {difficulty === 'easy'
                ? '第三步：自由挑選開局天賦牌（簡單模式：全庫 24 選 3）'
                : '第三步：抽取開局天賦牌組（隨機 5 選 3）'}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="tabular" style={{ fontSize: 13.5, fontWeight: 800 }}>
                已選 {pickedTalentIds.length} / 3
              </span>
              {difficulty !== 'easy' && flippedCount < pool.length && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={revealAll}
                >
                  全部翻開天賦牌
                </button>
              )}
              {difficulty !== 'easy' && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={redrawTalents}
                >
                  重新洗牌 5 張
                </button>
              )}
            </div>
          </div>

          {difficulty === 'hard' && (
            <div
              className={`panel-muted ${hasCursedSelected ? 'tag-ok' : 'tag-danger'}`}
              style={{
                marginBottom: 12,
                padding: '9px 12px',
                fontWeight: 800,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <UiIcon name={hasCursedSelected ? 'check' : 'warning'} size={15} />
              <span>
                {hasCursedSelected
                  ? '已符合困難模式規定：選中至少 1 張負面 CURSED 天賦牌。'
                  : '困難模式規定：所選 3 張天賦牌中必須至少包含 1 張 CURSED 負面牌才能開局。'}
              </span>
            </div>
          )}

          {difficulty === 'easy' && (
            <div className="tab-row" style={{ marginBottom: 12 }}>
              {(
                [
                  { id: 'all', label: `全部 (${pool.length})` },
                  { id: 'epic', label: '史詩' },
                  { id: 'rare', label: '稀有' },
                  { id: 'common', label: '標準' },
                  { id: 'cursed', label: '負面詛咒' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn-sm ${tierFilter === f.id ? 'btn-primary' : ''}`}
                  onClick={() => {
                    sound.play('click');
                    setTierFilter(f.id);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <div className="selected-talents-strip" style={{ marginBottom: 12 }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
              已選手牌：
            </span>
            {selectedTalents.length === 0 ? (
              <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                {difficulty === 'easy'
                  ? '從下方全天賦牌組任選 3 張'
                  : '翻開後從下方 5 張天賦牌挑選 3 張'}
              </span>
            ) : (
              selectedTalents.map((t, idx) => (
                <span key={t.id} className={`tag tag-${t.tier}`}>
                  <span>
                    #{idx + 1} {t.name} ({TIER_LABELS[t.tier]})
                  </span>
                  <button
                    type="button"
                    style={{ border: 'none', background: 'transparent', padding: 0, display: 'inline-flex', color: 'inherit' }}
                    aria-label={`移除 ${t.name}`}
                    onClick={() => toggleTalent(t.id, true)}
                  >
                    <UiIcon name="close" size={12} />
                  </button>
                </span>
              ))
            )}
          </div>

          <div className={`talent-grid ${difficulty !== 'easy' ? 'cols-5' : ''}`}>
            {filteredPool.map((talent, idx) => {
              const revealed = difficulty === 'easy' || idx < flippedCount;
              const pickOrder = pickedTalentIds.indexOf(talent.id);
              const isSelected = pickOrder !== -1;

              if (!revealed) {
                return (
                  <button
                    key={talent.id}
                    type="button"
                    className="ivory-game-card"
                    style={{ minHeight: 146, background: '#2d6a5b', color: '#fbf6ec' }}
                    onClick={revealAll}
                  >
                    <div className="playing-card-inner" style={{ justifyContent: 'center', alignItems: 'center', borderColor: 'rgba(200,164,93,0.65)' }}>
                      <span className="tabular" style={{ fontSize: 12.5, fontWeight: 800 }}>
                        天賦牌 #{idx + 1}（點擊翻開）
                      </span>
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={talent.id}
                  type="button"
                  className={`ivory-game-card talent-card-flip-in tier-${talent.tier} ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleTalent(talent.id, revealed)}
                >
                  <div className="playing-card-inner">
                    <div className="talent-card-head">
                      <span className={`tag tag-${talent.tier}`}>
                        {TIER_LABELS[talent.tier]}
                      </span>
                      {isSelected && (
                        <span className="selected-order-badge">
                          <UiIcon name="check" size={11} /> #{pickOrder + 1}
                        </span>
                      )}
                    </div>
                    <div className="talent-name">{talent.name}</div>
                    <div className="talent-summary">{talent.summary}</div>
                    <div className="talent-effect">{talent.effectText}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 4: Initial Attribute Allocation */}
      {step === 4 && (
        <div key="step-4" className="panel stage-tab-view">
          <div className="section-header">
            <h2 className="section-title">第四步：初始資源與 20 點工坊能力配點</h2>
            <span className="tabular" style={{ fontSize: 13.5, fontWeight: 800 }}>
              剩餘配點：{remainingPoints} / {TOTAL_POOL}
            </span>
          </div>

          <div className="stat-alloc-list">
            {STAT_KEYS.map((key) => {
              const crewSum = selectedCrew.reduce(
                (s, c) => s + (c.effects.stats?.[key] ?? 0),
                0
              );
              const talentSum = selectedTalents.reduce(
                (s, t) => s + (t.effects.stats?.[key] ?? 0),
                0
              );
              const challSum =
                challenges.sub1s && (key === 'aero' || key === 'mfg') ? 8 : 0;
              const finalVal = Math.max(
                5,
                20 + alloc[key] + crewSum + talentSum + challSum
              );

              return (
                <div key={key} className="stat-alloc-row">
                  <div>
                    <div className="alloc-label-row">
                      <StatIcon stat={key} size={16} />
                      <strong>{STAT_LABELS[key]}</strong>
                    </div>
                    <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      合計 {finalVal}（基礎 20 + 配點 {alloc[key]}
                      {crewSum !== 0 ? ` + 隊員 ${crewSum >= 0 ? `+${crewSum}` : crewSum}` : ''}
                      {talentSum !== 0 ? ` + 天賦 ${talentSum >= 0 ? `+${talentSum}` : talentSum}` : ''}
                      {challSum !== 0 ? ` + 破秒 +${challSum}` : ''}）
                    </div>
                  </div>
                  <div className="alloc-controls">
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={alloc[key] <= 0}
                      onClick={() => adjustStat(key, -1)}
                    >
                      -
                    </button>
                    <span className="alloc-val tabular">{alloc[key]}</span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={remainingPoints <= 0}
                      onClick={() => adjustStat(key, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="stat-alloc-row">
              <div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>
                  額外啟動經費轉換
                </div>
                <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  預計開局資金：HK${previewBudget.toLocaleString()}
                </div>
              </div>
              <div className="alloc-controls">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={extraBudgetUnits <= 0}
                  onClick={() => adjustBudgetUnit(-1)}
                >
                  -
                </button>
                <span className="alloc-val tabular">{extraBudgetUnits}</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={remainingPoints <= 0}
                  onClick={() => adjustBudgetUnit(1)}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Summary & Action Bar */}
      <div className="sticky-setup-bar">
        <div className="sticky-summary-info">
          <span className={`tag ${crewReady ? 'tag-ok' : 'tag-gold'}`}>
            隊員 {selectedCrew.length}/6
          </span>
          <span className={`tag ${talentsReady ? 'tag-ok' : 'tag-gold'}`}>
            天賦 {selectedTalents.length}/3
            {difficulty === 'hard' && !hasCursedSelected ? ' (需選 CURSED)' : ''}
          </span>
          <span className={`tag ${pointsReady ? 'tag-ok' : 'tag-gold'}`}>
            配點 {TOTAL_POOL - remainingPoints}/{TOTAL_POOL}
          </span>
          <span className="tabular" style={{ fontSize: 13, fontWeight: 800 }}>
            預計資金 HK${previewBudget.toLocaleString()}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {step > 1 && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                sound.play('click');
                setStep((s) => (s - 1) as SetupStep);
              }}
            >
              上一步
            </button>
          )}
          {step < 4 && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                sound.play('click');
                setStep((s) => (s + 1) as SetupStep);
              }}
            >
              下一步
            </button>
          )}
          <button
            type="button"
            className="btn btn-persimmon"
            disabled={!canStart}
            onClick={() => {
              sound.play('equip');
              onStart(
                teamName,
                selectedTalents,
                alloc,
                extraBudgetUnits,
                difficulty,
                challenges,
                selectedCrew
              );
            }}
          >
            前往工坊開賽
          </button>
        </div>
      </div>
    </div>
  );
}
