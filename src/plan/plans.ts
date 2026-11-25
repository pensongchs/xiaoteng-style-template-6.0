/** 分镜数据：摄像机、透明度、焦点框、字幕。组件与 plan:check 共用同一份。 */
import type {Key, Plan} from '../lib/motion.ts';
const inn = (f: number, d = 14, to = 1): Key[] => [{f, v: 0}, {f: f + d, v: to, e: 'soft'}];
const out = (f: number, d = 10, from = 1): Key[] => [{f, v: from}, {f: f + d, v: 0, e: 'soft'}];

/* ---------- 1 三因素竖卡阵 ---------- */
export const CARD_V = {w: 400, h: 540};
export const S1_CARDS = [500, 960, 1420].map((cx) => ({cx, cy: 610}));
const cardRect = (i: number) => ({x: S1_CARDS[i].cx - CARD_V.w / 2, y: S1_CARDS[i].cy - CARD_V.h / 2, w: CARD_V.w, h: CARD_V.h});
export const S1_FLIP = {from: 172, dur: 24};
/** lit: 0=压暗后退 .5=中性 1=当前高亮 */
export const S1_LIT: Key[][] = [
  [{f: 0, v: .5}, {f: 36, v: .5}, {f: 54, v: 1, e: 'push'}, {f: 96, v: 1}, {f: 114, v: 0, e: 'push'}, {f: 208, v: 0}, {f: 228, v: .5, e: 'soft'}],
  [{f: 0, v: .5}, {f: 36, v: .5}, {f: 54, v: 0, e: 'push'}, {f: 96, v: 0}, {f: 114, v: 1, e: 'push'}, {f: 150, v: 1}, {f: 168, v: 0, e: 'push'}, {f: 208, v: 0}, {f: 228, v: .5, e: 'soft'}],
  [{f: 0, v: .5}, {f: 36, v: .5}, {f: 54, v: 0, e: 'push'}, {f: 150, v: 0}, {f: 168, v: 1, e: 'push'}, {f: 208, v: 1}, {f: 228, v: .62, e: 'soft'}],
];
export const S1: Plan = {
  id: 'S1-ThreeFactors', duration: 240,
  cam: [
    {f: 0, x: 960, y: 560, s: .9},
    {f: 24, s: 1, e: 'push', why: 'emph'},
    {f: 36}, {f: 56, x: S1_CARDS[0].cx, y: 600, s: 1.2, e: 'push', why: 'emph'},
    {f: 96}, {f: 116, x: S1_CARDS[1].cx, e: 'push', why: 'par'},
    {f: 150}, {f: 170, x: S1_CARDS[2].cx, e: 'push', why: 'par'},
    {f: 208}, {f: 230, x: 960, y: 560, s: 1, e: 'push', why: 'sum'},
  ],
  opacity: {
    title: [...inn(2, 14), {f: 36, v: 1}, {f: 50, v: 0, e: 'soft'}, {f: 210, v: 0}, {f: 228, v: 1, e: 'soft'}],
    card1: inn(4), card2: inn(10), card3: inn(16),
  },
  focus: [
    {from: 24, to: 36, rect: {x: 300, y: 340, w: 1320, h: 540}, name: '全景'},
    {from: 56, to: 96, rect: cardRect(0), name: '卡1'},
    {from: 116, to: 150, rect: cardRect(1), name: '卡2'},
    {from: 170, to: 208, rect: cardRect(2), name: '卡3'},
    {from: 230, to: 240, rect: {x: 300, y: 340, w: 1320, h: 540}, name: '全景收'},
  ],
  subs: [
    {from: 0, to: 54, text: '买房选楼层，先看三个因素'},
    {from: 54, to: 114, text: '第一，采光：低楼层容易被前排挡住'},
    {from: 114, to: 168, text: '第二，噪音：临街的低层最吵'},
    {from: 168, to: 240, text: '第三个最容易被忽略：视野'},
  ],
};

