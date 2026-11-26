/** 新增 32 个 MG 组件的分镜数据（与 plans.ts 同规则：摄像机目的、透明度、焦点安全区、字幕单行）。 */
import type {CamKey, Key, Plan, Rect} from '../lib/motion.ts';
const inn = (f: number, d = 14, to = 1): Key[] => [{f, v: 0}, {f: f + d, v: to, e: 'soft'}];
/** 入场轻推 + 全程单向呼吸（画面永不完全静止） */
const settle = (dur: number, extra: Partial<CamKey> = {}): CamKey[] => [{f: 0, x: 960, y: 540, s: .96, ...extra}, {f: 22, s: 1, e: 'push', why: 'emph'}, {f: dur, s: 1.025, e: 'drift'}];
const R = (x: number, y: number, w: number, h: number): Rect => ({x, y, w, h});
const mk = (id: string, duration: number, cam: CamKey[], focus: Plan['focus'], subs: Plan['subs'], opacity: Plan['opacity'] = {}): Plan => ({id, duration, cam, focus, subs, opacity});

export type Cat = '卡片' | '数据' | '地图' | '文字' | '转场' | '结构' | '房产元素';
export type Meta = {id: string; no: number; name: string; cn: string; cat: Cat; use: string};

/* ======== 卡片类 ======== */
export const FS = {w: 300, h: 400, cy: 520, xs: [450, 790, 1130, 1470]};
/** 翻牌顺序：按「地段 → 户型 → 总价 → 月供」的因果顺序，沿 Y 轴同向翻（右边缘向后），间隔一致 */
export const FLIP_SEQ = {axis: 'Y' as const, dir: 1, cards: ['地段', '户型', '总价', '月供'], steps: [0, 1, 2, 3].map((card) => ({card, at: 40 + card * 30, dur: 22}))};
export const MG12 = mk('MG12-FlipSequence', 180,
  [{f: 0, x: 960, y: 520, s: .96}, {f: 20, s: 1, e: 'push', why: 'emph'}, {f: 180, x: 990, s: 1.02, e: 'drift'}],
  [{from: 20, to: 180, rect: R(300, 320, 1320, 400), name: '四张卡'}],
  [{from: 0, to: 40, text: '值不值得买，按这个顺序翻'}, {from: 40, to: 100, text: '先看地段，再看户型'}, {from: 100, to: 180, text: '最后算总价和月供'}],
  {cards: inn(0, 16)});

export const STACK = {w: 360, h: 250, cy: 540, slots: [360, 760, 1160, 1560], deal: [30, 42, 54, 66], dur: 22};
export const MG13 = mk('MG13-CardStack', 150,
  [{f: 0, x: 960, y: 540, s: 1.22}, {f: 36}, {f: 62, s: 1, e: 'push', why: 'sum'}, {f: 150, s: 1.02, e: 'drift'}],
  [{from: 0, to: 30, rect: R(780, 415, 360, 250), name: '牌堆'}, {from: 62, to: 150, rect: R(180, 415, 1560, 250), name: '摊开四张'}],
  [{from: 0, to: 40, text: '同价位挑了四套'}, {from: 40, to: 150, text: '摊开放在一起，差别一目了然'}],
  {stack: inn(0, 12)});

export const DRAWER = {x: 580, y: 270, w: 760, h: 300, dh: 230, at: 30, dur: 24};
export const MG14 = mk('MG14-Drawer', 120,
  [{f: 0, x: 960, y: 440, s: 1}, {f: 30}, {f: 54, y: 510, s: 1.06, e: 'push', why: 'emph'}, {f: 120, s: 1.08, e: 'drift'}],
  [{from: 54, to: 120, rect: R(580, 270, 760, 520), name: '主卡+抽屉'}],
  [{from: 0, to: 40, text: '这套房的基本信息'}, {from: 40, to: 120, text: '往下拉，看三个关键细节'}],
  {card: inn(0, 14)});

