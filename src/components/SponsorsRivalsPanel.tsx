import { getWeeklyRivalStandings } from '../data/rivals.ts';
import { SPONSOR_CONTRACTS } from '../data/sponsors.ts';
import {
  canSignSponsor,
  estimateTrackTime,
  STAT_LABELS,
} from '../engine/simulation.ts';
import { UiIcon } from './Graphics.tsx';
import type {
  ActiveSponsorContract,
  GameState,
  SponsorContractDef,
  SponsorTier,
} from '../types.ts';

interface SponsorsRivalsPanelProps {
  state: GameState;
  onSignSponsor: (contractId: string) => void;
}

const TIER_META: Record<
  SponsorTier,
  { label: string; tagClass: string; cardTier: string }
> = {
  bronze: { label: '銅級工坊夥伴', tagClass: 'tag-bronze', cardTier: 'tier-common' },
  silver: { label: '銀級精密夥伴', tagClass: 'tag-silver', cardTier: 'tier-rare' },
  gold: { label: '金級產業贊助', tagClass: 'tag-gold', cardTier: 'tier-epic' },
  factory: { label: '廠隊旗艦冠名', tagClass: 'tag-epic', cardTier: 'tier-epic' },
};

function getGoalProgressText(state: GameState, def: SponsorContractDef): string {
  const { goal } = def;
  if (goal.type === 'stat_min' && goal.statKey) {
    const cur = state.stats[goal.statKey];
    const target = goal.minVal ?? 0;
    return `目前 ${STAT_LABELS[goal.statKey]} ${cur} / ${target}`;
  }
  if (goal.type === 'car_version') {
    const target = goal.minVersion ?? 'V.2';
    const met =
      target === 'V.3'
        ? state.carVersion === 'V.3'
        : state.carVersion === 'V.2' || state.carVersion === 'V.3';
    return met ? `已達規格 (${state.carVersion})` : `目前規格 ${state.carVersion} / 目標 ${target}`;
  }
  if (goal.type === 'weight_safe') {
    const safe = state.carWeight >= 50.0 && state.carWeight <= 60.0;
    return safe
      ? `安全區間 (${state.carWeight.toFixed(1)}g)`
      : `警示：目前 ${state.carWeight.toFixed(1)}g`;
  }
  if (goal.type === 'midseason_win') {
    if (state.midSeasonWon) return '已於第 8 週勝出';
    if (state.midSeasonDone) return '第 8 週未勝出';
    return '待第 8 週模擬測速賽揭曉';
  }
  if (goal.type === 'rank_max') {
    return `待正式比賽名次 <= 第 ${goal.maxRank ?? 3} 名`;
  }
  return goal.label;
}