/* ---------- 2 字变图 ---------- */
export const S2_GAP = {x: 960, y: 520};
export const S2_MAP = {in: 53, settle: 116, lines: [66, 112] as const};
export const S2: Plan = {
  id: 'S2-WordToMap', duration: 165,
  cam: [
    {f: 0, x: S2_GAP.x, y: S2_GAP.y, s: 1},
    {f: 42, s: 1.03, e: 'drift'},
    {f: 62, s: 16, e: 'dive', why: 'cross'},
  ],
  opacity: {
    word: [...inn(0, 12), {f: 51, v: 1}, {f: 60, v: 0, e: 'soft'}],
    en: [...inn(0, 12), {f: 44, v: 1}, {f: 52, v: 0, e: 'soft'}],
    grid: [...inn(0, 12, .6), {f: 54, v: .6}, {f: 62, v: 0, e: 'soft'}],
    map: inn(S2_MAP.in, 10),
    pin: inn(100, 10),
    label1: inn(114, 12), label2: inn(122, 12),
  },
  focus: [
    {from: 12, to: 42, rect: {x: 610, y: 380, w: 700, h: 300}, name: '交通两字'},
    {from: 134, to: 165, rect: {x: 560, y: 300, w: 820, h: 480}, name: '路网+标签', space: 'screen'},
  ],
  subs: [
    {from: 0, to: 60, text: '先说交通'},
    {from: 60, to: 165, text: '通勤半径，决定你每天的生活质量'},
  ],
};

/* ---------- 3 重点拉近 ---------- */
export const S3_LINE = '选房先看的不是装修，是通勤';
export const S3_CH = 78; // 每字固定格宽（76px 字 + 2px 字距）
export const S3_Y = 548;
export const S3_KEY = {start: 11, len: 2};
export const s3CharX = (i: number) => 960 - (S3_LINE.length * S3_CH) / 2 + i * S3_CH;
export const S3_KEY_CX = s3CharX(S3_KEY.start) + S3_CH * S3_KEY.len / 2;
export const S3: Plan = {
  id: 'S3-FocusZoom', duration: 180,
  cam: [
    {f: 0, x: 960, y: 530, s: .94},
    {f: 22, s: 1, e: 'push', why: 'emph'},
    {f: 66}, {f: 88, x: S3_KEY_CX, y: S3_Y, s: 2.5, e: 'push', why: 'emph'},
  ],
  opacity: {
    card: inn(0, 14),
    rest: [{f: 0, v: 1}, {f: 66, v: 1}, {f: 84, v: .16, e: 'soft'}],
    vignette: [{f: 0, v: 0}, {f: 66, v: 0}, {f: 88, v: 1, e: 'soft'}],
    tag: inn(90, 12),
  },
  focus: [
    {from: 22, to: 66, rect: {x: 300, y: 400, w: 1320, h: 300}, name: '句卡'},
    {from: 88, to: 180, rect: {x: S3_KEY_CX - S3_CH, y: S3_Y - 48, w: S3_CH * 2, h: 130}, name: '通勤'},
  ],
  subs: [
    {from: 0, to: 66, text: '很多人选房，先看装修'},
    {from: 66, to: 180, text: '其实更该先看的，是通勤'},
  ],
};

/* ---------- 4 透视数据卡 ---------- */
export const S4_CARD = {w: 780, h: 440, cx: 960, cy: 520};
export const S4_FLY = {from: 4, dur: 32};
export const S4_COUNT = {from: 26, dur: 44, to: 35};
export const S4: Plan = {
  id: 'S4-DataCard', duration: 180,
  cam: [
    {f: 0, x: 960, y: 530, s: .94, ry: 0},
    {f: 8}, {f: 32, s: 1, e: 'push', why: 'emph'},
    {f: 180, s: 1.025, ry: -2.5, e: 'drift'},
  ],
  opacity: {card: inn(S4_FLY.from, 12), sub: inn(72, 12), tick: inn(78, 10)},
  focus: [{from: 32, to: 180, rect: {x: S4_CARD.cx - S4_CARD.w / 2, y: S4_CARD.cy - S4_CARD.h / 2, w: S4_CARD.w, h: S4_CARD.h}, name: '数据卡'}],
  subs: [
    {from: 0, to: 90, text: '月供占收入多少才算安全？'},
    {from: 90, to: 180, text: '经验线是 35%，再高生活就会很吃力'},
  ],
};