export const FOLD = {x: 960, y: 260, w: 520, h: 560, at: 30, dur: 26};
export const MG15 = mk('MG15-FoldOpen', 120,
  [{f: 0, x: 1220, y: 540, s: 1.05}, {f: 30}, {f: 56, x: 960, s: 1, e: 'push', why: 'sum'}, {f: 120, s: 1.02, e: 'drift'}],
  [{from: 56, to: 120, rect: R(440, 260, 1040, 560), name: '展开两页'}],
  [{from: 0, to: 40, text: '新房还是二手？'}, {from: 40, to: 120, text: '翻开看，各有各的账'}],
  {card: inn(0, 14)});

export const SPLIT = {at: 38, dur: 24, xs: [520, 960, 1400], w: 380, h: 260, cy: 540};
export const MG16 = mk('MG16-CardSplit', 120,
  [{f: 0, x: 960, y: 540, s: 1.12}, {f: 38}, {f: 62, s: 1, e: 'push', why: 'sum'}, {f: 120, s: 1.02, e: 'drift'}],
  [{from: 0, to: 38, rect: R(700, 370, 520, 340), name: '总价卡'}, {from: 62, to: 120, rect: R(330, 410, 1260, 260), name: '三张拆分卡'}],
  [{from: 0, to: 38, text: '总价 320 万'}, {from: 38, to: 120, text: '拆开是首付、贷款和税费'}],
  {card: inn(0, 12)});

/* ======== 数据类 ======== */
export const MG17 = mk('MG17-ImageNumber', 105, settle(105), [{from: 22, to: 105, rect: R(510, 330, 900, 420), name: '图数卡'}],
  [{from: 0, to: 105, text: '楼龄 8 年，维护得不错'}], {card: inn(0, 12)});
export const MG18 = mk('MG18-BarCompare', 120, settle(120), [{from: 22, to: 120, rect: R(410, 300, 1100, 480), name: '对比卡'}],
  [{from: 0, to: 120, text: '两套放一起比：单价、通勤、得房率'}], {card: inn(0, 12)});
export const MG19 = mk('MG19-RingGauge', 105, settle(105), [{from: 22, to: 105, rect: R(560, 320, 800, 440), name: '仪表卡'}],
  [{from: 0, to: 105, text: '月供占收入 38%，超了安全线'}], {card: inn(0, 12)});
export const CALC = {xs: [405, 775, 1145], rx: 1515, w: 280, rw: 320, h: 220, cy: 540, flip: 58};
export const MG20 = mk('MG20-MortgageCalc', 135,
  [{f: 0, x: 960, y: 540, s: 1}, {f: 56}, {f: 80, x: 1250, s: 1.12, e: 'push', why: 'emph'}, {f: 135, s: 1.14, e: 'drift'}],
  [{from: 10, to: 56, rect: R(265, 430, 1410, 220), name: '算式'}, {from: 80, to: 135, rect: R(1355, 430, 320, 220), name: '月供结果'}],
  [{from: 0, to: 58, text: '贷 224 万、30 年、利率 3.1%'}, {from: 58, to: 135, text: '每月要还 9566 元'}]);
export const TREND = {x: 310, y: 250, w: 1300, h: 560, vals: [3.1, 3.6, 4.2, 4.4, 4.0, 3.7, 3.5, 3.4], draw: [10, 80] as const};
export const MG21 = mk('MG21-PriceTrend', 135,
  [{f: 0, x: 620, y: 540, s: 1.25}, {f: 10}, {f: 80, x: 1300, e: 'pan', why: 'par'}, {f: 86}, {f: 110, x: 960, y: 540, s: 1, e: 'push', why: 'sum'}, {f: 135, s: 1.02, e: 'drift'}],
  [{from: 110, to: 135, rect: R(310, 250, 1300, 560), name: '走势卡'}],
  [{from: 0, to: 86, text: '这个板块房价走过一轮高点'}, {from: 86, to: 135, text: '现在比峰值低了 23%'}]);
