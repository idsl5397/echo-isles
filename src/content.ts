/**
 * 要改文字、連結、場景長度，改這個檔案就好。
 * 【佔位】開頭的內容請換成你的真實資料。
 */

/** 捲動時間軸：length 以「一個螢幕高」為單位，起點由順序自動累加 */
export const scenes = [
  { id: 'intro', label: '錄音機', length: 1 },
  { id: 'flight', label: '飛越雲海', length: 1.5 },
  { id: 'cottage', label: '迴音小屋門外', length: 2 },
  { id: 'door', label: '走進屋內', length: 1, hidden: true },
  { id: 'room', label: '小屋裡面', length: 3 },
  { id: 'map', label: '攤開地圖', length: 1.5 },
  { id: 'isles', label: '迴音群島地圖', length: 1.5 },
] as const;

export type SceneId = (typeof scenes)[number]['id'];

/** 屋裡多久沒動作，Ella 就睡著（秒） */
export const idleSeconds = 30;

export const sounds = [
  { id: 'wind', no: '001', name: '風吹過雲海', rarity: 1, hint: '雲海上空那一陣風' },
  { id: 'birds', no: '002', name: '清晨的第一聲鳥鳴', rarity: 1, hint: '雲海上空飛過的小鳥' },
  { id: 'steps', no: '003', name: 'Ella 的腳步聲', rarity: 1, hint: '屋外的石板路' },
  { id: 'coffee', no: '004', name: '咖啡機運作的聲音', rarity: 2, hint: '屋裡的書桌上' },
  { id: 'popcorn', no: '006', name: '爆米花誕生的瞬間', rarity: 3, hint: '屋外的紅色小鍋' },
  { id: 'snore', no: '007', name: 'Ella 偷偷打呼', rarity: 4, hint: '在屋裡安靜待一會兒' },
] as const;

export type SoundId = (typeof sounds)[number]['id'];

/** 第 1 幕：按下錄音機後依序出現的台詞 */
export const opening = ['喀噠。', '喂？喂喂？', '聽得見嗎？', '啊……原來已經開始錄了。'];

/** 第 5 幕的 8 座島。x、y 是在地圖上的位置（百分比）；改位置、名字、介紹都在這裡 */
export const isles = [
  { id: 'cottage', name: '迴音小屋', role: '個人介紹', img: 'island', x: 50, y: 49, teaser: '' },
  { id: 'gear', name: '齒輪工坊', role: '軟體開發與作品集', img: 'isle-gear', x: 21, y: 30, teaser: '齒輪還在裝配中。地板上好像有一隻 Bug。' },
  { id: 'forest', name: '低語森林', role: '生活、想法與創作', img: 'isle-forest', x: 79, y: 28, teaser: '樹上的葉子還沒長出文章。' },
  { id: 'star', name: '星塵研究所', role: 'AI 與研究', img: 'isle-star', x: 50, y: 14, teaser: '理論上應該是這樣。但模型好像有自己的想法。' },
  { id: 'library', name: '記憶圖書館', role: '經歷與學習歷程', img: 'isle-library', x: 17, y: 62, teaser: '書還在上架。' },
  { id: 'lab', name: '不可思議實驗場', role: '奇怪的實驗與小遊戲', img: 'isle-lab', x: 82, y: 60, teaser: '研究編號 0007：蹲得越低，腳就越痠。其他研究進行中。' },
  { id: 'post', name: '雲端郵局', role: '聯絡方式', img: 'isle-post', x: 34, y: 83, teaser: '' },
  { id: 'silent', name: '無聲之島', role: '？？？', img: 'isle-silent', x: 70, y: 85, teaser: '這裡什麼聲音都沒有。也許收集更多聲音之後……' },
] as const;

export const lines = {
  wind: ['呼——這陣風是從很遠的島吹來的。'],
  birds: ['啾啾。清晨的第一聲，搶到了。'],
  hello: [
    '嗨！我是 Ella，一名聲音地圖師。',
    '我正在收集這個世界上，所有值得被記住的聲音。',
    '噓——這顆玉米快要出生了。',
  ],
  popcorn: ['啵！……錄到了。耳朵裡好像也收到一顆。'],
  steps: ['喀、喀、喀。原來我走路是這個聲音。'],
  ears: ['耳朵是工作用的，不可以一直戳。'],
  stare: ['……你剛剛是不是碰了我的尾巴？'],
  roomHello: ['歡迎進來。書桌、相框都可以看。', '冰箱不行。'],
  block: ['等一下！裡面有一些還在實驗階段的東西。'],
  coffee: ['咕嚕咕嚕……這個聲音值得兩顆星。'],
  sleeping: ['呼……嚕……再錄一下下……'],
  map: ['這是迴音群島。每個聲音，都有自己的地址。'],
};

export const panels = {
  about: {
    title: '書桌上的筆記',
    body: [
      '【佔位】你想讓大家怎麼稱呼你',
      '【佔位】兩三句自我介紹：在做什麼、喜歡什麼',
      '【佔位】想讓朋友記得你的一件事',
    ],
    links: [
      // 把 url 換成真的網址；留空字串時只顯示文字、不能點
      { label: '【佔位】作品或社群連結', url: '' },
      { label: '【佔位】聯絡方式', url: '' },
    ],
  },
  photo: {
    title: '牆上的相框',
    body: ['【佔位】放一張生活照片（檔案放進 public/img，再把檔名填到下面的 image）', '【佔位】這張照片的故事'],
    image: '',
  },
  research: {
    title: '研究紀錄 No.0001',
    body: [
      '研究主題：冰箱關門後，燈到底有沒有熄滅？',
      '研究方法：開門、關門、盯著看。',
      '研究結果：門關上以後就看不到了。',
      '研究狀態：仍無法確認。',
    ],
  },
};

export const ui = {
  title: 'Echo Isles｜迴音群島',
  tagline: '每個聲音，都有自己的地址。',
  scrollHint: '往下捲動，走進小屋',
  headphones: '請戴上耳機，這個世界有些事情需要用聽的。',
  withSound: '開啟聲音',
  quiet: '安靜探索',
  explore: '開始探索',
  leave: '返回故事',
  zoomIn: '放大',
  zoomOut: '縮小',
  mapHint: '拖曳移動，雙指或滾輪縮放',
  unexplored: '尚未探索',
  next: '下一幕',
  restart: '回到開頭',
  soundOn: '聲音：開',
  soundOff: '聲音：關',
  atlas: '聲音圖鑑',
  close: '關閉',
  collected: '收進圖鑑：',
  rotate: '請把手機轉直，故事會停在原本的地方等你。',
};