/* ---------- 5 翻转对比 ---------- */
export const S5_CARD = {w: 860, h: 460, cx: 960, cy: 520};
export const S5_FLIP = {from: 72, dur: 26};
export const S5: Plan = {
  id: 'S5-FlipCompare', duration: 180,
  cam: [
    {f: 0, x: 960, y: 530, s: .95},
    {f: 20, s: 1, e: 'push', why: 'emph'},
    {f: 72}, {f: 98, s: 1.08, e: 'push', why: 'emph'},
  ],
  opacity: {card: inn(0, 14), backSub: inn(102, 12)},
  focus: [{from: 20, to: 180, rect: {x: S5_CARD.cx - S5_CARD.w / 2, y: S5_CARD.cy - S5_CARD.h / 2, w: S5_CARD.w, h: S5_CARD.h}, name: '对比卡'}],
  subs: [
    {from: 0, to: 72, text: '销售说：这套 100 平'},
    {from: 72, to: 180, text: '实际上套内只有 78 平，得房率 78%'},
  ],
};

/* ---------- 6a 穿卡转场 ---------- */
export const S6A_CARD = {w: 440, h: 460, cx: 960, cy: 560};
export const S6A_IMG = {w: 384, h: 216, cx: 960, cy: 654};
/** 落位缩放略大于铺满（1920/384=5），留 1% 溢出，避免边缘露缝 */
export const S6A_FILL = 1920 / 380;
export const S6A: Plan = {
  id: 'S6a-ThroughCard', duration: 150,
  cam: [
    {f: 0, x: 960, y: 560, s: 1},
    {f: 36}, {f: 62, x: S6A_IMG.cx, y: S6A_IMG.cy, s: S6A_FILL, e: 'push', why: 'cross'},
  ],
  opacity: {card: inn(0, 12), shade: [{f: 0, v: 0}, {f: 66, v: 0}, {f: 86, v: 1, e: 'soft'}], title: inn(74, 14), sub: inn(86, 12)},
  focus: [
    {from: 12, to: 36, rect: {x: S6A_CARD.cx - S6A_CARD.w / 2, y: S6A_CARD.cy - S6A_CARD.h / 2, w: S6A_CARD.w, h: S6A_CARD.h}, name: '卡'},
    {from: 88, to: 150, rect: {x: 560, y: 380, w: 800, h: 320}, name: '新标题', space: 'screen'},
  ],
  subs: [
    {from: 0, to: 40, text: '再看第四个：楼龄'},
    {from: 40, to: 150, text: '房龄超过 20 年，重点看维护和电梯'},
  ],
};

