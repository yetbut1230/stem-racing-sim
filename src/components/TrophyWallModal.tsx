import { useState } from 'react';
import { ACHIEVEMENTS, ALL_ENDINGS_META } from '../data/achievements.ts';
import { StickerBadgeGraphic, UiIcon } from './Graphics.tsx';
import type { MetaProgress } from '../types.ts';

interface TrophyWallModalProps {
  meta: MetaProgress;
  onClose: () => void;
}

type Tab = 'achievements' | 'endings' | 'records';

export function TrophyWallModal({ meta, onClose }: TrophyWallModalProps) {
  const [tab, setTab] = useState<Tab>('achievements');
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
              工坊成就貼紙・結局圖鑑・20m 最速榜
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
            )}
            <div className="mono" style={{ marginTop: 10, fontSize: 12, color: '#475569' }}>
              累計完成賽季次數：{meta.totalRuns}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