export function SponsorsRivalsPanel({
  state,
  onSignSponsor,
}: SponsorsRivalsPanelProps) {
  const estTime = estimateTrackTime(state);
  const standings = getWeeklyRivalStandings(state, estTime);
  const activeList = (state.activeSponsors ?? []).filter(
    (c) => c.status === 'active'
  );
  const historyList = (state.activeSponsors ?? []).filter(
    (c) => c.status !== 'active'
  );
  const activeById = new Map<string, ActiveSponsorContract>();
  for (const item of state.activeSponsors ?? []) {
    activeById.set(item.contractId, item);
  }

  return (
    <div className="sponsors-rivals-wrap">
      {/* Section 1: Active Sponsor Contracts */}
      <div className="sponsor-section-card">
        <div className="section-header">
          <div>
            <h2 className="section-title">進行中贊助合約與側箱貼花</h2>
            <span className="section-tag">
              最多同時履約 2 份贊助合約；合約短碼將實時噴塗於賽車側箱
            </span>
          </div>
          <span className="tag tag-gold tabular">
            履約中 {activeList.length} / 2
          </span>
        </div>

        {activeList.length === 0 ? (
          <div className="panel-muted" style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            目前尚未簽署進行中的企業贊助合約。從下方挑選合適夥伴即可獲得預付款與車身貼花！
          </div>
        ) : (
          <div className="active-sponsor-grid">
            {activeList.map((contract) => {
              const def = SPONSOR_CONTRACTS.find((c) => c.id === contract.contractId);
              if (!def) return null;
              const tier = TIER_META[def.tier];
              const weeksLeft = Math.max(0, contract.deadlineWeek - state.week);
              return (
                <div key={contract.contractId} className="active-sponsor-card">
                  <div className="sponsor-card-top">
                    <span
                      className="sponsor-decal-pill tabular"
                      style={{ backgroundColor: def.decalColor }}
                    >
                      {def.shortCode}
                    </span>
                    <span className={`tag ${tier.tagClass}`}>{tier.label}</span>
                  </div>
                  <div className="part-name">{def.name}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}>
                    目標：{def.goal.label}
                  </div>
                  <div className="sponsor-progress-line tabular">
                    <span className="tag tag-rare">{getGoalProgressText(state, def)}</span>
                    <span className="tag">
                      第 {contract.deadlineWeek} 週截止（餘 {weeksLeft} 週）
                    </span>
                  </div>
                  <div className="sponsor-payout-line tabular">
                    <span style={{ color: 'var(--ok)' }}>
                      達標尾款 +HK${def.completionPayout.toLocaleString()}
                    </span>
                    <span style={{ color: 'var(--danger)' }}>
                      違約扣款 -HK${def.failurePenalty.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {historyList.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {historyList.map((item) => {
              const def = SPONSOR_CONTRACTS.find((c) => c.id === item.contractId);
              if (!def) return null;
              return (
                <span
                  key={item.contractId}
                  className={`tag ${item.status === 'completed' ? 'tag-ok' : 'tag-danger'}`}
                >
                  {item.status === 'completed' ? (
                    <UiIcon name="check" size={11} />
                  ) : (
                    <UiIcon name="warning" size={11} />
                  )}
                  <span>
                    {def.shortCode}（{item.status === 'completed' ? '已履約' : '已違約'}）
                  </span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Available Sponsor Contracts */}
      <div className="sponsor-section-card">
        <div className="section-header">
          <div>
            <h2 className="section-title">本季可洽談贊助合約一覽</h2>
            <span className="section-tag">
              提升「簡報推廣」數值與週數進度，可解鎖更高階產業與廠隊贊助
            </span>
          </div>
          <span className="tag tag-rare tabular">
            目前簡報 {state.stats.presentation}
          </span>
        </div>

        <div className="sponsor-catalog-grid">
          {SPONSOR_CONTRACTS.map((def) => {
            const tier = TIER_META[def.tier];
            const existing = activeById.get(def.id);
            const check = canSignSponsor(state, def.id);
            const isCompleted =
              existing?.status === 'completed' ||
              (state.completedSponsorIds ?? []).includes(def.id);
            const isFailed = existing?.status === 'failed';
            const isActive = existing?.status === 'active';

            return (
              <div
                key={def.id}
                className={`ivory-game-card ${tier.cardTier} ${isActive ? 'equipped' : ''}`}
              >
                <div className="playing-card-inner">
                  <div className="playing-card-corners tabular">
                    <span
                      className="sponsor-decal-pill"
                      style={{ backgroundColor: def.decalColor }}
                    >
                      {def.shortCode}
                    </span>
                    <span className={`tag ${tier.tagClass}`}>{tier.label}</span>
                  </div>

                  <div className="part-name" style={{ marginTop: 6 }}>
                    {def.name}
                  </div>
                  <div className="part-summary">{def.summary}</div>

                  <div className="sponsor-meta-list tabular">
                    <div>要求：{def.goal.label}</div>
                    <div>
                      門檻：第 {def.minWeek} 週起 · 簡報 {def.minPresentation}+ · 期限 {def.durationWeeks} 週
                    </div>
                    <div style={{ color: 'var(--ok)', fontWeight: 800 }}>
                      預付 +HK${def.upfrontBonus.toLocaleString()} · 尾款 +HK$
                      {def.completionPayout.toLocaleString()}
                    </div>
                    <div style={{ color: 'var(--danger)', fontWeight: 700 }}>
                      違約扣款 -HK${def.failurePenalty.toLocaleString()}
                    </div>
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                    {isActive ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled
                        style={{ width: '100%' }}
                      >
                        履約進行中
                      </button>
                    ) : isCompleted ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled
                        style={{ width: '100%' }}
                      >
                        已順利結案
                      </button>
                    ) : isFailed ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled
                        style={{ width: '100%' }}
                      >
                        已違約失效
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn btn-sm ${check.ok ? 'btn-primary' : ''}`}
                        disabled={!check.ok}
                        style={{ width: '100%' }}
                        onClick={() => onSignSponsor(def.id)}
                      >
                        {check.ok
                          ? `簽署合約 (+HK$${def.upfrontBonus.toLocaleString()})`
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

      {/* Section 3: Live Paddock Rival Standings & Headlines */}
      <div className="sponsor-section-card">
        <div className="section-header">
          <div>
            <h2 className="section-title">
              {state.week > 16 ? '世界總決賽' : '港澳區賽'}宿敵即時聯賽榜
            </h2>
            <span className="section-tag">
              每週動態追蹤各對手實驗室進度、預估 20m 秒數與圍場情報
            </span>
          </div>
          <span className="tag tag-ok tabular">
            我方預估 {estTime.toFixed(3)}s
          </span>
        </div>

        <div style={{ overflowX: 'auto', minWidth: 0 }}>
          <table className="data-table tabular">
            <thead>
              <tr>
                <th>排名</th>
                <th>車隊名稱</th>
                <th>技術焦點</th>
                <th>預估 20m</th>
                <th>預估總分</th>
                <th>秒差</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((entry, idx) => {
                const gapText = entry.isPlayer
                  ? '我方基準'
                  : entry.gapSec < -0.0005
                    ? `領先 ${Math.abs(entry.gapSec).toFixed(3)}s`
                    : entry.gapSec > 0.0005
                      ? `落後 ${entry.gapSec.toFixed(3)}s`
                      : '平手';
                const gapColor = entry.isPlayer
                  ? 'var(--ink-muted)'
                  : entry.gapSec < -0.0005
                    ? 'var(--ok)'
                    : entry.gapSec > 0.0005
                      ? 'var(--danger)'
                      : 'var(--ink-muted)';
                return (
                  <tr key={entry.id} className={entry.isPlayer ? 'player-row' : ''}>
                    <td>P{idx + 1}</td>
                    <td>{entry.name}</td>
                    <td style={{ fontFamily: 'var(--font-ui)', fontSize: 12 }}>
                      {entry.signatureTech}
                    </td>
                    <td>{entry.estTime.toFixed(3)}s</td>
                    <td>{entry.estScore}</td>
                    <td style={{ color: gapColor, fontWeight: 800 }}>{gapText}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="paddock-headlines-list">
          <div className="paddock-headlines-title">本週圍場情報速遞</div>
          {standings.map((entry) => (
            <div
              key={`news-${entry.id}`}
              className={`paddock-news-item ${entry.isPlayer ? 'is-player' : ''}`}
            >
              <strong>{entry.name}：</strong>
              <span>{entry.headline}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