export const MG22 = mk('MG22-TaxBreakdown', 120, settle(120), [{from: 22, to: 120, rect: R(360, 310, 1200, 460), name: '税费卡'}],
  [{from: 0, to: 120, text: '二手房税费，320 万大约要 10 万'}], {card: inn(0, 12)});
export const MG23 = mk('MG23-DonutSplit', 105, settle(105), [{from: 22, to: 105, rect: R(440, 290, 1040, 500), name: '构成环'}],
  [{from: 0, to: 105, text: '320 万怎么凑：首付、商贷、公积金'}], {card: inn(0, 12)});
export const RANK = {x: 510, y: 240, w: 900, h: 580, row0: 380, rowH: 84, hi: 2};
export const MG24 = mk('MG24-RankList', 120,
  [{f: 0, x: 960, y: 530, s: .96}, {f: 20, s: 1, e: 'push', why: 'emph'}, {f: 70}, {f: 92, y: RANK.row0 + RANK.hi * RANK.rowH, s: 1.12, e: 'push', why: 'emph'}, {f: 120, s: 1.13, e: 'drift'}],
  [{from: 92, to: 120, rect: R(540, RANK.row0 + RANK.hi * RANK.rowH - 40, 840, 80), name: '第三行'}],
  [{from: 0, to: 70, text: '全市板块均价排行'}, {from: 70, to: 120, text: '滨江排第三，单价 3.6 万'}], {card: inn(0, 12)});

/* ======== 地图类（实景卫星底） ======== */
export const HOME = {x: 1160, y: 600};
export const MG25 = mk('MG25-MetroFlow', 165,
  [{f: 0, x: 960, y: 540, s: 1}, {f: 70}, {f: 96, x: HOME.x + 80, y: HOME.y, s: 1.5, e: 'push', why: 'emph'}, {f: 165, s: 1.53, e: 'drift'}],
  [{from: 96, to: 165, rect: R(HOME.x - 40, HOME.y - 90, 380, 150), name: '家+标签'}],
  [{from: 0, to: 70, text: '三条地铁线在这里交汇'}, {from: 70, to: 165, text: '小区步行 6 分钟到站'}]);
export const MG26 = mk('MG26-Isochrone', 135,
  [{f: 0, x: HOME.x, y: HOME.y, s: 1.6}, {f: 28}, {f: 56, x: 960, y: 540, s: 1, e: 'push', why: 'sum'}, {f: 135, s: 1.03, e: 'drift'}],
  [{from: 56, to: 135, rect: R(300, 140, 1320, 800), name: '等时圈'}],
  [{from: 0, to: 40, text: '以小区为圆心'}, {from: 40, to: 135, text: '15、30、45 分钟能到哪里'}]);
export const DIST = {cx: 1300, cy: 520};
export const MG27 = mk('MG27-DistrictHighlight', 120,
  [{f: 0, x: 960, y: 540, s: 1}, {f: 30}, {f: 56, x: DIST.cx, y: DIST.cy + 30, s: 1.35, e: 'push', why: 'emph'}, {f: 120, s: 1.37, e: 'drift'}],
  [{from: 56, to: 120, rect: R(DIST.cx - 280, DIST.cy - 220, 560, 470), name: '板块'}],
  [{from: 0, to: 40, text: '城东三个板块'}, {from: 40, to: 120, text: '重点看滨江板块'}]);
export const MG28 = mk('MG28-POIPop', 135,
  [{f: 0, x: HOME.x, y: HOME.y, s: 1.25}, {f: 18}, {f: 44, x: 960, y: 540, s: 1, e: 'push', why: 'sum'}, {f: 135, s: 1.02, e: 'drift'}],
  [{from: 44, to: 135, rect: R(380, 220, 1180, 680), name: '配套'}],
  [{from: 0, to: 44, text: '再看周边配套'}, {from: 44, to: 135, text: '学校、医院、商场都在两公里内'}]);
