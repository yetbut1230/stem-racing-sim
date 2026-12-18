import type { JudgeQuestion } from '../types.ts';

export const JUDGE_QUESTIONS: JudgeQuestion[] = [
  {
    id: 'jq_aero_balance',
    category: 'D&E ENGINEERING',
    prompt:
      '「STEM Racing 賽車只在 20 公尺直道行駛，你們在 CFD 設計時如何取捨下壓力（Downforce）與誘導阻力？」',
    options: [
      {
        id: 'neutral_balance',
        label:
          '我們以「最小化總阻力」為核心，追求近中性氣動平衡與微幅穩定下壓，避免多餘下壓力增加輪胎滾阻與導線摩擦。',
        scoreRatio: 1.0,
        commentary: '評審點頭：完全抓到 20m 直道與 Tether 導線運動的物理本質。',
      },
      {
        id: 'max_downforce',
        label:
          '就像真實 F1 一樣全力壓出最大下壓力，確保賽車緊貼跑道不會飛起來。',
        scoreRatio: 0.45,
        commentary: '評審微皺眉：20m 直道沒有高速彎道，過度下壓力只會白白製造阻力。',
      },
      {
        id: 'no_cfd_guess',
        label: '我們主要是照覺得帥的流線型畫出來，CFD 跑出來顏色越藍代表越快。',
        scoreRatio: 0.15,
        commentary: '評審低頭記了一筆：缺乏量化指標與邊界條件概念。',
      },
    ],
  },
  {
    id: 'jq_wheel_fea',
    category: 'STRUCTURAL FEA',
    prompt:
      '「你們的自製輕量化輪轂在衝線與撞擊減速區時承受極大衝擊，如何證明它不會斷裂？」',
    options: [
      {
        id: 'fea_iterative',
        label:
          '在 Fusion 針對輪軸孔施加 Bearing Load 做靜態應力 FEA，從多版設計將質量與轉動慣量分別削減逾 24%，同時維持 FOS >= 2。',
        scoreRatio: 1.0,
        commentary: '評審讚賞：數據閉環清楚，兼顧轉動慣量與結構安全係數。',
      },
      {
        id: 'drop_test',
        label: '我們列印出來之後用手指捏捏看覺得挺硬的，實測跑了幾次也沒斷。',
        scoreRatio: 0.45,
        commentary: '評審提示：實測很重要，但工程簡報更需要量化分析與安全係數驗證。',
      },
      {
        id: 'solid_wheel',
        label: '為了保險我們把輪轂做成全實心厚盤，完全不用怕斷。',
        scoreRatio: 0.35,
        commentary: '評審搖頭：過高的轉動慣量會嚴重拖慢起步加速度。',
      },
    ],
  },
  {
    id: 'jq_cnc_dfm',
    category: 'MANUFACTURING & DFM',
    prompt:
      '「從 CAD 轉入 3 軸 CNC 加工時，你們遇過什麼 DFM（可製造性設計）限制？如何解決？」',
    options: [
      {
        id: 'ballnose_radius',
        label:
          '受限於 6.35mm 球頭刀半徑與 3 軸裝夾方向，我們以最小半徑分析與可達性檢查調整凹槽倒角，並以基準面雙面校正消除翻面錯位。',
        scoreRatio: 1.0,
        commentary: '評審頻頻點頭：非常紮實的 CNC 刀路與公差實務經驗。',
      },
      {
        id: 'hand_sand_fix',
        label: '機床切不進去或切歪的地方，全部拿去工作桌用砂紙磨到好看為止。',
        scoreRatio: 0.5,
        commentary: '評審笑了笑：手工精神可嘉，但缺乏從 CAD 源頭預防的 DFM 思維。',
      },
      {
        id: 'outsource_no_idea',
        label: '我們直接把 STP 檔寄給加工廠，廠家回傳什麼我們就用什麼。',
        scoreRatio: 0.2,
        commentary: '評審提醒：學生主導的設計思考與製造回饋未能體現。',
      },
    ],
  },
  {
    id: 'jq_drag_breakdown',
    category: 'AERODYNAMICS',
    prompt:
      '「你們車身最大的寄生阻力來源是哪裡？你們針對該區域做了什麼具體改進？」',
    options: [
      {
        id: 'wheel_wake_channel',
        label:
          '車輪外露尾流約佔總阻力一半；我們用弧形前翼整合輪艙整流罩把氣流向外導引，並拉長側箱與漸進 Loft 縮小鼻錐與車尾低壓回流區。',
        scoreRatio: 1.0,
        commentary: '評審記下高分：準確指出輪艙尾流佔比並提出針對性氣動控制。',
      },
      {
        id: 'mirror_finish',
        label: '最大阻力是表面摩擦力，所以我們噴了五層亮光漆讓它變光滑。',
        scoreRatio: 0.45,
        commentary: '評審指正：表面光潔度有幫助，但壓差阻力與輪胎尾流才是主要矛盾。',
      },
      {
        id: 'halo_shape',
        label: '應該就是駕駛艙前面那根 Halo 擋風吧，我們把它縮到幾乎看不見。',
        scoreRatio: 0.25,
        commentary: '評審皺眉：請注意 Halo 與虛擬駕駛員體積的強制規則要求。',
      },
    ],
  },
  {
    id: 'jq_sustainability',
    category: 'ENTERPRISE & SUSTAINABILITY',
    prompt:
      '「除了追求最快秒數，你們車隊在專案週期中如何落實可持續發展或社區推廣？」',
    options: [
      {
        id: 'waste_reuse_openday',
        label:
          '我們把 3D 打印支撐與剩餘耗材再製成可重複試射的演示車，並於學校開放日邀請小學生親自發射體驗工程樂趣，同時統計專案碳足跡。',
        scoreRatio: 1.0,
        commentary: '評審眼睛一亮：既有實際材料減廢案例，又有可量化的社區推廣影響力。',
      },
      {
        id: 'green_logo',
        label: '我們在展位海報上印了環保標誌，並且用回收紙箱裝車隊工具。',
        scoreRatio: 0.55,
        commentary: '評審點頭：是個開始，但希望能看到更深入產品生命週期的行動。',
      },
      {
        id: 'speed_only',
        label: '比賽規則重點是速度，材料廢料我們切完就全部直接丟進垃圾桶了。',
        scoreRatio: 0.15,
        commentary: '評審搖頭：現代工程競賽非常看重團隊的社會與環境責任。',
      },
    ],
  },
  {
    id: 'jq_scrutineering_margin',
    category: 'COMPLIANCE & QA',
    prompt:
      '「面對極限輕量化與賽前檢錄扣分的風險，你們的品質管控流程如何設定安全邊際？」',
    options: [
      {
        id: 'cad_section_margin',
        label:
          '在 CAD 階段保留 0.3mm 禁區與壁厚安全裕度，配合剖面檢查與實體 50.5g 目標配重，並按規則編號逐頁自檢工程圖。',
        scoreRatio: 1.0,
        commentary: '評審給予滿分肯定：嚴謹的品質保證文化才是頂尖車隊的特徵。',
      },
      {
        id: 'pray_50g',
        label: '目標直接設在 50.00g，大不了現場在秤上臨時黏幾片膠帶補重量。',
        scoreRatio: 0.4,
        commentary: '評審苦笑：賽場環境濕度與電子秤誤差很容易讓 50.00g 當場翻車。',
      },
      {
        id: 'never_checked',
        label: '只要 CAD 看起來沒撞到車輪，我們通常就直接送去檢錄了。',
        scoreRatio: 0.1,
        commentary: '評審嚴肅提醒：不經預檢的賽車極易在正規賽場吞下巨額罰分。',
      },
    ],
  },
];