/* ---------- 6b 卡阵回拉 ---------- */
export const S6B_CARD = {w: 440, h: 250, gap: 40, top: 330};
export const s6bCard = (i: number) => {
  const col = i % 3, row = Math.floor(i / 3);
  const x = 960 - (3 * S6B_CARD.w + 2 * S6B_CARD.gap) / 2 + col * (S6B_CARD.w + S6B_CARD.gap);
  const y = S6B_CARD.top + row * (S6B_CARD.h + S6B_CARD.gap);
  return {x, y, w: S6B_CARD.w, h: S6B_CARD.h, cx: x + S6B_CARD.w / 2, cy: y + S6B_CARD.h / 2};
};
export const S6B: Plan = {
  id: 'S6b-CardToGrid', duration: 150,
  cam: [
    {f: 0, x: s6bCard(1).cx, y: s6bCard(1).cy, s: 2},
    {f: 30}, {f: 56, x: 960, y: 560, s: 1, e: 'push', why: 'sum'},
  ],
  opacity: {title: inn(54, 16), others: inn(0, 1)},
  focus: [
    {from: 0, to: 30, rect: s6bCard(1), name: '大卡'},
    {from: 70, to: 150, rect: {x: s6bCard(0).x, y: 140, w: 3 * S6B_CARD.w + 2 * S6B_CARD.gap, h: 730}, name: '标题+卡阵'},
  ],
  subs: [
    {from: 0, to: 40, text: '楼层只是其中一项'},
    {from: 40, to: 150, text: '看房一共要过这六关'},
  ],
};

export const PLANS_BASE = [S1, S2, S3, S4, S5, S6A, S6B];
export const REEL = [S1, S2, S3, S4, S5, S6A];

/* ================= 参考录屏萃取组（只复刻形式） ================= */

/* ---------- 7 三卡轮播翻转 ---------- */
export const S7_CARD = {w: 460, h: 600, cx: 960, cy: 510, step: 540, side: .72};
/** 轮播指针 k：交接段 ease-in-out（pan），整数=停稳 */
export const S7_K: Key[] = [{f: 0, v: 0}, {f: 52, v: 0}, {f: 78, v: 1, e: 'pan'}, {f: 124, v: 1}, {f: 150, v: 2, e: 'pan'}, {f: 196, v: 2}, {f: 222, v: 3, e: 'pan'}];
const s7c = {x: S7_CARD.cx - S7_CARD.w / 2, y: S7_CARD.cy - S7_CARD.h / 2, w: S7_CARD.w, h: S7_CARD.h};
export const S7: Plan = {
  id: 'S7-Carousel', duration: 240,
  cam: [{f: 0, x: 960, y: 530, s: 1.03, z: 0}, {f: 240, s: 1, e: 'drift'}],
  opacity: {enter: inn(0, 14)},
  focus: [{from: 14, to: 52, rect: s7c, name: '中卡1'}, {from: 78, to: 124, rect: s7c, name: '中卡2'}, {from: 150, to: 196, rect: s7c, name: '中卡3'}, {from: 222, to: 240, rect: s7c, name: '中卡4'}],
  subs: [
    {from: 0, to: 64, text: '先看采光，决定住得舒不舒服'},
    {from: 64, to: 136, text: '再看噪音，临街和高架要避开'},
    {from: 136, to: 208, text: '然后是视野，前面有没有遮挡'},
    {from: 208, to: 240, text: '最后看楼龄'},
  ],
};

/* ---------- 8 3D 空间时间轴穿梭 ---------- */
export const S8_FLOOR = 780;          // 色带所在地面高度（世界 y）
export const S8_GAP = 900;            // 节点间距（z）
export const S8_NODES = [0, 1, 2, 3].map((i) => ({z: -S8_GAP * i, side: i % 2 ? 1 : -1}));
export const S8_LIT = [8, 84, 148, 210]; // 摄像机到站即点亮
export const S8: Plan = {
  id: 'S8-Timeline3D', duration: 240,
  cam: [
    {f: 0, x: 960, y: 560, s: 1, rx: -13, z: -300},
    {f: 60, z: -240, e: 'drift'}, {f: 86, z: S8_GAP - 260, e: 'push', why: 'cross'},
    {f: 124, z: S8_GAP - 200, e: 'drift'}, {f: 150, z: 2 * S8_GAP - 260, e: 'push', why: 'cross'},
    {f: 186, z: 2 * S8_GAP - 200, e: 'drift'}, {f: 212, z: 3 * S8_GAP - 260, e: 'push', why: 'cross'},
    {f: 240, z: 3 * S8_GAP - 210, e: 'drift'},
  ],
  opacity: {
    ribbon: inn(0, 16),
    ...Object.fromEntries(S8_LIT.map((f, i) => [`card${i}`, i === 0 ? inn(4, 16) : [{f: 0, v: 0}, {f: 18, v: .42, e: 'soft'}, {f: f + 2, v: .42}, {f: f + 16, v: 1, e: 'soft'}]])),
  },
  focus: [],
  subs: [
    {from: 0, to: 84, text: '买房第一步：先定预算'},
    {from: 84, to: 148, text: '第二步，选板块'},
    {from: 148, to: 210, text: '第三步，挑楼盘、比户型'},
    {from: 210, to: 240, text: '最后一步，签约'},
  ],
};