export const SCHOOL = {x: 1290, y: 500, A: {x: 1160, y: 600}, B: {x: 1400, y: 520}};
export const MG29 = mk('MG29-SchoolZone', 120,
  [{f: 0, x: 960, y: 540, s: 1}, {f: 20}, {f: 44, x: 1110, y: 560, s: 1.2, e: 'push', why: 'emph'}, {f: 70}, {f: 94, x: 1270, e: 'push', why: 'par'}, {f: 120, s: 1.22, e: 'drift'}],
  [{from: 94, to: 120, rect: R(1000, 440, 560, 220), name: 'A/B 两套'}],
  [{from: 0, to: 70, text: '学区看划片，不看直线距离'}, {from: 70, to: 120, text: 'B 离学校近，却在划片外'}]);
export const OFFICE = {x: 560, y: 330};
export const MG30 = mk('MG30-RouteCompare', 150,
  [{f: 0, x: HOME.x, y: HOME.y, s: 1.3}, {f: 12}, {f: 38, x: 880, y: 480, s: 1, e: 'push', why: 'sum'}, {f: 150, s: 1.025, e: 'drift'}],
  [{from: 38, to: 150, rect: R(440, 240, 880, 480), name: '两条路线'}],
  [{from: 0, to: 60, text: '同样去公司'}, {from: 60, to: 150, text: '开车 52 分钟，地铁只要 28 分钟'}]);

/* ======== 文字类 ======== */
export const MG31 = mk('MG31-HighlightStrike', 105,
  [{f: 0, x: 960, y: 540, s: 1}, {f: 50}, {f: 74, y: 600, s: 1.12, e: 'push', why: 'emph'}, {f: 105, s: 1.13, e: 'drift'}],
  [{from: 74, to: 105, rect: R(560, 560, 800, 110), name: '第二句'}],
  [{from: 0, to: 46, text: '别只看单价便宜'}, {from: 46, to: 105, text: '要看总价和月供'}]);
export const MG32 = mk('MG32-TagPop', 120, settle(120), [{from: 22, to: 120, rect: R(420, 250, 1080, 560), name: '图+标签'}],
  [{from: 0, to: 120, text: '这套户型的四个亮点'}], {card: inn(0, 12)});
export const MG33 = mk('MG33-QuoteCard', 105, settle(105), [{from: 22, to: 105, rect: R(360, 350, 1200, 380), name: '金句卡'}],
  [{from: 0, to: 105, text: '买最合适的，不是买最好的'}], {card: inn(0, 12)});

/* ======== 转场类 ======== */
export const MG34 = mk('MG34-LightSweep', 90, settle(90), [{from: 22, to: 90, rect: R(310, 190, 1300, 700), name: '图卡'}],
  [{from: 0, to: 90, text: '同一小区，临街和内侧差别很大'}]);
export const MG35 = mk('MG35-MaskWipe', 90, settle(90), [{from: 22, to: 90, rect: R(310, 190, 1300, 700), name: '图卡'}],
  [{from: 0, to: 90, text: '从二手房，切到新房'}]);
export const NODE = {x: 1100, y: 520};
export const MG36 = mk('MG36-IrisReveal', 90,
  [{f: 0, x: 960, y: 540, s: 1}, {f: 26}, {f: 54, x: NODE.x, y: NODE.y, s: 1.3, e: 'push', why: 'cross'}, {f: 90, s: 1.33, e: 'drift'}],
  [{from: 60, to: 90, rect: R(NODE.x - 300, NODE.y - 160, 600, 240), name: '揭开的实景'}],
  [{from: 0, to: 90, text: '点开这个小区，看看实景'}]);
export const MG37 = mk('MG37-SplitSlide', 90, settle(90), [{from: 22, to: 90, rect: R(310, 190, 1300, 700), name: '卡'}],
  [{from: 0, to: 90, text: '说完价格，再看户型'}]);

