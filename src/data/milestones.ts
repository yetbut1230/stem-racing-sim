import type { Milestone } from '../types.ts';

export const MILESTONES: Milestone[] = [
  {
    id: 'ms_wk4_aero',
    week: 4,
    code: '第 4 週工程節點',
    title: '氣動佈局定型：前翼與側箱方案抉擇',
    description:
      '車身基礎線型已確定，本週必須鎖定前翼與 Sidepod 氣動構型，後續 CFD 迭代與 CNC 刀路都將圍繞此方案展開。',
    choices: [
      {
        id: 'fe_swept',
        label: 'Formula E 式一體掃掠前翼 + 淚滴型長側箱',
        hint: '氣動 ++ / 檔案 + / 製造難度上升（合規 -2） / 經費 -HK$300',
        outcome:
          '導入全高輪艙整流罩與流線長側箱，Ansys Discovery 顯示前輪尾流成功繞過側箱根部，但曲面加工要求提高。',
        delta: {
          stats: { aero: 12, portfolio: 5, compliance: -2 },
          budget: -300,
          carWeight: -0.5,
          setFlags: ['aero_fe_swept'],
        },
      },
      {
        id: 'balanced_wing',
        label: '穩健雙片式前翼 + 標準 G2 圓角側箱',
        hint: '氣動 + / 製造 + / 合規 +4 / 無額外經費',
        outcome:
          '保留充裕禁區安全餘量與標準化端板，校內加工容錯極高，工程團隊推進節奏穩健。',
        delta: {
          stats: { aero: 6, mfg: 5, compliance: 4 },
          setFlags: ['aero_balanced'],
        },
      },
      {
        id: 'extreme_wedge',
        label: '極端窄楔形超薄鼻錐（壓縮至規則下限）',
        hint: '氣動 +++ / 車重 -1.4g / 合規 -8 / 製造 -3',
        outcome:
          '正投影迎風面積壓到極致，風阻係數大降，但鼻錐最薄處逼近 1.5mm，後續 CNC 與運輸都是地獄考驗。',
        delta: {
          stats: { aero: 15, mfg: -3, compliance: -8 },
          carWeight: -1.4,
          setFlags: ['aero_extreme_thin'],
        },
      },
    ],
  },
  {
    id: 'ms_wk9_mfg',
    week: 9,
    code: '第 9 週工程節點',
    title: '核心製造路線：CNC 加工與輪轂工藝',
    description:
      '距離交車越來越近，你必須決定 V.1 / V.2 正式賽車的加工與輪轂製作策略。',
    choices: [
      {
        id: 'inhouse_cnc_sla',
        label: '校內 Denford 3 軸精銑 + 自研 SLA 雙輻輕量輪',
        hint: '製造 +10 / 檔案 +6 / 經費 -HK$450 / 體力 -10',
        outcome:
          '團隊全程主導刀路設定與 2000 號水砂紙打磨，並在 Portfolio 詳細寫出「自製 DFM 檢核與輪轂 FEA 減重 24.9%」。',
        delta: {
          stats: { mfg: 10, portfolio: 6, compliance: 3 },
          budget: -450,
          stamina: -10,
          carWeight: -0.7,
          setFlags: ['mfg_inhouse_sla'],
        },
      },
      {
        id: 'outsource_5axis',
        label: '重金外包工業級 5 軸 CNC 加工 + 碳纖軸套',
        hint: '製造 +14 / 合規 +8 / 經費 -HK$1,800 / 檔案 -2',
        outcome:
          '工廠回傳的車身表面精度無可挑剔，公差幾乎為零；但經費槽瞬間見底，評審也可能會追問多少工藝由學生親自完成。',
        delta: {
          stats: { mfg: 14, compliance: 8, portfolio: -2 },
          budget: -1800,
          carWeight: -0.4,
          setFlags: ['mfg_outsource'],
        },
      },
      {
        id: 'manual_grind',
        label: '校內粗切後全手工砂紙打磨修復 + 備用標準輪',
        hint: '經費省下 / 體力 -16 / 製造 +4 / 氣動 +3',
        outcome:
          '全隊手指磨到發白，成功把翻面錯位與刀紋修平，但兩側對稱度全靠手感與卡尺死撐。',
        delta: {
          stats: { mfg: 4, aero: 3, presentation: 3 },
          stamina: -16,
          budget: -100,
          setFlags: ['mfg_hand_finish'],
        },
      },
    ],
  },
  {
    id: 'ms_wk13_sprint',
    week: 13,
    code: '第 13 週工程節點',
    title: '港澳區賽前夕：最後三週衝刺決策',
    description:
      '離 Week 16 港澳區賽只剩最後三週！工程組還想改新版氣動套件，企業組還在催展位圖稿。',
    choices: [
      {
        id: 'rush_v2_car',
        label: '硬上 V.2 終極改版新車（重跑 CFD + 連夜重銑）',
        hint: '氣動 +10 / 製造 +6 / 體力 -18 / 合規 -5 / 經費 -HK$550',
        outcome:
          '搶在最後關頭把 CO2 氣瓶室改為 52mm 平順 Loft 過渡，阻力再降一檔，但檢錄尺寸得全部重新核對！',
        delta: {
          stats: { aero: 10, mfg: 6, compliance: -5 },
          budget: -550,
          stamina: -18,
          carWeight: -0.6,
          setFlags: ['sprint_v2_car'],
        },
      },
      {
        id: 'freeze_car_polish_docs',
        label: '凍結車型不再大改，全力打磨 D&E Portfolio 與 Pit Display',
        hint: '檔案 +12 / 簡報 +10 / 合規 +5 / 體力 -8',
        outcome:
          '工程組把現有車型打磨封釉到鏡面並完成全套 P-prefix 工程圖，企業組把展板與講稿對齊到一秒不差。',
        delta: {
          stats: { portfolio: 12, presentation: 10, compliance: 5 },
          stamina: -8,
          setFlags: ['sprint_docs_lock'],
        },
      },
      {
        id: 'track_ballast_drill',
        label: '泡在 20m 跑道密集試射 15 次 + 精準配重與發車特訓',
        hint: '合規 +10 / 製造 +5 / 發射穩定度提升 / 經費 -HK$400',
        outcome:
          '記下十幾組實測秒數與輪軸摩擦趨勢，將車重精準鎖在 50.4g 安全線，反應時間也更穩了。',
        delta: {
          stats: { compliance: 10, mfg: 5, aero: 3 },
          budget: -400,
          stamina: -10,
          setFlags: ['sprint_track_drill'],
        },
      },
    ],
  },
  {
    id: 'ms_wk20_world',
    week: 20,
    worldOnly: true,
    code: '第 20 週世界賽節點',
    title: '世界總決賽軍備競賽：終極升級方向',
    description:
      '站上世界賽舞台，面對動輒 0.96s 級別的歐美澳頂尖車隊，港澳代表隊必須決定最後資源投向。',
    choices: [
      {
        id: 'world_v3_aero',
        label: '開發 World Spec V.3 G3 連續車身 + 陶瓷軸承升級',
        hint: '氣動 +14 / 製造 +8 / 經費 -HK$1,600 / 體力 -14',
        outcome:
          '不惜工本升級低阻軸承與流線尾艙，數據直指世界一線賽道時間，但錢包也再次拉響警報。',
        delta: {
          stats: { aero: 14, mfg: 8 },
          budget: -1600,
          stamina: -14,
          carWeight: -0.5,
          setFlags: ['world_v3_spec'],
        },
      },
      {
        id: 'world_sustainability_story',
        label: '打造「廢料再生車＋開放日傳承」可持續發展專題展位',
        hint: '簡報 +14 / 檔案 +10 / 經費 -HK$900',
        outcome:
          '將剩餘 3D 打印廢料製作的可重複試射展示車與社區推廣數據搬上世界賽 Pit Display，評審頻頻點頭。',
        delta: {
          stats: { presentation: 14, portfolio: 10, compliance: 4 },
          budget: -900,
          stamina: -8,
          setFlags: ['world_sustainability'],
        },
      },
      {
        id: 'world_zero_error',
        label: '零失誤檢錄強化＋全英文高壓模擬評審特訓',
        hint: '合規 +12 / 簡報 +10 / 體力 -10 / 經費 -HK$500',
        outcome:
          '逐條翻譯並對照國際賽新規條文，確保世界賽舞台一分都不會被檢錄扣掉。',
        delta: {
          stats: { compliance: 12, presentation: 10, portfolio: 4 },
          budget: -500,
          stamina: -10,
          setFlags: ['world_zero_error'],
        },
      },
    ],
  },
];
