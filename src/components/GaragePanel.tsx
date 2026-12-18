import { CAR_PARTS, PART_SLOT_LABELS } from '../data/parts.ts';
import {
  canUnlockPart,
  getPartStatsSummary,
} from '../engine/simulation.ts';
import { UiIcon } from './Graphics.tsx';
import type { GameState, PartSlot } from '../types.ts';

interface GaragePanelProps {
  state: GameState;
  onEquipPart: (partId: string) => void;
}

const SLOTS: PartSlot[] = ['wing', 'sidepod', 'wheels', 'coating'];

export function GaragePanel({ state, onEquipPart }: GaragePanelProps) {
  const summary = getPartStatsSummary(state.equippedParts);

  return (
    <div className="garage-mat-wrap">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            車庫零件卡牌櫃（目前車體：{state.carVersion}）
          </h2>
          <span className="section-tag">
            研發達標並投入經費即可解鎖高階套件，自動推進至 V.2 / V.3 規格
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="tag tag-rare">氣動 +{summary.aeroBonus}</span>
          <span className="tag tag-gold">製造 +{summary.mfgBonus}</span>
          <span className="tag tag-ok">合規 +{summary.complianceBonus}</span>
        </div>
      </div>

      <div className="garage-slots-grid">
        {SLOTS.map((slot) => {
          const parts = CAR_PARTS.filter((p) => p.slot === slot);
          const equippedId = state.equippedParts[slot];
          return (
            <div key={slot} className="garage-slot-section">
              <div className="garage-slot-title">{PART_SLOT_LABELS[slot]}</div>
              <div className="garage-parts-col">
                {parts.map((part) => {
                  const isEquipped = equippedId === part.id;
                  const isUnlocked = state.unlockedPartIds.includes(part.id);
                  const check = canUnlockPart(state, part);
                  return (
                    <div
                      key={part.id}
                      className={`ivory-game-card tier-${part.tier === 3 ? 'epic' : part.tier === 2 ? 'rare' : 'common'} ${isEquipped ? 'equipped' : ''}`}
                    >
                      <div className="playing-card-inner">
                        <div className="playing-card-corners tabular">
                          <span className="tag">
                            T{part.tier}・{part.specCode}
                          </span>
                          {isEquipped ? (
                            <span className="selected-order-badge">
                              <UiIcon name="check" size={11} /> 已裝配
                            </span>
                          ) : isUnlocked ? (
                            <span className="tag tag-ok">已解鎖</span>
                          ) : (
                            <span className="tabular" style={{ fontWeight: 800 }}>
                              HK${check.cost}
                            </span>
                          )}
                        </div>

                        <div className="part-name">{part.name}</div>
                        <div className="part-summary">{part.summary}</div>

                        <div className="part-bonuses tabular">
                          {part.aeroBonus > 0 && `氣動+${part.aeroBonus} `}
                          {part.mfgBonus > 0 && `製造+${part.mfgBonus} `}
                          {part.complianceBonus > 0 && `合規+${part.complianceBonus} `}
                          {part.weightDelta !== 0 &&
                            `車重${part.weightDelta > 0 ? `+${part.weightDelta}` : part.weightDelta}g`}
                          {part.aeroBonus === 0 &&
                            part.mfgBonus === 0 &&
                            part.complianceBonus === 0 &&
                            part.weightDelta === 0 &&
                            '基礎標準件'}
                        </div>

                        <div style={{ marginTop: 6 }}>
                          {isEquipped ? (
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled
                              style={{ width: '100%' }}
                            >
                              使用中
                            </button>
                          ) : isUnlocked ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              style={{ width: '100%' }}
                              onClick={() => onEquipPart(part.id)}
                            >
                              換裝此零件卡
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`btn btn-sm ${check.ok ? 'btn-primary' : ''}`}
                              disabled={!check.ok}
                              style={{ width: '100%' }}
                              onClick={() => onEquipPart(part.id)}
                            >
                              {check.ok
                                ? `解鎖並裝配 (-HK$${check.cost})`
                                : check.reason}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
