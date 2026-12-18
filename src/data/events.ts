import type { GameEvent } from '../types.ts';

export const GAME_EVENTS: GameEvent[] = [
  // === 1–21: Upgraded Classic Events (with conditional options, risk checks & chain triggers) ===
  {
    id: 'ev_cnc_thinwall',
    code: '突發狀況・CNC 驚魂',
    title: 'CNC 跑到 98% 時後輪凹槽薄壁崩了一塊',
    description:
      'Denford 機床最後兩分鐘精修，後輪窩 1.5mm 下延薄壁突然「啪」一聲飛出去一小角。',
    minWeek: 3,
    maxWeek: 15,
    chainTag: 'DFM 逆襲鏈 Ch.1',
    choices: [
      {
        id: 'redesign_recess',
        label: '立刻改 CAD 抬高凹槽底緣，連夜重切一塊新料',
        hint: '製造 +5 / 合規 +4 / 經費 -HK$300 / 體力 -10 · 開啟 DFM 逆襲線',
        outcome: '根治結構弱點！全隊把這次失效原因與改版對比圖好好存了下來。',
        delta: {
          stats: { mfg: 5, compliance: 4 },
          budget: -300,
          stamina: -10,
          setFlags: ['chain_cnc_comeback'],
        },
      },
      {
        id: 'denford_save',
        label: '微調 G-code 進給率現場補銑平順圓角',
        hint: '製造 +7 / 氣動 +3 / 無額外耗材費',
        outcome: '憑藉對機床手感的精準掌握，直接把破損邊緣修成了流線導流槽！',
        delta: {
          stats: { mfg: 7, aero: 3 },
          setFlags: ['chain_cnc_comeback'],
        },
        requirement: {
          talentId: 'denford_whisperer',
          label: '需天賦：Denford 機床耳語者',
        },
      },
      {
        id: 'epoxy_patch',
        label: '用補土跟膠水糊上去，2000 號水砂紙打磨假裝沒事',
        hint: '省錢 / 合規 -5 / 氣動 -2',
        outcome: '遠看完全看不出來，但你自己心裡清楚檢錄卡尺一量就會心虛。',
        delta: { stats: { compliance: -5, aero: -2 }, carWeight: 0.4 },
      },
    ],
  },
  {
    id: 'ev_cnc_dfm_showcase',
    code: '突發狀況・DFM 逆襲',
    title: '將「薄壁崩裂修復」寫成 DFM 迭代案例送審',
    description:
      '整理先前 CNC 事故與抬高凹槽後的成品對比照時，指導老師發現這段失敗→分析→根治的脈絡極具說服力。',
    minWeek: 6,
    maxWeek: 22,
    requireFlags: ['chain_cnc_comeback'],
    chainTag: 'DFM 逆襲鏈 Ch.2',
    choices: [
      {
        id: 'full_dfm_spread',
        label: '製作雙頁「失效分析與最小半徑檢核」專題拉頁',
        hint: '檔案 +10 / 簡報 +6 / 體力 -8',
        outcome: '這組對比圖成為全份 D&E Portfolio 最亮眼的工程實證章節！',
        delta: {
          stats: { portfolio: 10, presentation: 6 },
          stamina: -8,
          setFlags: ['dfm_legend'],
        },
      },
      {
        id: 'brief_note',
        label: '附在附錄當作小註解帶過就好',
        hint: '檔案 +4 / 合規 +3',
        outcome: '中規中矩補齊了製造過程記錄。',
        delta: { stats: { portfolio: 4, compliance: 3 } },
      },
    ],
  },
  {
    id: 'ev_flip_misalign',
    code: '突發狀況・翻面玄學',
    title: '3 軸翻面裝夾偏了 0.8mm，左右側箱不對稱',
    description:
      '手動把泡沫塊翻轉 180 度再對零點時沒夾正，切完發現左邊側箱比右邊薄了一圈。',
    minWeek: 4,
    maxWeek: 15,
    choices: [
      {
        id: 'datum_rezero',
        label: '用卡尺重校基準邊，寫進 DFM 檢討章節並重切',
        hint: '檔案 +5 / 製造 +4 / 經費 -HK$280 / 體力 -8',
        outcome: '壞事變好素材！評審超愛看你們如何從翻面誤差收斂到零錯位。',
        delta: { stats: { portfolio: 5, mfg: 4 }, budget: -280, stamina: -8 },
      },
      {
        id: 'sand_symmetrical',
        label: '賭一把！拿砂紙把厚的那側極限磨瘦到對稱',
        hint: '風險檢定・製造檢定：成功車重 -0.9g＋氣動 +4 / 失敗磨穿車殼',
        outcome: '你拿著 400 號砂紙屏住呼吸開始磨……',
        delta: {},
        riskCheck: {
          stat: 'mfg',
          baseChance: 42,
          scale: 0.7,
          successOutcome: '手感神乎其技！兩側對稱度誤差壓在 0.1mm 內，順便減重 0.9g！',
          successDelta: { stats: { aero: 4, mfg: 4 }, carWeight: -0.9, stamina: -10 },
          failOutcome: '磨過頭露出一條小裂縫，只好趕緊塗補土救場。',
          failDelta: { stats: { aero: -4, compliance: -5 }, stamina: -10 },
        },
      },
    ],
  },
  {
    id: 'ev_underweight_498',
    code: '突發狀況・電子秤警報',
    title: '完漆後上秤：49.8g！差 0.2g 直接不及格',
    description:
      '砂紙一不小心磨太爽，噴完底漆電子秤冷冷地顯示 49.8g，低於 50.0g 法定最低重量。',
    minWeek: 5,
    maxWeek: 23,
    choices: [
      {
        id: 'tungsten_ballast',
        label: '在底盤重心槽內嵌配重塊＋噴多兩層保護光油',
        hint: '車重 +1.0g / 合規 +6 / 氣動 +2 / 經費 -HK$150',
        outcome: '精準回到安全線！漆面還順便變得像鏡子一樣亮。',
        delta: { carWeight: 1.0, stats: { compliance: 6, aero: 2 }, budget: -150 },
      },
      {
        id: 'tape_washer',
        label: '臨時在車底凹槽黏兩片墊片加電工膠帶',
        hint: '車重 +0.8g / 免費 / 合規 -4 / 氣動 -4',
        outcome: '重量過關了，但賽車底盤像打了補丁，檢錄官看了眉頭一皺。',
        delta: { carWeight: 0.8, stats: { compliance: -4, aero: -4 } },
      },
    ],
  },
  {
    id: 'ev_ansys_oom',
    code: '突發狀況・算力爆炸',
    title: 'Ansys 劃分加密邊界層網格吃爆記憶體',
    description:
      '為了抓出前翼與輪艙之間的渦流，加密網格一按下去，電腦瞬間卡死當機。',
    minWeek: 2,
    maxWeek: 21,
    choices: [
      {
        id: 'symmetry_plane',
        label: '啟用對稱面半車模擬，在關鍵尾流區局部加密',
        hint: '氣動 +6 / 檔案 +4 / 體力 -6',
        outcome: '算力減半、精度不減！還順便截了一組超乾淨的無 UI 速度雲圖。',
        delta: { stats: { aero: 6, portfolio: 4 }, stamina: -6 },
      },
      {
        id: 'overclock_mesh',
        label: '清空背景程式硬跑 800 萬全車加密網格',
        hint: '風險檢定・氣動檢定：成功抓出黃金導流角 / 失敗當機白忙整晚',
        outcome: '筆電風扇像噴射機一樣狂轉……',
        delta: {},
        riskCheck: {
          stat: 'aero',
          baseChance: 45,
          scale: 0.65,
          successOutcome: '竟然真的收斂了！成功抓出鼻翼內側隱藏渦流並降阻成功！',
          successDelta: { stats: { aero: 10, portfolio: 5 }, stamina: -10 },
          failOutcome: '進度條卡在 94% 藍屏重啟，熬了一整晚只剩截圖碎檔。',
          failDelta: { stats: { aero: -2 }, stamina: -14 },
        },
      },
      {
        id: 'coarse_mesh',
        label: '把網格調粗一檔，能出圖交差就好',
        hint: '體力 +4 / 氣動 -3 / 檔案 -2',
        outcome: '五分鐘出圖收工，但氣動結果跟實際跑道對不上。',
        delta: { stats: { aero: -3, portfolio: -2 }, stamina: 4 },
      },
    ],
  },
  {
    id: 'ev_midterm_clash',
    code: '突發狀況・學業衝突',
    title: '期中測驗撞上賽季最忙的一週',
    description:
      '下週就是校內大測，偏偏昨晚剛發現 CO2 氣瓶室壁厚有一邊偏薄，全員陷入兩難。',
    minWeek: 5,
    maxWeek: 14,
    choices: [
      {
        id: 'split_shifts',
        label: '排班輪流顧機床與讀書，熬夜硬扛雙線作戰',
        hint: '製造 +4 / 檔案 +4 / 體力 -18',
        outcome: '測驗勉強及格、車也準時出爐，代價是全員隔天早自習集體斷片。',
        delta: { stats: { mfg: 4, portfolio: 4 }, stamina: -18 },
      },
      {
        id: 'pause_for_exams',
        label: '先暫停兩天備賽顧好成績，免得被老師停用實驗室',
        hint: '體力 +16 / 合規 +2',
        outcome: '老師看到成績單露出了滿意微笑，工坊鑰匙保住了。',
        delta: { stamina: 16, stats: { compliance: 2 } },
      },
    ],
  },
  {
    id: 'ev_canva_crash',
    code: '突發狀況・檔案災害',
    title: '凌晨三點 Canva 排版卡頓，十頁工程圖未保存？',
    description:
      'Portfolio 塞滿高畫質渲染圖與 Zebra 分析截圖，瀏覽器突然閃退轉圈。',
    minWeek: 6,
    maxWeek: 23,
    choices: [
      {
        id: 'compress_structure',
        label: '重開後改用精簡結構化版型，圖表轉為輕量矢量',
        hint: '檔案 +6 / 簡報 +3 / 體力 -8',
        outcome: '不僅救回所有頁面，整體載入與列印清晰度還大幅提升。',
        delta: { stats: { portfolio: 6, presentation: 3 }, stamina: -8 },
      },
      {
        id: 'architect_backup',
        label: '早就用分層組件＋本土備份同步，一鍵還原順便微調留白',
        hint: '檔案 +9 / 簡報 +5 / 體力 -2',
        outcome: '工程藍手冊架構發揮神威，十分鐘收工睡覺！',
        delta: { stats: { portfolio: 9, presentation: 5 }, stamina: -2 },
        requirement: {
          talentId: 'canva_architect',
          label: '需天賦：工程藍排版大師',
        },
      },
      {
        id: 'panic_export',
        label: '趁還能動趕快全部截圖拼進 PDF，細節先不管了',
        hint: '省體力 +2 / 檔案 -3',
        outcome: '雖然保住了檔案，但放大看文字邊緣糊成一團。',
        delta: { stats: { portfolio: -3 }, stamina: 2 },
      },
    ],
  },
  {
    id: 'ev_sla_warp',
    code: '突發狀況・輪轂變形',
    title: 'SLA 樹脂打印輪轂二次固化後輕微偏心',
    description:
      '拆支撐去 UV 燈箱固化時沒翻面均勻照射，輪轂轉起來有 0.4mm 的擺動。',
    minWeek: 4,
    maxWeek: 22,
    choices: [
      {
        id: 'reprint_flared',
        label: '調整支撐角度＋加厚輪緣到 1.5mm 重新打印一組',
        hint: '製造 +6 / 合規 +4 / 經費 -HK$220 / 體力 -6',
        outcome: '新輪轂轉起來完全無偏心，順便把 FEA 應力峰值降低了 60%。',
        delta: { stats: { mfg: 6, compliance: 4 }, budget: -220, stamina: -6 },
      },
      {
        id: 'sand_axle_hole',
        label: '拿圓銼刀稍微擴一下軸孔，勉強裝上去轉得動就行',
        hint: '免費 / 合規 -4 / 氣動 -3',
        outcome: '高速衝刺時輪胎會微幅抖動，平白吃掉不少機械動能。',
        delta: { stats: { compliance: -4, aero: -3 } },
      },
    ],
  },
  {
    id: 'ev_sponsor_ghost',
    code: '突發狀況・贊助商冷處理',
    title: '精密加工廠老闆收到企劃書後已讀不回',
    description:
      '原本看中的本土精密製造贊助商遲遲沒下文，下週加工耗材費就要到期。',
    minWeek: 2,
    maxWeek: 12,
    chainTag: '贊助商合作鏈 Ch.1',
    choices: [
      {
        id: 'pitch_value_deck',
        label: '連夜改寫帶曝光數據與車身塗裝位的精簡提案再追擊',
        hint: '經費 +HK$900 / 簡報 +5 / 體力 -10 · 開啟贊助合作線',
        outcome: '對方工程經理看到你們的 CAD 圖與校內曝光預估，回信約你們下階段帶原型車面談！',
        delta: {
          budget: 900,
          stats: { presentation: 5 },
          stamina: -10,
          setFlags: ['chain_sponsor_1'],
        },
      },
      {
        id: 'cut_spending',
        label: '認命縮減預算，改用校內現成庫存材料撐過去',
        hint: '經費 +HK$350（節流） / 體力 -2',
        outcome: '把能省的耗材費全砍了下來，暫時撐過這週。',
        delta: { budget: 350, stamina: -2 },
      },
    ],
  },
  {
    id: 'ev_sponsor_factory_visit',
    code: '突發狀況・工廠面談',
    title: '精密加工廠邀請你們帶原型車現場簡報！',
    description:
      '上回追擊的企業老闆想親眼看看學生的 DFM 設計水準，決定是否追加技術冠名贊助。',
    minWeek: 5,
    maxWeek: 19,
    requireFlags: ['chain_sponsor_1'],
    excludeFlags: ['chain_sponsor_2'],
    chainTag: '贊助商合作鏈 Ch.2',
    choices: [
      {
        id: 'confident_demo',
        label: '帶上車殼剖面與 BOM 成本表正面答辯',
        hint: '風險檢定・簡報檢定：大成功 +HK$1,800 ＋ 解鎖終章 / 失敗僅拿慰問金',
        outcome: '老闆拿起游標卡尺仔細端詳你們的車殼……',
        delta: {},
        riskCheck: {
          stat: 'presentation',
          baseChance: 48,
          scale: 0.72,
          successOutcome: '老闆拍案叫絕！直接批出 HK$1,800 現金贊助並答應後續幫做治具！',
          successDelta: {
            budget: 1800,
            stats: { presentation: 7, portfolio: 4 },
            stamina: -8,
            setFlags: ['chain_sponsor_2'],
          },
          failOutcome: '被現場問倒兩個公差問題，老闆給了 HK$500 車馬費鼓勵再改進。',
          failDelta: {
            budget: 500,
            stats: { presentation: 2 },
            stamina: -6,
          },
        },
      },
      {
        id: 'high_pres_sweep',
        label: '直接開啟全套品牌價值與雙語展位簡報壓場',
        hint: '簡報 +8 / 經費 +HK$2,000 / 必成並開啟終章',
        outcome: '完全展現冠軍級企業簡報實力，對方當場拍板成為首席技術贊助商！',
        delta: {
          budget: 2000,
          stats: { presentation: 8, portfolio: 5 },
          setFlags: ['chain_sponsor_2'],
        },
        requirement: {
          stat: { key: 'presentation', min: 48 },
          label: '需 簡報推廣 >= 48',
        },
      },
    ],
  },
  {
    id: 'ev_sponsor_title_deal',
    code: '突發狀況・冠名合約',
    title: '首席贊助商加碼提供免費精密鋁夾具與賽車塗裝費！',
    description:
      '工廠師傅對你們的迭代精神讚不絕口，決定全力支援車隊衝擊賽事頒獎台。',
    minWeek: 9,
    maxWeek: 23,
    requireFlags: ['chain_sponsor_2'],
    excludeFlags: ['sponsor_story_done'],
    chainTag: '贊助商合作鏈 Ch.3',
    choices: [
      {
        id: 'accept_title_deal',
        label: '簽署冠名合作：Logo 上車身＋接收精密雙面治具',
        hint: '經費 +HK$1,500 / 製造 +8 / 合規 +6 / 達成贊助成就線',
        outcome: '車隊資金與加工精度雙雙起飛，還多了一個超強企業合作故事能講給評審聽！',
        delta: {
          budget: 1500,
          stats: { mfg: 8, compliance: 6, presentation: 5 },
          setFlags: ['sponsor_story_done'],
        },
      },
    ],
  },
  {
    id: 'ev_tether_jam',
    code: '突發狀況・試射驚險',
    title: '20m 跑道實測時導線環（Tether Guide）輕微卡線',
    description:
      '發射後賽車前段速度超快，但在 12 公尺處突然輕微彈跳，檢查發現導線環孔位偏緊。',
    minWeek: 6,
    maxWeek: 23,
    choices: [
      {
        id: 'brass_eyelet',
        label: '加裝低摩擦導線套環並微調前後支撐座同軸度',
        hint: '合規 +7 / 氣動 +4 / 經費 -HK$180',
        outcome: '接下來三次實測車身貼地筆直如軌道列車，單圈紀錄直接刷新！',
        delta: { stats: { compliance: 7, aero: 4 }, budget: -180 },
      },
      {
        id: 'enlarge_hole',
        label: '直接拿電鑽把螺絲眼環掰大一點省事',
        hint: '免費 / 合規 -4 / 製造 -2',
        outcome: '線是不卡了，但賽車跑起來左右微晃，還是損失了不少速度。',
        delta: { stats: { compliance: -4, mfg: -2 } },
      },
    ],
  },
  {
    id: 'ev_open_day',
    code: '突發狀況・校園推廣',
    title: '學校開放日邀請車隊設攤展示與小學生互動試射',
    description:
      '老師希望你們在開放日擺出賽車與展位，順便讓來訪的小學生體驗發射流程。',
    minWeek: 4,
    maxWeek: 18,
    chainTag: '開放日環保車鏈 Ch.1',
    choices: [
      {
        id: 'recycled_demo_car',
        label: '用廢棄 3D 打印粉紅餘料做一台耐撞展示車開放試射',
        hint: '簡報 +9 / 檔案 +5 / 體力 -10 / 經費 -HK$150 · 開啟社區媒體線',
        outcome: '現場排起長龍！這段環保教育推廣還成了口頭簡報的絕佳亮點。',
        delta: {
          stats: { presentation: 9, portfolio: 5 },
          stamina: -10,
          budget: -150,
          setFlags: ['open_day_demo'],
        },
      },
      {
        id: 'poster_only',
        label: '只放海報跟舊車殼靜態展示，趕快回工坊繼續調車',
        hint: '簡報 +2 / 製造 +3 / 體力 -2',
        outcome: '省下大量時間專注工程調校，不過攤位氣氛稍顯冷清。',
        delta: { stats: { presentation: 2, mfg: 3 }, stamina: -2 },
      },
    ],
  },
  {
    id: 'ev_open_day_media',
    code: '突發狀況・社區報導',
    title: '粉紅環保展示車爆紅！區報與校訊前來專訪',
    description:
      '開放日小學生排隊發射再生材料車的影片在校友圈轉傳，編輯想報導你們的可持續工程理念。',
    minWeek: 7,
    maxWeek: 23,
    requireFlags: ['open_day_demo'],
    excludeFlags: ['open_day_media_done'],
    chainTag: '開放日環保車鏈 Ch.2',
    choices: [
      {
        id: 'sustainability_report',
        label: '公開耗材回收數據表與 STEM 科普講義',
        hint: '簡報 +8 / 檔案 +7 / 經費 +HK$650（家長會獎勵）',
        outcome: '可持續發展分項直接拉滿，家長會還熱情贊助了一筆材料津貼！',
        delta: {
          stats: { presentation: 8, portfolio: 7 },
          budget: 650,
          setFlags: ['open_day_media_done'],
        },
      },
    ],
  },
  {
    id: 'ev_drawing_tolerance',
    code: '突發狀況・工程圖地雷',
    title: '對照比賽新規，發現工程圖漏標了基準孔距與公差',
    description:
      '檢查 C2.9.2 工程圖規範時，赫然發現輪軸中心距標註和實車差了 0.5mm，且缺視圖比例。',
    minWeek: 7,
    maxWeek: 23,
    choices: [
      {
        id: 'fix_p_prefix',
        label: '按 P-prefix 規則重出完整三視圖與局部剖面尺寸',
        hint: '合規 +9 / 檔案 +6 / 體力 -12',
        outcome: '20 頁 A4 橫向工程圖整齊得像官方教材，檢錄扣分風險驟降！',
        delta: { stats: { compliance: 9, portfolio: 6 }, stamina: -12 },
      },
      {
        id: 'lawyer_auto_fix',
        label: '照腦中背熟的 P-prefix 檢查清單三十分鐘火速補齊',
        hint: '合規 +11 / 檔案 +6 / 無體力負擔',
        outcome: '連字號與隱藏線規範一次過關，檢錄官拿放大鏡都挑不出毛病！',
        delta: { stats: { compliance: 11, portfolio: 6 } },
        requirement: {
          talentId: 'rulebook_lawyer',
          label: '需天賦：技術規則背誦機',
        },
      },
      {
        id: 'leave_it',
        label: '評審應該不會拿放大鏡逐頁量吧……先交再說',
        hint: '省力 / 合規 -8',
        outcome: '省了一晚時間，但把命運交給檢錄員當天的心情了。',
        delta: { stats: { compliance: -8 } },
      },
    ],
  },
  {
    id: 'ev_print_color_shift',
    code: '突發狀況・印表機背刺',
    title: '展板輸出實體一看：深工程藍印成了暗紫色',
    description:
      '影印店沒轉 CMYK，精心設計的 #16324F 展板實物偏色，還帶一點橫向條紋。',
    minWeek: 9,
    maxWeek: 23,
    choices: [
      {
        id: 'reprint_cmyk',
        label: '現場改色票打樣重印，絕不讓展位降格',
        hint: '簡報 +7 / 經費 -HK$450 / 體力 -6',
        outcome: '重印後的銳利白底深藍展板直接拉高整個攤位質感！',
        delta: { stats: { presentation: 7 }, budget: -450, stamina: -6 },
      },
      {
        id: 'keep_purple',
        label: '自嘲這是「限定版賽道暮光紫」，省錢將就用',
        hint: '免費 / 簡報 -5',
        outcome: '錢是省了，不過現場燈光一照還是顯得有點突兀。',
        delta: { stats: { presentation: -5 } },
      },
    ],
  },
  {
    id: 'ev_track_pb',
    code: '突發狀況・測試高光時刻',
    title: '夜間試射跑出創隊以來最快 20m 秒數！',
    description:
      '經過輪軸拋光與車尾微調後，測試計時器跳出了全隊不敢相信的新紀錄，全場歡呼。',
    minWeek: 8,
    maxWeek: 23,
    choices: [
      {
        id: 'log_telemetry',
        label: '詳細記錄氣溫、氣瓶批次與秒數曲線寫進 Portfolio',
        hint: '氣動 +5 / 檔案 +6 / 簡報 +3',
        outcome: '用真實物理測試數據驗證了 CFD 趨勢，評審最吃「理論與實測閉環」這套！',
        delta: { stats: { aero: 5, portfolio: 6, presentation: 3 } },
      },
      {
        id: 'celebrate_bubbletea',
        label: '全隊去喝手搖飲慶祝休息一晚！',
        hint: '體力 +18 / 氣動 +3 / 經費 -HK$160',
        outcome: '緊張了兩個月的團隊士氣瞬間回滿，繼續衝刺！',
        delta: { stamina: 18, stats: { aero: 3 }, budget: -160 },
      },
    ],
  },
  {
    id: 'ev_co2_leak',
    code: '突發狀況・氣瓶烏龍',
    title: '實測時發現刺破針偏心，氣瓶洩氣沒發射出去',
    description:
      '發射按鈕按下去只聽見「嘶——」一聲白煙冒出，賽車停在起點紋絲不動。',
    minWeek: 5,
    maxWeek: 22,
    choices: [
      {
        id: 'align_chamber',
        label: '用剖面圖檢查氣瓶室深度與同軸度，加墊圈校正',
        hint: '合規 +6 / 製造 +4 / 經費 -HK$120',
        outcome: '確認氣瓶室 52mm 定位與發射針完全對心，再無漏氣問題。',
        delta: { stats: { compliance: 6, mfg: 4 }, budget: -120 },
      },
      {
        id: 'blame_cartridge',
        label: '一定是這盒 CO2 氣瓶品質不良，換一顆重射',
        hint: '免費 / 製造 -2 / 合規 -3',
        outcome: '換了氣瓶偶爾正常，但隱患其實一直留在氣瓶室里。',
        delta: { stats: { mfg: -2, compliance: -3 } },
      },
    ],
  },
  {
    id: 'ev_rival_spy',
    code: '突發狀況・友校刺探',
    title: '社群平台滑到競爭校放出 0.99s 測試短片',
    description:
      '別校車隊發了限時動態，配速表清楚寫著破秒成績，隊內群組瞬間安靜三分鐘。',
    minWeek: 7,
    maxWeek: 15,
    chainTag: '勁敵對決鏈 Ch.1',
    choices: [
      {
        id: 'analyze_wake',
        label: '冷靜逐格分析對方的輪軸配置與尾流，找出自家突破口',
        hint: '氣動 +6 / 製造 +4 / 體力 -8 · 開啟勁敵反擊線',
        outcome: '發現對方犧牲結構強度換極輕，我們把對策記進氣動備忘錄！',
        delta: {
          stats: { aero: 6, mfg: 4 },
          stamina: -8,
          setFlags: ['chain_rival_intel'],
        },
      },
      {
        id: 'focus_total_pts',
        label: '不跟他們捲純速度，轉而把檢錄零扣分與簡報分數拉滿',
        hint: '檔案 +5 / 簡報 +6 / 合規 +4',
        outcome: 'STEM Racing 是 1000 分總合賽！綜合戰術讓全隊穩住心態。',
        delta: { stats: { portfolio: 5, presentation: 6, compliance: 4 } },
      },
    ],
  },
  {
    id: 'ev_rival_showdown',
    code: '突發狀況・賽前反超',
    title: '針對勁敵 0.99s 弱點完成風洞級對策修改',
    description:
      '上回逐格拆解競爭校的前輪擾流缺陷後，你們的備用鼻錐與輪艙切角方案已經就緒。',
    minWeek: 11,
    maxWeek: 22,
    requireFlags: ['chain_rival_intel'],
    excludeFlags: ['rival_showdown_done'],
    chainTag: '勁敵對決鏈 Ch.2',
    choices: [
      {
        id: 'apply_counter_aero',
        label: '實裝無渦流導流邊角並完成雙氣瓶對比實測',
        hint: '氣動 +10 / 製造 +5 / 車重 -0.5g / 經費 -HK$280',
        outcome: '實測追上並反超對手模擬標竿！氣動組士氣爆棚。',
        delta: {
          stats: { aero: 10, mfg: 5 },
          carWeight: -0.5,
          budget: -280,
          setFlags: ['rival_showdown_done'],
        },
      },
    ],
  },
  {
    id: 'ev_livery_render',
    code: '突發狀況・塗裝視覺',
    title: '贊助商 Logo 與實車塗裝比例在渲染圖上打架',
    description:
      '車身曲面太窄，放完主贊助商與技術夥伴商標後看起來像貼滿廣告單。',
    minWeek: 7,
    maxWeek: 23,
    choices: [
      {
        id: 'clean_grid_livery',
        label: '改用留白幾何條紋＋主色系統一單色 Logo 排版',
        hint: '簡報 +7 / 檔案 +3 / 體力 -6',
        outcome: '成車質感瞬間媲美廠隊塗裝，連贊助商都主動轉發貼文。',
        delta: { stats: { presentation: 7, portfolio: 3 }, stamina: -6 },
      },
      {
        id: 'shrink_logos',
        label: '直接把所有 Logo 縮小 40% 塞到側箱底下',
        hint: '省事 / 簡報 -3 / 經費 -HK$100',
        outcome: '車子看起來素淨不少，但贊助商抱怨遠拍根本看不見名字。',
        delta: { stats: { presentation: -3 }, budget: -100 },
      },
    ],
  },

  // === 22–43: 22 Brand-New Rich STEM Racing Events ===
  {
    id: 'ev_teacher_audit',
    code: '突發狀況・導師突襲',
    title: '指導老師提前進行校內模擬檢錄＋10 分鐘拷問',
    description:
      '老師拿著游標卡尺與計時器突襲工作室：「假設我現在是官方檢錄官與工程評審！」',
    minWeek: 10,
    maxWeek: 23,
    choices: [
      {
        id: 'full_dress_rehearsal',
        label: '真刀真槍跑完整套簡報並記下每條批評逐一修訂',
        hint: '簡報 +6 / 合規 +6 / 體力 -10',
        outcome: '雖然被問到汗流浹背，但提前掃出了三個高機率被扣分的盲區！',
        delta: { stats: { presentation: 6, compliance: 6 }, stamina: -10 },
      },
      {
        id: 'skip_mock',
        label: '以車身還在固化為由推掉實車檢查，只口頭講解',
        hint: '體力 +2 / 合規 -4',
        outcome: '躲過了今晚的靈魂拷問，但實戰風險原封不動留了下來。',
        delta: { stamina: 2, stats: { compliance: -4 } },
      },
    ],
  },
  {
    id: 'ev_vacuum_clog',
    code: '突發狀況・泡沫雪崩',
    title: 'CNC 吸塵器管道堵塞，整個工坊變成白色下雪天',
    description:
      '模型泡沫粉塵噴得滿地都是，校工伯伯站在門口露出了核善的微笑。',
    minWeek: 2,
    maxWeek: 14,
    choices: [
      {
        id: 'clean_and_maintain',
        label: '停機徹底清管＋寫一份《工坊設備保養與安全風險表》',
        hint: '檔案 +5 / 合規 +3 / 體力 -9',
        outcome: '不僅安全過關，還順便補足了 Portfolio 最容易漏掉的風險管理章節！',
        delta: { stats: { portfolio: 5, compliance: 3 }, stamina: -9 },
      },
      {
        id: 'quick_sweep',
        label: '隨便掃進垃圾袋先跑完這刀再說',
        hint: '體力 -3 / 製造 +2 / 合規 -3',
        outcome: '機床滑軌積了些細粉塵，之後加工精度微幅下降。',
        delta: { stamina: -3, stats: { mfg: 2, compliance: -3 } },
      },
    ],
  },
  {
    id: 'ev_endmill_snap',
    code: '突發狀況・斷刀危機',
    title: '6.35mm 球頭刀在粗切時突然「鏘」一聲斷掉',
    description:
      '主軸轉速設定沒調好，實驗室最後一支備用長刃球頭刀直接斷成兩截。',
    minWeek: 3,
    maxWeek: 19,
    choices: [
      {
        id: 'express_carbide',
        label: '急單叫外送兩支塗層硬質合金刀頭救場',
        hint: '製造 +5 / 經費 -HK$480',
        outcome: '新刀頭鋒利得像切奶油，表面粗糙度反而降了一檔！',
        delta: { stats: { mfg: 5 }, budget: -480 },
      },
      {
        id: 'switch_flat_rough',
        label: '改用庫存平底刀分段階梯開粗＋手工修順',
        hint: '體力 -12 / 製造 +2 / 省錢',
        outcome: '耗時多一倍且手磨到發酸，總算沒耽誤本週進度。',
        delta: { stamina: -12, stats: { mfg: 2 } },
      },
    ],
  },
  {
    id: 'ev_wind_tunnel_borrow',
    code: '突發狀況・大學借場',
    title: '大學師兄幫忙預約到週六上午兩小時桌面風洞實測！',
    description:
      '難得能把實車放進煙霧流線風洞裡拍照兼測阻力，但得自備穩固支架且趕早班車。',
    minWeek: 5,
    maxWeek: 21,
    choices: [
      {
        id: 'smoke_flow_shoot',
        label: '帶齊單眼相機與三版前翼現場拍煙流對比大片',
        hint: '氣動 +8 / 檔案 +8 / 經費 -HK$250 / 體力 -12',
        outcome: '真實煙流圖跟 Ansys CFD 雲圖排在一起對比，評審看了直接給滿分印象！',
        delta: {
          stats: { aero: 8, portfolio: 8 },
          budget: -250,
          stamina: -12,
        },
      },
      {
        id: 'skip_wind_tunnel',
        label: '路途太遠又花錢，留在學校用 CFD 湊合就好',
        hint: '體力 +5',
        outcome: '在工坊多睡了一小時，錯過了難得的實體風洞數據。',
        delta: { stamina: 5 },
      },
    ],
  },
  {
    id: 'ev_zebra_crease',
    code: '突發狀況・曲面皺褶',
    title: 'Zebra 斑馬紋檢查發現側箱與 Halo 接縫有 G0 折痕',
    description:
      '放大檢視渲染圖才發現，導軌沒約束切線方向，氣流在這裡容易提早分離。',
    minWeek: 3,
    maxWeek: 20,
    choices: [
      {
        id: 'g3_spline_rebuild',
        label: '重拉多截面 Loft 導軌並用曲率梳檢查收斂',
        hint: '氣動 +7 / 檔案 +4 / 體力 -9',
        outcome: '斑馬條紋順暢滑過整台車身，連帶把駕駛員頭盔後方尾流也收窄了。',
        delta: { stats: { aero: 7, portfolio: 4 }, stamina: -9 },
      },
      {
        id: 'wizard_one_click',
        label: '用 G3 連續曲率接橋工具五分鐘無痛撫平',
        hint: '氣動 +10 / 檔案 +5 / 無體力消耗',
        outcome: '教科書級別的曲面品質！順便截了曲率梳對比圖放進 Portfolio。',
        delta: { stats: { aero: 10, portfolio: 5 } },
        requirement: {
          talentId: 'fusion_wizard',
          label: '需天賦：Fusion 曲面魔法師',
        },
      },
      {
        id: 'ignore_crease',
        label: '泡沫切出來磨一磨就看不見啦，繼續下一步',
        hint: '體力 +2 / 氣動 -3',
        outcome: '肉眼不太明顯，但高流速區邊界層分離依然存在。',
        delta: { stamina: 2, stats: { aero: -3 } },
      },
    ],
  },
  {
    id: 'ev_pit_booth_short',
    code: '突發狀況・展位搭建',
    title: '試組 Pit Display 時發現中軸立柱晃得像地震',
    description:
      'KT 板與鋁架接頭卡榫間隙太大，上面還準備擺兩台實車跟螢幕。',
    minWeek: 9,
    maxWeek: 23,
    choices: [
      {
        id: 'acrylic_gusset',
        label: '用雷射切割切一組亞加力三角補強片＋隱藏走線槽',
        hint: '簡報 +7 / 合規 +3 / 經費 -HK$260 / 體力 -7',
        outcome: '整座展位穩如泰山，電線全部藏進背板，看起來高級極了。',
        delta: {
          stats: { presentation: 7, compliance: 3 },
          budget: -260,
          stamina: -7,
        },
      },
      {
        id: 'duct_tape_back',
        label: '背後多黏兩條銀色大力膠帶撐過比賽當天',
        hint: '免費 / 簡報 -4',
        outcome: '正面看起來還好，但評審繞到側面看結構時眼神有點微妙。',
        delta: { stats: { presentation: -4 } },
      },
    ],
  },
  {
    id: 'ev_polish_gamble',
    code: '突發狀況・50.1g 刀尖跳舞',
    title: '是否將賽車再打磨削去最後 0.8g 追求極限輕量化？',
    description:
      '現在車重略高於黃金區間，如果多磨掉一點底漆與尾翼厚度有機會衝進最速檔，但也有風險磨破表層或掉下 50g。',
    minWeek: 10,
    maxWeek: 23,
    choices: [
      {
        id: 'precision_sand_risk',
        label: '上 3000 號水砂紙精細打磨賭極限重量',
        hint: '風險檢定・製造檢定：成功車重 -0.9g＋氣動 +5 / 失敗過輕罰風險',
        outcome: '全員盯著電子秤小數點後兩位屏息打磨……',
        delta: {},
        riskCheck: {
          stat: 'mfg',
          baseChance: 45,
          scale: 0.65,
          successOutcome: '精準削去 0.9g 並保持鏡面漆層！加速度直線上揚！',
          successDelta: { carWeight: -0.9, stats: { aero: 5, mfg: 4 }, stamina: -6 },
          failOutcome: '手滑多磨了兩下直接跌穿 50.0g 安全區，還露出底膠！',
          failDelta: { carWeight: -1.4, stats: { compliance: -6, aero: -2 }, stamina: -8 },
        },
      },
      {
        id: 'keep_safe_margin',
        label: '寧可留 0.5g 安全裕度，專注拋光打蠟就好',
        hint: '合規 +4 / 氣動 +2 / 穩健安全',
        outcome: '在電子秤誤差範圍內留足保護邊際，心態穩如泰山。',
        delta: { stats: { compliance: 4, aero: 2 } },
      },
    ],
  },
  {
    id: 'ev_sponsor_merch',
    code: '突發狀況・車隊周邊',
    title: '比賽紀念徽章與車隊貼紙還剩一天截單印刷',
    description:
      '其他強隊都有做精緻車隊徽章跟評審小禮物，你們要不要趕一版出來提升 Pit Display 印象分？',
    minWeek: 8,
    maxWeek: 22,
    choices: [
      {
        id: 'print_enamel_pins',
        label: '加急訂製莫比烏斯無限隊徽貼紙與 QR 碼展示卡',
        hint: '簡報 +7 / 經費 -HK$380',
        outcome: '現場每位來訪評審和別校隊員都貼上了你們的隊徽！',
        delta: { stats: { presentation: 7 }, budget: -380 },
      },
      {
        id: 'digital_qr_only',
        label: '改放立牌 QR Code 連結到車隊 3D 展示網頁省預算',
        hint: '簡報 +4 / 檔案 +3 / 免費',
        outcome: '零紙張浪費還能現場旋轉 3D 車模看爆炸圖，評審反而覺得很環保科技感！',
        delta: { stats: { presentation: 4, portfolio: 3 } },
      },
    ],
  },
  {
    id: 'ev_part_aero_synergy',
    code: '突發狀況・實裝校調',
    title: '升級版前翼與側箱裝車後出現微弱高頻共振',
    description:
      '既然裝上了 T2/T3 級進階氣動件，實車試跑時前翼與鼻錐結合面發出細微哨聲。',
    minWeek: 6,
    maxWeek: 23,
    choices: [
      {
        id: 'fillet_seal',
        label: '在根部補一圈超薄碳膠填縫並重跑邊界層驗證',
        hint: '氣動 +7 / 合規 +4 / 經費 -HK$150',
        outcome: '哨聲徹底消失，高階前翼總算發揮 100% 導流潛力！',
        delta: { stats: { aero: 7, compliance: 4 }, budget: -150 },
        requirement: {
          partTierMin: { slot: 'wing', tier: 2 },
          label: '需已裝配 T2 或以上前翼',
        },
      },
      {
        id: 'tighten_mounts',
        label: '重新上膠鎖緊接縫並檢查水平儀',
        hint: '製造 +3 / 合規 +3',
        outcome: '結構固定牢靠了，整體發揮穩定。',
        delta: { stats: { mfg: 3, compliance: 3 } },
      },
    ],
  },
  {
    id: 'ev_budget_audit',
    code: '突發狀況・帳目大查',
    title: '學校會計處要求補交所有發票與財務報告',
    description:
      'Enterprise 評審與校方同時要看 BOM 成本核算表和贊助開支明細，發現有幾筆便利商店收據不見了。',
    minWeek: 6,
    maxWeek: 22,
    choices: [
      {
        id: 'reconcile_bom',
        label: '連夜比對電子支付紀錄重編專業財務報表',
        hint: '檔案 +6 / 簡報 +4 / 體力 -8',
        outcome: '報表整潔到連商業評審都誇你們像微型新創公司！',
        delta: { stats: { portfolio: 6, presentation: 4 }, stamina: -8 },
      },
      {
        id: 'emergency_grant',
        label: '用透明帳目順便向校方申請一筆設備補助款',
        hint: '經費 +HK$750 / 簡報 +3',
        outcome: '會計老師批准了「STEM 創新耗材補助」！',
        delta: { budget: 750, stats: { presentation: 3 } },
        requirement: {
          stat: { key: 'portfolio', min: 45 },
          label: '需 工程檔案 >= 45',
        },
      },
    ],
  },
  {
    id: 'ev_laser_gate_borrow',
    code: '突發狀況・雷射測速',
    title: '物理老師借來一組雙點紅外線測速閘門',
    description:
      '只看終點總秒數看不出是起步加速慢還是尾速掉速，這組閘門能分段測出 5m 與 20m 區間速度。',
    minWeek: 5,
    maxWeek: 20,
    choices: [
      {
        id: 'split_gate_analysis',
        label: '進行 6 組對照試射，精算輪軸滾阻 vs 氣動尾速',
        hint: '氣動 +6 / 製造 +5 / 體力 -8 / 經費 -HK$180',
        outcome: '定位出後半程減速元兇並修正車尾角度，實戰數據寫進 Portfolio！',
        delta: {
          stats: { aero: 6, mfg: 5 },
          stamina: -8,
          budget: -180,
        },
      },
      {
        id: 'quick_two_runs',
        label: '隨便射兩槍拍個限時動態就算了',
        hint: '簡報 +3',
        outcome: '社群貼文讚數挺高，但沒挖出太多工程細節。',
        delta: { stats: { presentation: 3 } },
      },
    ],
  },
  {
    id: 'ev_3d_web_showcase',
    code: '突發狀況・互動展位',
    title: '隊員提議為 Pit Display 寫一個互動 3D 拆解網頁',
    description:
      '如果能讓評審在平板上拖曳旋轉車身、一鍵看 Step 0–5 爆炸圖，絕對超吸睛！',
    minWeek: 8,
    maxWeek: 23,
    choices: [
      {
        id: 'build_threejs_app',
        label: '熬夜趕出 Three.js 雙語 3D 車模展示站上線',
        hint: '簡報 +10 / 檔案 +5 / 體力 -14',
        outcome: '平板上的工程藍 3D 展台流暢度滿分，簡報環節全場評審圍觀試玩！',
        delta: { stats: { presentation: 10, portfolio: 5 }, stamina: -14 },
      },
      {
        id: 'static_renders',
        label: '改用 Blender 輸出四張高畫質靜態視角海報即可',
        hint: '簡報 +4 / 檔案 +3 / 體力 -4',
        outcome: '視覺依然乾淨專業，還保住了大家今晚的睡眠時間。',
        delta: { stats: { presentation: 4, portfolio: 3 }, stamina: -4 },
      },
    ],
  },
  {
    id: 'ev_paint_humidity',
    code: '突發狀況・回南天災難',
    title: '香港潮濕回南天噴漆，車身表面出現白霧橘皮！',
    description:
      '工坊濕度計飆到 92%，剛噴上的亮光透明漆乾燥後整片泛白起霧。',
    minWeek: 5,
    maxWeek: 21,
    choices: [
      {
        id: 'heatbox_wet_sand',
        label: '濕磨退層後搬進除濕烘箱重新薄噴三次',
        hint: '製造 +5 / 氣動 +4 / 體力 -10 / 經費 -HK$160',
        outcome: '搶救成功！車殼恢復玻璃般光澤，連空氣阻力都沒受損。',
        delta: {
          stats: { mfg: 5, aero: 4 },
          stamina: -10,
          budget: -160,
        },
      },
      {
        id: 'matte_excuse',
        label: '直接改稱這是「消光隱形戰機塗裝」',
        hint: '簡報 +2 / 氣動 -3',
        outcome: '概念挺酷的，但手指摸起來還是稍微有點磨砂顆粒感。',
        delta: { stats: { presentation: 2, aero: -3 } },
      },
    ],
  },
  {
    id: 'ev_team_burnout_pizza',
    code: '突發狀況・團建披薩',
    title: '連續兩週加班後，團隊群組開始互相傳迷因摸魚',
    description:
      '效率明顯下滑，隊長提議乾脆停工一晚訂披薩順便復盤整個賽季進度。',
    minWeek: 6,
    maxWeek: 22,
    choices: [
      {
        id: 'pizza_retro',
        label: '訂大份披薩吃飽喝足＋重新對齊剩餘週次排程',
        hint: '體力 +22 / 簡報 +3 / 經費 -HK$280',
        outcome: '笑鬧一晚後全隊滿血復活，分工配合反而更默契了！',
        delta: { stamina: 22, stats: { presentation: 3 }, budget: -280 },
      },
      {
        id: 'push_work_anyway',
        label: '吃什麼吃！給我把下頁工程圖畫完再走',
        hint: '檔案 +4 / 體力 -10 / 簡報 -2',
        outcome: '檔案多了一頁，但團隊氣氛降到了冰點。',
        delta: { stats: { portfolio: 4, presentation: -2 }, stamina: -10 },
      },
    ],
  },
  {
    id: 'ev_cartridge_batch_test',
    code: '突發狀況・氣瓶批號',
    title: '新買的一批 CO2 氣瓶空重誤差比平時大',
    description:
      '稱重測試發現不同批次氣瓶充氣量略微浮動，影響單場發揮穩定性。',
    minWeek: 7,
    maxWeek: 22,
    choices: [
      {
        id: 'weigh_sort_cartridges',
        label: '用電子秤逐顆篩選配對出最穩定的練習與賽車用氣瓶組',
        hint: '合規 +5 / 製造 +4 / 體力 -5',
        outcome: '實測標準差縮小一半！穩定性大幅提升。',
        delta: { stats: { compliance: 5, mfg: 4 }, stamina: -5 },
      },
      {
        id: 'random_grab',
        label: '官方比賽也是現場統一發氣瓶，不用太糾結',
        hint: '省時體力 +2',
        outcome: '把心力留給更重要的氣動與文件項目。',
        delta: { stamina: 2 },
      },
    ],
  },
  {
    id: 'ev_senior_advice',
    code: '突發狀況・學長回訪',
    title: '去年拿過世界賽門票的畢業學長回校探班',
    description:
      '學長一眼看出你們鼻錐前端與軸距配置的小瑕疵，願意免費指導一晚。',
    minWeek: 4,
    maxWeek: 15,
    choices: [
      {
        id: 'absorb_feedback',
        label: '虛心抄滿三頁筆記並當場修改 CAD 與簡報節奏',
        hint: '氣動 +5 / 檔案 +5 / 簡報 +4 / 體力 -7',
        outcome: '少走了一個月彎路，全隊豁然開朗！',
        delta: {
          stats: { aero: 5, portfolio: 5, presentation: 4 },
          stamina: -7,
        },
      },
      {
        id: 'ask_sponsor_contacts',
        label: '重點請教學長去年是怎麼談下高額贊助的',
        hint: '經費 +HK$850 / 簡報 +4',
        outcome: '拿到兩家本地科技企業的推薦引薦，順利補血經費！',
        delta: { budget: 850, stats: { presentation: 4 } },
      },
    ],
  },
  {
    id: 'ev_spare_car_decision',
    code: '突發狀況・備用車策略',
    title: '賽前必須決定要不要多切一台完整塗裝的備用車（Car B）',
    description:
      '規則允許帶備用車以防撞毀，但這意味著多一倍 CNC 加工與手磨工作量。',
    minWeek: 11,
    maxWeek: 22,
    choices: [
      {
        id: 'build_car_b',
        label: '咬牙再切一台同規格 Car B 上陣雙保險',
        hint: '合規 +8 / 製造 +5 / 經費 -HK$450 / 體力 -14',
        outcome: '就算主車減速區碰傷也能瞬間換車，檢錄台底氣十足！',
        delta: {
          stats: { compliance: 8, mfg: 5 },
          budget: -450,
          stamina: -14,
        },
      },
      {
        id: 'all_in_car_a',
        label: '把所有時間與最佳輪組全押在 Car A 一台神車上',
        hint: '氣動 +5 / 檔案 +4 / 省錢省力',
        outcome: '集中資源打磨到極致，但祈禱賽道減速海綿溫柔一點。',
        delta: { stats: { aero: 5, portfolio: 4 } },
      },
    ],
  },
  {
    id: 'ev_render_scene',
    code: '突發狀況・視覺大片',
    title: '在 Blender 搭出賽道日落與 11 號維修區渲染場景',
    description:
      '為了讓 Portfolio 封面與展板脫穎而出，工程組與設計組聯手調試 Cycles 光追渲染。',
    minWeek: 7,
    maxWeek: 23,
    choices: [
      {
        id: 'cycles_hero_render',
        label: '連夜算圖輸出 4K 車身三視與維修區情境封面',
        hint: '簡報 +8 / 檔案 +6 / 體力 -9',
        outcome: '成品宛如真實 F1 廠隊定裝照，攤位未開先轟動！',
        delta: { stats: { presentation: 8, portfolio: 6 }, stamina: -9 },
      },
      {
        id: 'simple_fusion_render',
        label: '用 Fusion 內建白底工程視圖快速出圖即可',
        hint: '檔案 +4 / 省時體力 -2',
        outcome: '乾淨俐落且符合工程風格，迅速完成排版。',
        delta: { stats: { portfolio: 4 }, stamina: -2 },
      },
    ],
  },
  {
    id: 'ev_rules_revision',
    code: '突發狀況・賽會勘誤',
    title: '賽會深夜發布官方規則補充勘誤（Clarification）',
    description:
      '對導線環最小離地高度與輪胎倒角做了細微補充定義，全港車隊社群都在討論。',
    minWeek: 6,
    maxWeek: 21,
    choices: [
      {
        id: 'audit_against_errata',
        label: '立即打開組裝體剖面圖逐條核對並更新檢核表',
        hint: '合規 +8 / 檔案 +3 / 體力 -6',
        outcome: '確認完全合規，順便趁別人還沒搞清楚時把邊際調到最優！',
        delta: { stats: { compliance: 8, portfolio: 3 }, stamina: -6 },
      },
      {
        id: 'wait_and_see',
        label: '等過兩天看老師或別校怎麼解讀再說',
        hint: '省力 / 合規 -4',
        outcome: '等發現自己擦邊時已經來不及改模了。',
        delta: { stats: { compliance: -4 } },
      },
    ],
  },
  // === World Finals Exclusive Events ===
  {
    id: 'ev_world_baggage',
    code: '突發狀況・跨國運輸 [WORLD]',
    title: '飛抵世界賽現場前，託運車箱在安檢口被開箱抽查',
    description:
      '海關對裡面的泡沫車體與鋁合金輪軸感到十分好奇，箱內泡棉被翻亂一角。',
    minWeek: 17,
    maxWeek: 23,
    worldOnly: true,
    choices: [
      {
        id: 'custom_foam_box',
        label: '出發前準備的防震定位海綿＋備用車救了全隊，現場快速複檢',
        hint: '合規 +7 / 製造 +4 / 經費 -HK$200',
        outcome: '主力賽車毫髮無損！備用車與定位治具發揮關鍵作用。',
        delta: { stats: { compliance: 7, mfg: 4 }, budget: -200 },
      },
      {
        id: 'hand_glue_hotel',
        label: '回到飯店才發現鼻錐微裂，趕緊買快乾膠搶救',
        hint: '氣動 -4 / 合規 -4 / 體力 -8',
        outcome: '勉強黏回原位，但表面多了一道細微接縫。',
        delta: { stats: { aero: -4, compliance: -4 }, stamina: -8 },
      },
    ],
  },
  {
    id: 'ev_world_english_qa',
    code: '突發狀況・國際對線 [WORLD]',
    title: '模擬世界賽英文答辯：被追問 CFD 湍流模型假設',
    description:
      '交流練習中，前世界冠軍隊導師一開口就問你們 k-omega SST 與真實跑道表面粗糙度的邊界條件。',
    minWeek: 17,
    maxWeek: 23,
    worldOnly: true,
    choices: [
      {
        id: 'rehearse_jargon',
        label: '把工程物理名詞與實測對比圖重練十遍，做到對答如流',
        hint: '簡報 +9 / 檔案 +5 / 體力 -10',
        outcome: '現在不管評審從熱力學、風洞還是製造公差切入，全隊都能穩穩接招！',
        delta: { stats: { presentation: 9, portfolio: 5 }, stamina: -10 },
      },
      {
        id: 'bilingual_counter',
        label: '用雙語術語對照表現場反問並展示實車壓差對比數據',
        hint: '簡報 +11 / 氣動 +4 / 必過',
        outcome: '對手導師直接鼓掌，這場國際對線漂亮反殺！',
        delta: { stats: { presentation: 11, aero: 4 } },
        requirement: {
          stat: { key: 'presentation', min: 65 },
          label: '需 簡報推廣 >= 65',
        },
      },
      {
        id: 'memorize_script',
        label: '背好標準罐頭簡報稿，遇到超綱問題就微笑帶過',
        hint: '簡報 +3 / 體力 -3',
        outcome: '基本流程順了，但深度 Q&A 時可能會被專業評審看出破綻。',
        delta: { stats: { presentation: 3 }, stamina: -3 },
      },
    ],
  },
  {
    id: 'ev_world_096_shock',
    code: '突發狀況・頂尖壓力 [WORLD]',
    title: '世界賽練習道旁看到德國與澳洲隊跑出 0.96s 級別神車',
    description:
      '現場電子計時板上的數字低得嚇人，連氣動聲聽起來都比別人安靜尖銳。',
    minWeek: 18,
    maxWeek: 23,
    worldOnly: true,
    choices: [
      {
        id: 'polish_ceramic',
        label: '連夜把輪軸換上備用陶瓷珠＋全車拋光蠟封',
        hint: '氣動 +7 / 製造 +6 / 經費 -HK$500 / 體力 -10',
        outcome: '把所有機械損耗榨乾到極限，我們也能跟世界列強同場比拼！',
        delta: { stats: { aero: 7, mfg: 6 }, budget: -500, stamina: -10 },
      },
      {
        id: 'double_down_pit',
        label: '保持穩定機械表現，將文化特色與企業展位做到極致',
        hint: '簡報 +8 / 檔案 +6 / 體力 -6',
        outcome: '把港澳代表隊的敘事與企業合作深度拉滿，在非賽道項目搶下高分！',
        delta: { stats: { presentation: 8, portfolio: 6 }, stamina: -6 },
      },
    ],
  },
  {
    id: 'ev_world_collab',
    code: '突發狀況・跨國聯名 [WORLD]',
    title: '新加坡與英國代表隊邀請聯合舉辦可持續工程聯展',
    description:
      '賽會非常看重跨國團隊協作（International Collaboration），這是刷高 Enterprise 與 Verbal 印象的大好機會。',
    minWeek: 18,
    maxWeek: 23,
    worldOnly: true,
    choices: [
      {
        id: 'host_joint_booth',
        label: '交換隊徽、共用 3D 展示數據並合寫聯合倡議卡',
        hint: '簡報 +10 / 檔案 +6 / 經費 -HK$300 / 體力 -8',
        outcome: '三國車隊在展館引發熱議，連大會官方攝影都來拍合照！',
        delta: {
          stats: { presentation: 10, portfolio: 6 },
          budget: -300,
          stamina: -8,
        },
      },
      {
        id: 'focus_final_tune',
        label: '禮貌交換徽章後回頭專注微調自己的車輪軸承',
        hint: '製造 +5 / 氣動 +3',
        outcome: '穩穩守護自家賽車機械狀態。',
        delta: { stats: { mfg: 5, aero: 3 } },
      },
    ],
  },
];