/* ======== 结构类 ======== */
export const MG38 = mk('MG38-Checklist', 150, settle(150), [{from: 22, to: 150, rect: R(560, 200, 800, 660), name: '清单'}],
  [{from: 0, to: 40, text: '这套房值不值得买？'}, {from: 40, to: 150, text: '先过五关：地段、户型、楼层、总价、月供'}], {card: inn(0, 12)});
export const MG39 = mk('MG39-ProsConsScale', 150, settle(150), [{from: 22, to: 150, rect: R(360, 220, 1200, 660), name: '天平'}],
  [{from: 0, to: 70, text: '优点和缺点放上天平'}, {from: 70, to: 150, text: '整体还是优点更重'}]);
export const TREE = {root: {x: 960, y: 210}, l2: {x: 760, y: 440}, l2n: {x: 1300, y: 440}, l3: {x: 600, y: 670}, l3n: {x: 1000, y: 670}, leaf: {x: 600, y: 880}};
export const MG40 = mk('MG40-DecisionTree', 165,
  [{f: 0, x: 900, y: 300, s: 1.25}, {f: 24}, {f: 104, x: 760, y: 700, e: 'pan', why: 'par'}, {f: 112}, {f: 136, x: 960, y: 540, s: .92, e: 'push', why: 'sum'}, {f: 165, s: .94, e: 'drift'}],
  [{from: 136, to: 165, rect: R(380, 160, 1160, 770), name: '整棵树'}],
  [{from: 0, to: 60, text: '预算够吗？月供压得住吗？'}, {from: 60, to: 165, text: '一路走到底：这套可以买'}]);
export const FLOOR = {x: 640, y: 160, w: 280, h: 760, n: 30, pick: 16};
export const floorY = (k: number) => FLOOR.y + FLOOR.h - (k - .5) * (FLOOR.h / FLOOR.n);
export const MG41 = mk('MG41-FloorSection', 135,
  [{f: 0, x: 960, y: 540, s: 1}, {f: 40}, {f: 64, x: 1000, y: floorY(FLOOR.pick), s: 1.3, e: 'push', why: 'emph'}, {f: 135, s: 1.32, e: 'drift'}],
  [{from: 64, to: 135, rect: R(FLOOR.x, floorY(FLOOR.pick) - 120, 760, 240), name: '16 层+标签'}],
  [{from: 0, to: 40, text: '30 层的楼，怎么挑'}, {from: 40, to: 135, text: '中高区 16 层，采光和价格最平衡'}]);
export const MG42 = mk('MG42-VsSplit', 135, [{f: 0, x: 940, y: 540, s: 1}, {f: 135, x: 980, s: 1.02, e: 'drift'}], [{from: 0, to: 135, rect: R(180, 200, 1560, 640), name: '左右对比'}],
  [{from: 0, to: 135, text: '新房和二手，三项对比'}]);

/** v6.0.3 规则 26：画面缩成关键词卡（时间 / 版式见 kwcard.ts；land 由编排器按台词换算，这里是组件预览用的默认值） */
export const MG43 = mk('MG43-MediaToCard', 200, [{f: 0, x: 960, y: 540, s: 1}, {f: 200, s: 1.02, e: 'drift'}],
  [{from: 0, to: 44, rect: R(120, 90, 1680, 800), name: '全屏画面'}, {from: 44, to: 200, rect: R(520, 330, 880, 300), name: '关键词卡'}],
  [{from: 0, to: 80, text: '讲到一样具体的东西，先给画面', kw: ['先给画面']}, {from: 80, to: 200, text: '画面收成一张卡，只留这个词', kw: ['这个词']}]);
export const MG_PLANS = [MG12, MG13, MG14, MG15, MG16, MG17, MG18, MG19, MG20, MG21, MG22, MG23, MG24, MG25, MG26, MG27, MG28, MG29, MG30, MG31, MG32, MG33, MG34, MG35, MG36, MG37, MG38, MG39, MG40, MG41, MG42, MG43];

