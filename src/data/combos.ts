import type { CardCombo, CrewOverdriveDef } from '../types.ts';

export const CARD_COMBOS: CardCombo[] = [
  {
    id: 'combo_rapid_proto',
    name: '閉環快速原型',
    actions: ['aero_rd', 'cnc_mfg'],
    badgeText: '雙卡連招 · 氣動 +3 / 製造 +3 / HK$120',
    description: '上午定稿 CAD 曲面，下午直接上機床切削驗證，省去反覆改模試錯成本。',
    bonus: {
      stats: { aero: 3, mfg: 3 },
      budget: 120,
      bondAll: 3,
    },
  },
  {
    id: 'combo_cnc_cal',
    name: '精銑即測校準',
    actions: ['cnc_mfg', 'track_test'],
    badgeText: '雙卡連招 · 製造 +3 / 合規 +4',
    description: '剛下機床的組件立刻上 20m 跑道實測對稱與輪軸公差，現場修磨立竿見影。',
    bonus: {
      stats: { mfg: 3, compliance: 4 },
      bondAll: 3,
    },
  },
  {
    id: 'combo_cfd_bench',
    name: 'CFD 實測對標',
    actions: ['aero_rd', 'track_test'],
    badgeText: '雙卡連招 · 氣動 +4 / 合規 +3',
    description: '把 Ansys 對稱面模擬與實車尾速數據交叉校驗，大幅提升氣動模型可信度。',
    bonus: {
      stats: { aero: 4, compliance: 3 },
      bondAll: 3,
    },
  },
  {
    id: 'combo_pitch_loop',
    name: '企業路演閉環',
    actions: ['docs_pit', 'sponsor'],
    badgeText: '雙卡連招 · 簡報 +4 / HK$320',
    description: '剛印好的 D&E Portfolio 與展位視覺立即帶去拜訪贊助商，說服力翻倍。',
    bonus: {
      stats: { presentation: 4 },
      budget: 320,
      bondAll: 3,
    },
  },
  {
    id: 'combo_tea_retro',
    name: '工坊復盤茶話',
    actions: ['docs_pit', 'rest'],
    badgeText: '雙卡連招 · 體力 +8 / 檔案 +3 / 全員羈絆 +5',
    description: '邊喝檸檬茶邊整理設計日誌與開工檢核表，隊內溝通順暢且士氣回升。',
    bonus: {
      stats: { portfolio: 3 },
      stamina: 8,
      bondAll: 5,
    },
  },
  {
    id: 'combo_cfd_sweep',
    name: '深夜 CFD 掃參',
    actions: ['aero_rd', 'aero_rd'],
    badgeText: '雙卡連招 · 氣動 +5 / 車重 -0.3g',
    description: '連續兩槽專注氣瓶室導流角與鼻錐參數掃描，鎖定最低阻力幾何區間。',
    bonus: {
      stats: { aero: 5 },
      carWeight: -0.3,
      bondAll: 2,
    },
  },
  {
    id: 'combo_dual_cnc',
    name: '連軸雙面精銑',
    actions: ['cnc_mfg', 'cnc_mfg'],
    badgeText: '雙卡連招 · 製造 +5 / 合規 +3 / HK$150',
    description: '同套夾具連續完成正反雙面精銑與水砂打磨，省下重裝夾耗材費。',
    bonus: {
      stats: { mfg: 5, compliance: 3 },
      budget: 150,
      bondAll: 2,
    },
  },
  {
    id: 'combo_20m_burst',
    name: '20m 連射數據集',
    actions: ['track_test', 'track_test'],
    badgeText: '雙卡連招 · 合規 +4 / 氣動 +3 / 體力 +4',
    description: '連續十組 CO2 實測累積足夠樣本，排除單發誤差並快速確認最佳配重。',
    bonus: {
      stats: { compliance: 4, aero: 3 },
      stamina: 4,
      bondAll: 2,
    },
  },
  {
    id: 'combo_night_layout',
    name: '設計日誌通宵排版',
    actions: ['docs_pit', 'docs_pit'],
    badgeText: '雙卡連招 · 檔案 +5 / 簡報 +4',
    description: '一口氣完成工程圖 P-prefix 標註與 Canva 展板排版，視覺一致度大躍進。',
    bonus: {
      stats: { portfolio: 5, presentation: 4 },
      bondAll: 2,
    },
  },
  {
    id: 'combo_chamber_tour',
    name: '商會巡迴路演',
    actions: ['sponsor', 'sponsor'],
    badgeText: '雙卡連招 · HK$480 / 簡報 +3',
    description: '全天候連續路演與工業區商會對接，集中收割企業贊助資源與曝光。',
    bonus: {
      stats: { presentation: 3 },
      budget: 480,
      bondAll: 3,
    },
  },
];