/* ---------- 9 宏观→微观数据面板下钻 ---------- */
export const S9_PANEL = {w: 1400, h: 720, cx: 960, cy: 520};
export const S9_BARS = [0.42, 0.58, 0.36, 0.7, 0.5, 0.92, 0.62, 0.46];
export const S9_ACC = 5;
export const S9_BASE = 800;           // 柱底世界 y
export const S9_BARH = 400;
export const s9BarX = (i: number) => 960 - (8 * 90 + 7 * 50) / 2 + i * 140;
export const S9_ACC_CX = s9BarX(S9_ACC) + 45;
export const S9_COL = {w: 250, h: 112, gap: 14, n: 3};
export const S9_UNFOLD = 84;
export const S9: Plan = {
  id: 'S9-DrillDown', duration: 240,
  cam: [
    {f: 0, x: 960, y: 540, s: .9, rx: 6, ry: 16},
    {f: 50, s: .92, ry: 13, e: 'drift'},
    {f: 76, x: S9_ACC_CX, y: 575, s: 1.38, rx: 0, ry: 0, e: 'push', why: 'emph'},
    {f: 240, s: 1.41, e: 'drift'},
  ],
  opacity: {
    panel: inn(0, 14),
    others: [{f: 0, v: 1}, {f: 56, v: 1}, {f: 80, v: .22, e: 'soft'}],
    accBar: [{f: 0, v: 1}, {f: 84, v: 1}, {f: 100, v: .25, e: 'soft'}],
    num: inn(112, 12),
    title: [{f: 0, v: 1}, {f: 56, v: 1}, {f: 72, v: 0, e: 'soft'}],
    hud: inn(78, 14),
  },
  focus: [{from: 120, to: 240, rect: {x: S9_ACC_CX - 140, y: 330, w: 280, h: 480}, name: '立体柱+数字'}],
  subs: [
    {from: 0, to: 60, text: '把全市成交按板块拆开看'},
    {from: 60, to: 240, text: '真正撑起成交的，是这一个板块'},
  ],
};

/* ---------- 10 焦点汇聚 ---------- */
export const S10_CENTER = {x: 960, y: 450, d: 440};
export const S10_N = 120;
export const S10_SUCK = {from: 30, spread: 60, dur: 34};
export const S10: Plan = {
  id: 'S10-Converge', duration: 210,
  cam: [{f: 0, x: 960, y: 520, s: .97, ry: -3}, {f: 210, s: 1, ry: 0, e: 'drift'}],
  opacity: {
    center: inn(0, 16), icons: [{f: 0, v: 0}, {f: 14, v: .55, e: 'soft'}],
    num: inn(44, 12),
  },
  focus: [{from: 60, to: 210, rect: {x: 660, y: 200, w: 600, h: 720}, name: '圆图+数字'}],
  subs: [
    {from: 0, to: 80, text: '人口在往哪里走？'},
    {from: 80, to: 210, text: '五年里，核心区净流入一百多万人'},
  ],
};

export const PLANS_X = [S7, S8, S9, S10];
export const PLANS = [...PLANS_BASE, ...PLANS_X];
export const REEL2 = PLANS_X;
