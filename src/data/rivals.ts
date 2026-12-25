import type { GameState, RivalStandingEntry, RivalTeamDef } from '../types.ts';

export const REGIONAL_RIVAL_DEFS: RivalTeamDef[] = [
  {
    id: 'reg_apex_hk',
    name: 'Apex Dynamics HK',
    region: 'regional',
    baseScore: 620,
    weeklyScoreGain: 15,
    baseTime: 1.245,
    weeklyTimeGain: 0.011,
    signatureTech: '雙片掃掠前翼＋輕量中空底盤',
    paddockNotes: [
      '傳聞 Apex Dynamics 本週完成第 3 版風洞煙線驗證。',
      'Apex 車隊採購了兩套陶瓷軸承，試跑穩定落在 1.15s 左右。',
      '據報 Apex 連夜修整側箱圓角，檢錄公差大幅收窄。',
      'Apex 宣布完成 20 頁 P-prefix 工程圖初稿。',
    ],
  },
  {
    id: 'reg_bauhinia',
    name: 'Bauhinia Velocity',
    region: 'regional',
    baseScore: 605,
    weeklyScoreGain: 14,
    baseTime: 1.268,
    weeklyTimeGain: 0.010,
    signatureTech: '極簡淚滴長側箱＋水砂鏡面封釉',
    paddockNotes: [
      'Bauhinia 本週專注展位結構與 Canva 視覺統一排版。',
      '消息指 Bauhinia 導入 2000 號水砂工藝，漆面阻力顯著降低。',
      'Bauhinia 在校內 18m 跑道連測 12 發，配重鎖在 50.4g。',
      'Bauhinia 獲得本地企業贊助，預算看漲。',
    ],
  },
  {
    id: 'reg_kowloon_aero',
    name: 'Kowloon Aero Lab',
    region: 'regional',
    baseScore: 590,
    weeklyScoreGain: 13.5,
    baseTime: 1.285,
    weeklyTimeGain: 0.0095,
    signatureTech: '6.35mm CNC 精銑鼻錐＋文氏底切通道',
    paddockNotes: [
      'Kowloon Aero Lab 正針對前輪尾流調整端板導流角度。',
      '該隊 CNC 雙面裝夾一次成功，省下大量手工修磨時間。',
      'Kowloon 團隊把 3D 列印廢料重塑為開放日展示車，頗受關注。',
      'Kowloon 本週試射反應時間壓進 0.145s。',
    ],
  },
  {
    id: 'reg_macau_turbo',
    name: 'Macau Turbo Works',
    region: 'regional',
    baseScore: 575,
    weeklyScoreGain: 13,
    baseTime: 1.305,
    weeklyTimeGain: 0.009,
    signatureTech: '雙柱 SLA 樹脂輪組＋高壓 CO2 導流尾艙',
    paddockNotes: [
      'Macau Turbo Works 正在優化 52mm 氣瓶室過渡曲面。',
      '隊員連續兩晚排練 10 分鐘口頭簡報與評審問答。',
      'Macau Turbo Works 新版輪組通過 FEA 安全係數驗證。',
      '澳門車隊對濕磨配重微調表現自信，目標打進區賽前三。',
    ],
  },
];