export const CREW_OVERDRIVES: Record<string, CrewOverdriveDef> = {
  leo: {
    crewId: 'leo',
    title: 'G3 曲面極限重構',
    effectText: '氣動 +8 · 製造 +3 · 車重 -0.5g',
    delta: {
      stats: { aero: 8, mfg: 3 },
      carWeight: -0.5,
      setFlags: ['leo_overdrive_g3'],
    },
  },
  ho: {
    crewId: 'ho',
    title: '零誤差雙面刀路',
    effectText: '製造 +8 · 合規 +5 · 車重 -0.3g',
    delta: {
      stats: { mfg: 8, compliance: 5 },
      carWeight: -0.3,
      setFlags: ['ho_overdrive_cnc'],
    },
  },
  chloe: {
    crewId: 'chloe',
    title: '旗艦贊助路演簽約',
    effectText: '經費 +HK$1,400 · 簡報 +7',
    delta: {
      budget: 1400,
      stats: { presentation: 7 },
      setFlags: ['chloe_overdrive_pitch'],
    },
  },
  him: {
    crewId: 'him',
    title: '全車測規紅線封印',
    effectText: '合規 +10 · 檔案 +4 · 校準防超輕',
    delta: {
      stats: { compliance: 10, portfolio: 4 },
      carWeight: 0.4,
      setFlags: ['him_overdrive_seal'],
    },
  },
  zoe: {
    crewId: 'zoe',
    title: '評審級 Portfolio 定稿',
    effectText: '檔案 +9 · 簡報 +6',
    delta: {
      stats: { portfolio: 9, presentation: 6 },
      setFlags: ['zoe_overdrive_folio'],
    },
  },
  marcus: {
    crewId: 'marcus',
    title: '五燈零延遲彈射反射',
    effectText: '反應時間永久 -0.012s · 氣動 +3 · 體力 +5',
    delta: {
      stats: { aero: 3 },
      stamina: 5,
      setFlags: ['marcus_overdrive_reflex'],
    },
  },
  jay: {
    crewId: 'jay',
    title: '超輕拓撲樹脂輪組',
    effectText: '製造 +6 · 氣動 +5 · 車重 -0.6g',
    delta: {
      stats: { mfg: 6, aero: 5 },
      carWeight: -0.6,
      setFlags: ['jay_overdrive_wheel'],
    },
  },
  sze: {
    crewId: 'sze',
    title: '供應鏈返點與採購結算',
    effectText: '經費 +HK$1,600 · 合規 +4',
    delta: {
      budget: 1600,
      stats: { compliance: 4 },
      setFlags: ['sze_overdrive_audit'],
    },
  },
  ron: {
    crewId: 'ron',
    title: '工坊黃金士氣動員',
    effectText: '體力 +30 · 簡報 +5 · 檔案 +3',
    delta: {
      stamina: 30,
      stats: { presentation: 5, portfolio: 3 },
      setFlags: ['ron_overdrive_morale'],
    },
  },
  tung: {
    crewId: 'tung',
    title: '極限壓線全能衝刺',
    effectText: '氣動 +4 · 製造 +4 · 檔案 +5 · 合規 +3',
    delta: {
      stats: { aero: 4, mfg: 4, portfolio: 5, compliance: 3 },
      setFlags: ['tung_overdrive_sprint'],
    },
  },
};
