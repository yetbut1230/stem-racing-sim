import type { AchievementDef, ChallengeModeDef, DifficultyDef } from '../types.ts';

export const DIFFICULTY_LEVELS: DifficultyDef[] = [
  {
    id: 'easy',
    badge: '簡單模式・自由選牌',
    name: '簡單模式',
    description: '開放全部 24 條天賦詞條自由任選 3 條，啟動資金更充裕。',
    ruleHint: '24 選 3 自由配 · 初始 HK$5,000',
  },
  {
    id: 'normal',
    badge: '標準模式・五抽三',
    name: '標準模式',
    description: '每局從天賦庫隨機抽取 5 條詞條並從中挑選 3 條，平衡策略與隨機樂趣。',
    ruleHint: '隨機 5 選 3 · 初始 HK$4,000',
  },
  {
    id: 'hard',
    badge: '困難模式・必選負面牌',
    name: '困難模式',
    description: '隨機 5 選 3 天賦（保底出現 CURSED），且開局必須至少選入 1 個 CURSED 負面詞條，強敵實力更強！',
    ruleHint: '5 選 3 必帶 ≥1 CURSED · 強敵總分 +20',
  },
];

export const CHALLENGE_MODES: ChallengeModeDef[] = [
  {
    id: 'standard',
    badge: '標準賽季',
    name: '標準賽季模式',
    description: '原汁原味 16 週港澳區賽＋世界總決賽，初始 HK$4,000 啟動資金。',
    modifierHint: '標準難度 · 全系統解鎖',
  },
  {
    id: 'zero_budget',
    badge: '硬核挑戰・經費緊縮',
    name: '零預算地獄挑戰',
    description: '開局只有 HK$800 啟動資金，且 CNC 與改裝件費用 +20%。考驗拉贊助與節流極限！',
    modifierHint: '初始 HK$800 · 加工與部件費用 ×1.2',
  },
  {
    id: 'sub_1s',
    badge: '極速挑戰・破秒調校',
    name: '極速破秒模式',
    description: '自帶較激進氣動與製造基礎，目標在區賽或世界賽正式跑出 1.000s 以內神車紀錄！',
    modifierHint: '初始氣動/製造 +8 · 車重 -1.5g（注意別低於 50g）',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_v3_spec',
    name: '完全體 V.3 戰車',
    description: '在車庫藍圖將賽車升級至 V.3 頂規工程規格。',
    iconKey: 'car',
    tier: 'blue',
  },
  {
    id: 'ach_sub_1s',
    name: '破秒俱樂部 (<1.000s)',
    description: '於正式比賽（區賽或世界賽）跑出 1.000s 以內總成績。',
    iconKey: 'speed',
    tier: 'gold',
  },
  {
    id: 'ach_zero_penalty',
    name: '檢錄零失誤模範',
    description: '在官方檢錄掃描中以 0 扣分完美過關。',
    iconKey: 'shield',
    tier: 'teal',
  },
  {
    id: 'ach_knockout_champ',
    name: '並道淘汰之王',
    description: '在比賽日 1v1 雙車淘汰賽連贏兩輪奪冠 (+36 pts)。',
    iconKey: 'trophy',
    tier: 'gold',
  },
  {
    id: 'ach_midseason_win',
    name: '校際熱身賽制霸',
    description: '於第 8 週校際模擬測速賽擊敗對手學校搶下獎金。',
    iconKey: 'flag',
    tier: 'blue',
  },
  {
    id: 'ach_regional_podium',
    name: '港澳區賽前三強',
    description: '打進第 16 週港澳區賽前三名，取得世界賽機票。',
    iconKey: 'ticket',
    tier: 'blue',
  },
  {
    id: 'ach_world_champion',
    name: '世界之巔 (P1)',
    description: '在第 24 週世界總決賽拿下總分第一名！',
    iconKey: 'crown',
    tier: 'gold',
  },
  {
    id: 'ach_fastest_award',
    name: '最速賽車單項獎',
    description: '在區賽或世界賽奪得全場最快 20m 車速獎。',
    iconKey: 'bolt',
    tier: 'gold',
  },
  {
    id: 'ach_rich_team',
    name: '現金流大亨',
    description: '結算時車隊經費餘額超過 HK$6,000。',
    iconKey: 'coin',
    tier: 'teal',
  },
  {
    id: 'ach_zero_budget_win',
    name: '窮鬼奇蹟',
    description: '在「零預算地獄挑戰」下成功打進世界總決賽。',
    iconKey: 'fire',
    tier: 'gold',
  },
  {
    id: 'ach_498g_tragedy',
    name: '差那 0.2g 的痛',
    description: '帶著低於 50.0g 的車進入檢錄台被當場抓包罰分。',
    iconKey: 'scale',
    tier: 'red',
  },
  {
    id: 'ach_story_sponsor',
    name: '廠隊金主達成',
    description: '完成贊助商連鎖劇情線並取得冠名技術合作。',
    iconKey: 'star',
    tier: 'teal',
  },
  {
    id: 'ach_cursed_survivor',
    name: '負面詞條受害者',
    description: '帶著至少 1 個 CURSED 詞條完賽整個賽季。',
    iconKey: 'skull',
    tier: 'red',
  },
  {
    id: 'ach_perfectionist_900',
    name: '900 分工程傳說',
    description: '單場官方總分突破 900 分大關。',
    iconKey: 'gem',
    tier: 'gold',
  },
  {
    id: 'ach_first_combo',
    name: '雙卡連招首秀',
    description: '在工坊排程單週觸發任意一組雙卡協同連招 Combo。',
    iconKey: 'bolt',
    tier: 'teal',
  },
  {
    id: 'ach_combo_master',
    name: '工坊連招大師',
    description: '單季累計觸發至少 4 種不同的工坊雙卡連招。',
    iconKey: 'star',
    tier: 'gold',
  },
  {
    id: 'ach_crew_overdrive',
    name: '團隊王牌覺醒',
    description: '將隊員羈絆升至 Lv.3 並發動一次專屬王牌技 Overdrive。',
    iconKey: 'crown',
    tier: 'gold',
  },
  {
    id: 'ach_sponsor_duo',
    name: '雙合約金主達成',
    description: '單季圓滿履約完成至少 2 份分級贊助商合約。',
    iconKey: 'coin',
    tier: 'teal',
  },
  {
    id: 'ach_custom_livery',
    name: '工坊塗裝藝術家',
    description: '在塗裝調校台自訂賽車主色、塗裝樣式或車號。',
    iconKey: 'car',
    tier: 'blue',
  },
  {
    id: 'ach_aero_75',
    name: '氣動極限突破',
    description: '將賽車氣動設計基礎能力推進至 75 或以上。',
    iconKey: 'speed',
    tier: 'blue',
  },
  {
    id: 'ach_precision_tuner',
    name: '參數化調校師',
    description: '應用至少一項非零參數化 CAD 微調滑桿（鼻錐／前翼／配重）。',
    iconKey: 'shield',
    tier: 'blue',
  },
  {
    id: 'ach_bond_team',
    name: '黃金團隊默契',
    description: '隊伍中至少 3 名成員的羈絆值達到 50 (Lv.2) 以上。',
    iconKey: 'trophy',
    tier: 'gold',
  },
];