export const WORLD_RIVAL_DEFS: RivalTeamDef[] = [
  {
    id: 'wld_bavaria',
    name: 'Bavaria Hyperion (GER)',
    region: 'world',
    baseScore: 810,
    weeklyScoreGain: 17,
    baseTime: 1.072,
    weeklyTimeGain: 0.011,
    signatureTech: '五軸一體碳纖鼻翼＋低阻奈米塗層',
    paddockNotes: [
      'Bavaria Hyperion 公開賽前風洞數據，前翼通道流速提升明顯。',
      '德國代表隊五軸加工車殼剛通過 0.05mm 掃描公差校驗。',
      'Bavaria 團隊實測已逼近 0.99s 門檻，氣勢極盛。',
      '德國隊在維修區展示全套碳足跡追蹤與可持續報告。',
    ],
  },
  {
    id: 'wld_silverstone',
    name: 'Silverstone Apex (GBR)',
    region: 'world',
    baseScore: 798,
    weeklyScoreGain: 16.5,
    baseTime: 1.086,
    weeklyTimeGain: 0.0105,
    signatureTech: 'G3 連續超薄側箱＋混合陶瓷軸承',
    paddockNotes: [
      'Silverstone Apex 針對輪艙氣簾做了 40 組參數化優化。',
      '英國隊採用雙鎢塊底盤配重，重心穩鎖在 50.2g。',
      'Silverstone 在熱身試射錄得 0.128s 極快反應起跑。',
      '英國隊展位設計與簡報評分預測名列前茅。',
    ],
  },
  {
    id: 'wld_southern_cross',
    name: 'Southern Cross Aero (AUS)',
    region: 'world',
    baseScore: 785,
    weeklyScoreGain: 15.5,
    baseTime: 1.098,
    weeklyTimeGain: 0.010,
    signatureTech: '弧形輪艙整流罩＋主動導線槽優化',
    paddockNotes: [
      '澳洲隊將前翼端板一體弧形化，大幅壓縮前輪尾流寬度。',
      'Southern Cross 公布與當地航太材料商的合作方案。',
      '澳洲代表隊於模擬淘汰賽連勝三場。',
      '該隊對 CO2 尾艙局部倒角進行了最終版流場確認。',
    ],
  },
  {
    id: 'wld_osaka',
    name: 'Osaka Windtunnel (JPN)',
    region: 'world',
    baseScore: 775,
    weeklyScoreGain: 15,
    baseTime: 1.112,
    weeklyTimeGain: 0.0095,
    signatureTech: '超精密鏡面研磨＋零偏心 SLA 輪組',
    paddockNotes: [
      'Osaka Windtunnel 對每顆軸承進行滾阻篩選與無油潤滑。',
      '日本隊的 20 頁工程圖被場邊評審稱為教科書級標註。',
      'Osaka 在直線末段尾速極高，後段加速不容小覷。',
      '日本代表隊全體成員完成終極檢錄預演，零扣分過關。',
    ],
  },
];

function round3(val: number): number {
  return Math.round(val * 1000) / 1000;
}

export function getWeeklyRivalStandings(
  state: GameState,
  playerEstTime: number
): RivalStandingEntry[] {
  const isWorld = state.week > 16;
  const defs = isWorld ? WORLD_RIVAL_DEFS : REGIONAL_RIVAL_DEFS;
  const stageWeek = Math.max(1, isWorld ? state.week - 16 : state.week);
  const diffOffset =
    state.difficulty === 'hard' ? 20 : state.difficulty === 'easy' ? -15 : 0;

  const entries: RivalStandingEntry[] = defs.map((rival) => {
    const estTime = Math.max(
      0.88,
      round3(rival.baseTime - rival.weeklyTimeGain * stageWeek)
    );
    const estScore = Math.min(
      975,
      Math.round(rival.baseScore + rival.weeklyScoreGain * stageWeek + diffOffset)
    );
    const gapSec = round3(playerEstTime - estTime);
    const noteIdx = (stageWeek - 1) % rival.paddockNotes.length;
    return {
      id: rival.id,
      name: rival.name,
      isPlayer: false,
      estTime,
      estScore,
      gapSec,
      signatureTech: rival.signatureTech,
      headline: rival.paddockNotes[noteIdx] ?? rival.signatureTech,
    };
  });

  const fastestRef = isWorld ? 0.96 : 1.04;
  const slowestRef = isWorld ? 1.42 : 1.52;
  const speedRatio = Math.max(
    0.05,
    Math.min(1.0, (slowestRef - playerEstTime) / (slowestRef - fastestRef))
  );
  const estTrack = Math.min(320, Math.round(95 + speedRatio * 205));
  const estPortfolio = Math.round(
    Math.max(45, Math.min(260, state.stats.portfolio * 2.1 + state.stats.aero * 0.48))
  );
  const estEnterprise = Math.round(
    Math.max(
      40,
      Math.min(220, state.stats.presentation * 1.7 + state.stats.portfolio * 0.45)
    )
  );
  const estVerbal = Math.round(
    Math.max(25, Math.min(200, state.stats.presentation * 1.15 + 55))
  );
  const playerEstScore = estTrack + estPortfolio + estEnterprise + estVerbal;

  entries.push({
    id: 'player',
    name: state.teamName,
    isPlayer: true,
    estTime: round3(playerEstTime),
    estScore: playerEstScore,
    gapSec: 0,
    signatureTech: `${state.carVersion} 工坊實車配置 · 車重 ${state.carWeight.toFixed(1)}g`,
    headline: `目前 20m 預估成績 ${playerEstTime.toFixed(3)}s，${state.carWeight >= 50.0 ? '車重位於安全合規線內' : '注意：車重低於 50.0g 檢錄紅線'}。`,
  });

  entries.sort((a, b) => a.estTime - b.estTime);
  return entries;
}