export const META: Meta[] = [
  {id: 'S1-ThreeFactors', no: 1, name: 'FactorTrio', cn: '三因素竖卡阵', cat: '卡片', use: '并列 3 个因素，依次高亮，第 3 张翻转揭晓'},
  {id: 'S7-Carousel', no: 2, name: 'Carousel', cn: '三卡轮播翻转', cat: '卡片', use: '多个要点逐个讲，前后翻转交接'},
  {id: 'MG12-FlipSequence', no: 3, name: 'FlipSequence', cn: '按序翻牌', cat: '卡片', use: '按因果顺序翻开结论（顺序在 plan 定义并检查）'},
  {id: 'MG13-CardStack', no: 4, name: 'CardStack', cn: '堆叠摊牌', cat: '卡片', use: '一叠候选房源摊开比较'},
  {id: 'MG14-Drawer', no: 5, name: 'Drawer', cn: '抽屉详情', cat: '卡片', use: '主卡下拉出细节参数'},
  {id: 'MG15-FoldOpen', no: 6, name: 'FoldOpen', cn: '折页展开', cat: '卡片', use: '二选一话题，翻开成左右两页'},
  {id: 'MG16-CardSplit', no: 7, name: 'CardSplit', cn: '一拆三', cat: '卡片', use: '总数拆成构成部分'},
  {id: 'S5-FlipCompare', no: 8, name: 'FlipCompare', cn: '图数翻转对比', cat: '卡片', use: '看起来 vs 实际上（两面都是图+数）'},
  {id: 'S4-DataCard', no: 9, name: 'PerspectiveDataCard', cn: '透视飞入数据卡', cat: '数据', use: '一个关键比例/经验线'},
  {id: 'MG17-ImageNumber', no: 10, name: 'ImageNumber', cn: '图片+数字卡', cat: '数据', use: '实景图配一个核心数字'},
  {id: 'MG18-BarCompare', no: 11, name: 'BarCompare', cn: '双房对比条', cat: '数据', use: 'A/B 两套多指标对比'},
  {id: 'MG19-RingGauge', no: 12, name: 'RingGauge', cn: '环形仪表', cat: '数据', use: '占比 + 警戒线'},
  {id: 'MG20-MortgageCalc', no: 13, name: 'MortgageCalc', cn: '月供计算器', cat: '数据', use: '贷款×年限×利率 → 月供'},
  {id: 'MG21-PriceTrend', no: 14, name: 'PriceTrend', cn: '价格走势', cat: '数据', use: '历年房价，镜头跟随光点'},
  {id: 'MG22-TaxBreakdown', no: 15, name: 'TaxBreakdown', cn: '税费拆分条', cat: '数据', use: '税费明细堆叠'},
  {id: 'MG23-DonutSplit', no: 16, name: 'DonutSplit', cn: '构成环', cat: '数据', use: '首付/商贷/公积金构成'},
  {id: 'MG24-RankList', no: 17, name: 'RankList', cn: '板块排行', cat: '数据', use: 'Top N 排行并锁定目标行'},
  {id: 'S9-DrillDown', no: 18, name: 'DrillDown', cn: '面板下钻', cat: '数据', use: '宏观面板 → 锁定一块 → 立体展开'},
  {id: 'S10-Converge', no: 19, name: 'Converge', cn: '焦点汇聚', cat: '数据', use: '人口/资金向中心聚集'},
  {id: 'MG25-MetroFlow', no: 20, name: 'MetroFlow', cn: '地铁流光', cat: '地图', use: '卫星底+地铁线流光、节点脉冲、拖尾'},
  {id: 'MG26-Isochrone', no: 21, name: 'Isochrone', cn: '通勤等时圈', cat: '地图', use: '15/30/45 分钟可达范围'},
  {id: 'MG27-DistrictHighlight', no: 22, name: 'DistrictHighlight', cn: '板块高亮', cat: '地图', use: '多板块里锁定一个'},
  {id: 'MG28-POIPop', no: 23, name: 'POIPop', cn: '配套点亮', cat: '地图', use: '学校/医院/商场依次点亮'},
  {id: 'MG29-SchoolZone', no: 24, name: 'SchoolZone', cn: '学区范围', cat: '地图', use: '划片范围内外判断'},
  {id: 'MG30-RouteCompare', no: 25, name: 'RouteCompare', cn: '路线对比', cat: '地图', use: '驾车 vs 地铁通勤时间'},
  {id: 'S2-WordToMap', no: 26, name: 'WordToImage', cn: '字变图', cat: '文字', use: '关键词推近穿过，变成对应图'},
  {id: 'S3-FocusZoom', no: 27, name: 'KeywordZoom', cn: '标题放大（关键词推近）', cat: '文字', use: '小节开头 / 结论引出：一行标题推向重点词，重点词放大转金扫光，其余字退虚（规则 27）'},
  {id: 'MG31-HighlightStrike', no: 28, name: 'HighlightStrike', cn: '划掉与划重点', cat: '文字', use: '纠正误区：划掉旧说法、高亮新说法'},
  {id: 'MG32-TagPop', no: 29, name: 'TagPop', cn: '标签环绕', cat: '文字', use: '实景图四周弹出卖点标签'},
  {id: 'MG33-QuoteCard', no: 30, name: 'QuoteCard', cn: '金句卡', cat: '文字', use: '段落结论/金句'},
  {id: 'S6a-ThroughCard', no: 31, name: 'ThroughCard', cn: '穿卡转场', cat: '转场', use: '推进卡内图片，铺满接下一段'},
  {id: 'S6b-CardToGrid', no: 32, name: 'CardToGrid', cn: '卡阵回拉', cat: '转场', use: '单卡拉远成卡阵一员'},
  {id: 'MG34-LightSweep', no: 33, name: 'LightSweep', cn: '扫光换图', cat: '转场', use: '光带扫过，图从 A 换到 B'},
  {id: 'MG35-MaskWipe', no: 34, name: 'MaskWipe', cn: '柔边擦除', cat: '转场', use: '斜向柔边遮罩换图'},
  {id: 'MG36-IrisReveal', no: 35, name: 'IrisReveal', cn: '节点展开', cat: '转场', use: '地图节点圆形展开成实景'},
  {id: 'MG37-SplitSlide', no: 36, name: 'SplitSlide', cn: '分屏推开', cat: '转场', use: '上一张一分为二推开，露出下一张'},
  {id: 'S8-Timeline3D', no: 37, name: 'Timeline3D', cn: '3D 时间轴', cat: '结构', use: '步骤/流程沿色带前飞'},
  {id: 'MG38-Checklist', no: 38, name: 'Checklist', cn: '清单打勾', cat: '结构', use: '逐项核对'},
  {id: 'MG39-ProsConsScale', no: 39, name: 'ProsConsScale', cn: '优缺点天平', cat: '结构', use: '利弊权衡'},
  {id: 'MG40-DecisionTree', no: 40, name: 'DecisionTree', cn: '决策树', cat: '结构', use: '条件判断一路走到结论'},
  {id: 'MG41-FloorSection', no: 41, name: 'FloorSection', cn: '楼层剖面', cat: '结构', use: '高中低区对比，锁定楼层'},
  {id: 'MG42-VsSplit', no: 42, name: 'VsSplit', cn: '左右 VS', cat: '结构', use: '两类房子三项对比'},
  {id: 'MG43-MediaToCard', no: 43, name: 'MediaToCard', cn: '画面缩成关键词卡', cat: '转场', use: '讲到具体事物：全屏视频 / 图片边播边缩成写着关键词的卡片（可反向）'},
];
export const CATS: Cat[] = ['卡片', '数据', '地图', '文字', '转场', '结构'];