export const ALL_ENDINGS_META: Array<{
  id: string;
  title: string;
  tier: 'gold' | 'silver' | 'bronze' | 'disaster';
  hint: string;
}> = [
  { id: 'world_champion', title: 'STEM Racing 世界總冠軍！', tier: 'gold', hint: '世界賽獲得第 1 名' },
  { id: 'world_podium', title: '世界總決賽頒獎台強豪', tier: 'gold', hint: '世界賽獲得第 2–3 名' },
  { id: 'world_finalist', title: '世界舞台完賽・港澳代表榮耀', tier: 'silver', hint: '晉級並完成第 24 週世界賽' },
  { id: 'award_darkhorse', title: '單項獎收割機・遺珠黑馬', tier: 'silver', hint: '未進世界賽但抱回 2+ 項單項獎' },
  { id: 'regional_contender', title: '港澳區賽中堅競爭者', tier: 'bronze', hint: '港澳區賽第 4–5 名' },
  { id: 'track_rookie', title: '賽道邊緣人・熱血完賽紀念', tier: 'bronze', hint: '港澳區賽第 6–8 名完賽' },
  { id: 'scrutineering_tragedy', title: '「49.8g 與禁區」檢錄台血淚史', tier: 'disaster', hint: '未進世界賽且檢錄被罰 >= 40 分' },
  { id: 'bankrupt', title: '預算赤字超載・車隊負債結算', tier: 'disaster', hint: '結算經費跌破 -HK$2,500' },
];
