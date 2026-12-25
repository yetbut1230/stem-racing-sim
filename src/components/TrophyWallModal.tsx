import { useEffect, useState } from 'react';
import { ACHIEVEMENTS, ALL_ENDINGS_META } from '../data/achievements.ts';
import { CarShowcaseStage } from './CarShowcaseStage.tsx';
import { StickerBadgeGraphic, UiIcon } from './Graphics.tsx';
import type { MetaProgress } from '../types.ts';

interface TrophyWallModalProps {
  meta: MetaProgress;
  onClose: () => void;
}

type Tab = 'achievements' | 'endings' | 'records' | 'hallOfFame';

function formatBlueprintTitle(teamName: string, racingNumber: string): string {
  const trimmed = teamName.trim();
  const num = racingNumber.trim();
  if (!num) return trimmed;
  const tag = `#${num}`;
  if (trimmed.includes(tag)) return trimmed;
  return `${trimmed} · ${tag}`;
}

export function TrophyWallModal({ meta, onClose }: TrophyWallModalProps) {
  const [tab, setTab] = useState<Tab>('achievements');
  const hallOfFame = meta.hallOfFame ?? [];
  const [selectedCarId, setSelectedCarId] = useState<string>(
    () => hallOfFame[0]?.id ?? '',
  );

  useEffect(() => {
    if (hallOfFame.length > 0 && !hallOfFame.some((c) => c.id === selectedCarId)) {
      setSelectedCarId(hallOfFame[0].id);
    }
  }, [hallOfFame, selectedCarId]);

  const selectedCar =
    hallOfFame.find((c) => c.id === selectedCarId) ?? hallOfFame[0] ?? null;

  const collectedCount = meta.unlockedAchievements.length;
  const totalStickers = ACHIEVEMENTS.length;
  const progressPct =
    totalStickers > 0 ? Math.min(100, (collectedCount / totalStickers) * 100) : 0;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="榮譽圖鑑與紀錄">
      <div className="modal-box panel">
        <div className="section-header">
          <div>
            <span className="section-tag">跨局收集冊</span>
            <h2 className="section-title" style={{ marginTop: 3 }}>
              工坊成就貼紙・結局圖鑑・20m 最速榜・3D 名車館
            </h2>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <span>關閉</span>
            <UiIcon name="close" size={14} />
          </button>
        </div>

        <div className="tab-row" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`tab-btn ${tab === 'achievements' ? 'active' : ''}`}
            onClick={() => setTab('achievements')}
          >
            成就貼紙 ({meta.unlockedAchievements.length}/{ACHIEVEMENTS.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'endings' ? 'active' : ''}`}
            onClick={() => setTab('endings')}
          >
            結局圖鑑 ({meta.unlockedEndings.length}/{ALL_ENDINGS_META.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'records' ? 'active' : ''}`}
            onClick={() => setTab('records')}
          >
            20m 歷史最速榜 ({meta.fastestRuns.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'hallOfFame' ? 'active' : ''}`}
            onClick={() => setTab('hallOfFame')}
          >
            3D 名車館 ({hallOfFame.length}/8)
          </button>
        </div>

        {tab === 'achievements' && (
          <div key="achievements" className="stage-tab-view">
            <div className="trophy-progress-wrap">
              <div className="trophy-progress-head">
                <span className="tabular">
                  已收集 {collectedCount} / {totalStickers} 枚貼紙
                </span>
                <span className="tabular" style={{ color: 'var(--mat-green)' }}>
                  {Math.round(progressPct)}%
                </span>
              </div>
              <div
                className="trophy-progress-track"
                role="progressbar"
                aria-valuenow={collectedCount}
                aria-valuemin={0}
                aria-valuemax={totalStickers}
                aria-label="成就貼紙收集進度"
              >
                <div
                  className="trophy-progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            <div className="sticker-grid">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = meta.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`sticker-card ${unlocked ? `unlocked tier-${ach.tier}` : 'locked'}`}
                  >
                    <StickerBadgeGraphic iconKey={ach.iconKey} unlocked={unlocked} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {ach.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#475569' }}>
                        {ach.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'endings' && (
          <div key="endings" className="sticker-grid stage-tab-view">
            {ALL_ENDINGS_META.map((end) => {
              const unlocked = meta.unlockedEndings.includes(end.id);
              return (
                <div
                  key={end.id}
                  className={`sticker-card ${unlocked ? 'unlocked' : 'locked'}`}
                >
                  <span
                    className={`tag ${
                      unlocked
                        ? end.tier === 'gold'
                          ? 'tag-gold'
                          : end.tier === 'disaster'
                            ? 'tag-danger'
                            : 'tag-rare'
                        : ''
                    }`}
                  >
                    {unlocked ? '已達成' : '未解鎖'}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>
                      {unlocked ? end.title : '？？？'}
                    </div>
                    <div style={{ fontSize: 12, color: '#475569' }}>
                      條件提示：{end.hint}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'records' && (
          <div key="records" className="stage-tab-view">
            {meta.fastestRuns.length === 0 ? (
              <div className="panel-muted" style={{ fontSize: 13, color: '#475569' }}>
                暫無正式賽完賽紀錄，完成一場港澳區賽或世界賽後將自動寫入！
              </div>
            ) : (
              <div style={{ overflowX: 'auto', minWidth: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>名次</th>
                      <th>車隊</th>
                      <th>20m 秒數</th>
                      <th>規格</th>
                      <th>賽場</th>
                      <th>模式</th>
                    </tr>
                  </thead>
                  <tbody className="mono">
                    {meta.fastestRuns.map((rec, idx) => (
                      <tr key={`${rec.teamName}-${rec.time}-${idx}`}>
                        <td>#{idx + 1}</td>
                        <td style={{ fontFamily: 'var(--sans)' }}>{rec.teamName}</td>
                        <td>
                          <strong>{rec.time.toFixed(3)}s</strong>
                        </td>
                        <td>{rec.carVersion}</td>
                        <td>{rec.stage === 'world' ? '世界賽' : '港澳區賽'}</td>
                        <td>{rec.mode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mono" style={{ marginTop: 10, fontSize: 12, color: '#475569' }}>
              累計完成賽季次數：{meta.totalRuns}
            </div>
          </div>
        )}

        {tab === 'hallOfFame' && (
          <div key="hallOfFame" className="stage-tab-view">
            {hallOfFame.length === 0 || !selectedCar ? (
              <div
                className="panel-muted"
                style={{
                  padding: 18,
                  border: '2px dashed #b59e84',
                  borderRadius: 14,
                  fontSize: 13.5,
                  color: '#475569',
                  lineHeight: 1.6,
                }}
              >
                <div style={{ fontWeight: 900, color: '#16324F', marginBottom: 4 }}>
                  3D 名車館尚無收藏藍圖
                </div>
                完成任意賽季（港澳區賽或世界總決賽）後，你的最終賽車塗裝、參數化 CAD 微調與零件規格將自動典藏於此，最多可保存 8 台歷代戰車隨時 360 度檢視。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  role="listbox"
                  aria-label="選擇 3D 名車館藍圖"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: 8,
                  }}
                >
                  {hallOfFame.map((car) => {
                    const isSelected = car.id === selectedCar.id;
                    const carTitle = formatBlueprintTitle(car.teamName, car.livery.racingNumber);
                    return (
                      <button
                        key={car.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`ivory-game-card ${isSelected ? 'selected' : ''}`}
                        style={{ padding: '7px 10px' }}
                        onClick={() => setSelectedCarId(car.id)}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            width: '100%',
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              minWidth: 0,
                              fontWeight: 900,
                              fontSize: 13,
                            }}
                          >
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                flexShrink: 0,
                                display: 'inline-block',
                                border: '1px solid #2A211B',
                                backgroundColor: car.livery.primaryColor,
                              }}
                              aria-hidden="true"
                            />
                            <span
                              style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {carTitle}
                            </span>
                          </span>
                          <span
                            className={`tag ${car.stage === 'world' ? 'tag-gold' : 'tag-rare'}`}
                            style={{ flexShrink: 0 }}
                          >
                            {car.carVersion} · {car.bestTime.toFixed(3)}s
                          </span>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            marginTop: 3,
                            fontSize: 11.5,
                            color: '#57483D',
                            width: '100%',
                          }}
                        >
                          <span>
                            {car.stage === 'world' ? '世界總決賽' : '港澳區賽'} · {car.dateStr}
                          </span>
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              display: 'inline-block',
                              border: '1px solid #2A211B',
                              backgroundColor: car.livery.accentColor,
                            }}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div
                  className="car-preview-box"
                  style={{ maxWidth: 620, width: '100%', margin: '0 auto' }}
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 14,
                          height: 14,
                          border: '1.5px solid #FFFDF8',
                          backgroundColor: selectedCar.livery.primaryColor,
                        }}
                        aria-hidden="true"
                      />
                      <strong style={{ fontSize: 14 }}>
                        {formatBlueprintTitle(
                          selectedCar.teamName,
                          selectedCar.livery.racingNumber,
                        )}
                      </strong>
                    </div>
                    <div className="mono" style={{ fontSize: 12 }}>
                      {selectedCar.carVersion} · {selectedCar.bestTime.toFixed(3)}s ·{' '}
                      {selectedCar.stage === 'world' ? '世界賽' : '港澳區賽'} · 氣動{' '}
                      {selectedCar.aero} · 製造 {selectedCar.mfg}
                    </div>
                  </div>
                  <CarShowcaseStage
                    aero={selectedCar.aero}
                    mfg={selectedCar.mfg}
                    carWeight={50.5}
                    flags={selectedCar.carVersion === 'V.3' ? ['world_v3_spec'] : []}
                    equippedParts={selectedCar.equippedParts}
                    carVersion={selectedCar.carVersion}
                    livery={selectedCar.livery}
                    tuning={selectedCar.tuning}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
