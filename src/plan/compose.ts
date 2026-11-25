/** 运镜与转场语法 + 自动编排器（纯数据/纯函数，plan-check 与 Root 共用）
 *
 * 一、运镜语法（每个镜头内）：推近 = 强调(emph)；拉远 = 总结(sum)；平移 = 并列(par)；穿越 = 转场(cross)。急推 ≤ 30 帧，落定后只允许单向漂移。
 * 二、转场语法（镜头之间，由文案关系词决定）：
 *   具体/算一下/细看/拆开 → detail  → expand（从上一镜的关键元素框展开铺满：总→分）
 *   第一招/其次/再看/另外 → parallel → pan   （横移：并列）
 *   但/注意/还要避开/不过 → turn     → cross （穿过上一镜焦点：转折/深入）
 *   所以/总之/结论/记住   → summary  → gather（聚到上一镜焦点，再从这一点长出结论）
 *   无关系词             → next     → cross
 * 三、元素选择：按关键词词典给每段文案挑组件（同一组件一条片里只用一次）；「所以」段自动生成结论金句卡。
 * 四、节奏：每段字幕按字数分配时长（每行 ≥ 字数 / 8 秒），短语在行内依次出现；字幕在衔接中点切换。 */
import type {Plan, Rect} from '../lib/motion.ts';
import {PLANS} from './plans.ts';
import {MG_PLANS, FLOOR, floorY} from './mg.ts';
import {PE_PLANS} from './pe.ts';
import {MG33R, STORY, type Shot, type TransKind} from './reel.ts';
import {bgCandidates, CITY, epBgSrc, epKey, pickBgs, type Theme} from './bgmap.ts';
import {COMP_BG} from './compbg.ts';
import {INTRO_A, INTRO_B, INTRO_A_SPEC, INTRO_B_SPEC, keyPoint, type IntroSpec} from './intro.ts';

export type Rel = 'detail' | 'parallel' | 'turn' | 'summary' | 'next';
export const REL_RULES: {re: RegExp; rel: Rel}[] = [
  {re: /^(所以|总之|结论|记住|一句话)/, rel: 'summary'},
  {re: /^(具体|算一下|细看|拆开|比如|举个例子)/, rel: 'detail'},
  {re: /^(第[一二三四五]招|其次|再看|另外|还有|同时)/, rel: 'parallel'},
  {re: /^(但|注意|还要避开|不过|可是|小心)/, rel: 'turn'},
];
export const REL_TRANS: Record<Rel, TransKind> = {detail: 'expand', parallel: 'pan', turn: 'cross', summary: 'gather', next: 'cross'};
export const LEXICON: {re: RegExp; id: string}[] = [
  {re: /首付.*(差|不够)|首付三成/, id: 'PE01-DownPayment'}, {re: /公积金|组合贷/, id: 'MG23-DonutSplit'}, {re: /利率/, id: 'PE04-RateDial'},
  {re: /一年就是|月供.*一年/, id: 'PE03-MonthlyCalendar'}, {re: /占收入|安全线|35%/, id: 'MG19-RingGauge'}, {re: /利息|本息/, id: 'PE02-LoanInterest'},
  {re: /得房率|套内|公摊/, id: 'PE06-UsableArea'}, {re: /单价/, id: 'PE20-UnitVsTotal'}, {re: /高中低|三个区/, id: 'MG41-FloorSection'},
  {re: /楼间距|挡光/, id: 'PE09-BuildingSpacing'}, {re: /采光|通风|南北通透/, id: 'PE10-SunWind'}, {re: /景观|视野|江景/, id: 'PE12-ViewScape'},
  {re: /梯户比|等梯|电梯/, id: 'PE17-ElevatorRatio'}, {re: /嫌恶|高架|垃圾站|高压线/, id: 'PE19-Nimby'}, {re: /朝向|朝南/, id: 'PE18-Orientation'},
  {re: /学区|对口|划片/, id: 'PE07-SchoolLink'}, {re: /地铁|交通/, id: 'PE05-TransitHub'}, {re: /通勤|公司/, id: 'PE23-CommuteDistance'},
  {re: /生活圈|商场|超市/, id: 'PE11-Commercial'}, {re: /容积率|绿化率/, id: 'PE13-DensityGreen'}, {re: /车位/, id: 'PE14-ParkingRatio'},
  {re: /产权|楼龄/, id: 'PE15-AgeTenure'}, {re: /动线/, id: 'PE16-FlowPath'}, {re: /物业/, id: 'PE08-PropertyMgmt'},
  {re: /流程|网签|过户/, id: 'PE21-TransactionFlow'}, {re: /租售比|租金/, id: 'PE22-RentSaleRatio'}, {re: /月供|贷.*万.*年/, id: 'MG20-MortgageCalc'},
];
/** 进场裁掉的帧数（关键元素已在画面里才接进来） */
const TRIM: Record<string, number> = {'MG19-RingGauge': 28, 'MG20-MortgageCalc': 30, 'MG23-DonutSplit': 16, 'MG41-FloorSection': 20, 'PE19-Nimby': 0,
  'PE03-MonthlyCalendar': 22, 'PE02-LoanInterest': 18, 'PE17-ElevatorRatio': 24, 'PE04-RateDial': 14, 'PE06-UsableArea': 14};
/** 出场锚点（下一镜从这个元素长出来）；默认取最后一个焦点框 */
const ANCHOR: Record<string, Rect> = {
  'MG23-DonutSplit': {x: 964, y: 650, w: 460, h: 56}, 'MG41-FloorSection': {x: FLOOR.x, y: floorY(FLOOR.pick) - 13, w: FLOOR.w, h: 26},
  'PE12-ViewScape': {x: 1200, y: 350, w: 240, h: 150}, 'PE03-MonthlyCalendar': {x: 420, y: 716, w: 300, h: 100}, 'PE04-RateDial': {x: 1060, y: 406, w: 420, h: 130},
};
export const ALL_PLANS: Plan[] = [...PLANS, ...MG_PLANS, MG33R, ...PE_PLANS];
const byId = Object.fromEntries(ALL_PLANS.map((p) => [p.id, p]));
export const anchorOf = (p: Plan): Rect => ANCHOR[p.id] ?? p.focus[p.focus.length - 1].rect;
export type Script = {intro: IntroSpec; introPlan: Plan; paras: string[]};
export type Composed = {name: string; shots: Shot[]; log: {para: string; id: string; rel: Rel; trans?: TransKind; bg?: string}[]};
export const relOf = (text: string): Rel => REL_RULES.find((r) => r.re.test(text))?.rel ?? 'next';
const lineFrames = (t: string) => 18 + [...t].length * 4;

export const compose = (name: string, sc: Script): Composed => {
  const used = new Set<string>(), shots: Shot[] = [{plan: sc.introPlan}], log: Composed['log'] = [];
  let prev: {plan: Plan; anchor: Rect | {x: number; y: number}} = {plan: sc.introPlan, anchor: keyPoint(sc.intro)};
  sc.paras.forEach((para, i) => {
    const lines = para.split(' / '), rel = i === 0 ? 'next' : relOf(para), kind = REL_TRANS[rel];
    let plan: Plan, comp: string | undefined, props: Record<string, unknown> | undefined;
    if (rel === 'summary') {
      const body = para.replace(/^[^：:]*[：:]/, ''), words = body.split(/[，,]/).map((w) => w.replace(/[、·]/g, ' ').trim()).filter(Boolean);
      plan = {...MG33R, id: `${name}-结论`}; comp = 'MG33-QuoteCard'; props = {words};
    } else {
      const hit = LEXICON.find((l) => l.re.test(para) && !used.has(l.id));
      if (!hit) throw new Error(`「${para}」没匹配到组件`);
      used.add(hit.id); plan = byId[hit.id];
    }
    const len = kind === 'cross' ? 16 : 18, trim = rel === 'summary' ? 10 : TRIM[plan.id] ?? 12;
    // 字幕：从衔接中点到镜头末尾前 8 帧，按字数分配
    const w0 = trim + len / 2, w1 = plan.duration - 8, tot = lines.reduce((a, l) => a + lineFrames(l), 0);
    let acc = w0; const subs = lines.map((text) => { const from = Math.round(acc); acc += (w1 - w0) * lineFrames(text) / tot; return {from, to: Math.round(acc), text}; });
    subs[subs.length - 1].to = plan.duration;
    const a = prev.anchor as Rect;
    const at = kind === 'pan' ? undefined : kind === 'expand' ? a : {x: a.x + (a.w ?? 0) / 2, y: a.y + (a.h ?? 0) / 2};
    shots.push({plan, trim, comp, props, subs, inTrans: {kind, len, at}});
    log.push({para, id: comp ? `${comp}（结论）` : plan.id, rel, trans: kind});
    prev = {plan, anchor: anchorOf(plan)};
  });
  // 背景：每段按文案关键词给候选（再补组件默认主题），统一过「最多 2 次、不相邻」
  const cands: Theme[][] = [
    [...bgCandidates(sc.intro.hook + sc.intro.title).filter((t) => CITY.includes(t)), 'cbd'],
    ...sc.paras.map((para, i) => { const d = COMP_BG[shots[i + 1].plan.id]; return [...bgCandidates(para), ...(d ? [d] : [])]; }),
  ];
  pickBgs(cands).forEach((bg, i) => { shots[i].bg = bg; shots[i].bgSrc = epBgSrc(epKey(name), bg); if (i) log[i - 1].bg = bg; });
  return {name, shots, log};
};
/** 串联样片也走同一套背景约束（按每段字幕文本选） */
export const withBgs = (shots: Shot[], ep: string): Shot[] => {
  const bgs = pickBgs(shots.map((s) => { const t = (s.subs ?? s.plan.subs ?? []).map((x) => x.text).join(' '); const d = COMP_BG[s.plan.id]; return [...bgCandidates(t), ...(d ? [d] : [])]; }));
  return shots.map((s, i) => ({...s, bg: bgs[i], bgSrc: epBgSrc(ep, bgs[i])}));
};

/** 【示例】样片 A 文案与数字都是房产科普示例数据，不代表真实楼盘；每期换成本期文案 */
export const SCRIPT_A: Script = {intro: INTRO_A_SPEC, introPlan: INTRO_A, paras: [
  '320 万的房子，首付三成要 96 万 / 手里只有 66 万，还差 30 万',
  '第一招：公积金组合贷 / 首付不变，月供更低',
  '具体算一下：利率降 0.5% / 每月少还 618 元',
  '第二招：换小一点的户型 / 看得房率，别被建筑面积骗了',
  '第三招：降总价，不降单价 / 单价低，不等于总价低',
  '但月供要算清：一年就是 11.5 万',
  '具体看利息：30 年要多还约 120 万',
  '细看占比：月供占收入 38%，超了安全线',
  '所以：首付不够，先算月供再出手',
]};
/** 【示例】样片 B 文案为示例数据 */
export const SCRIPT_B: Script = {intro: INTRO_B_SPEC, introPlan: INTRO_B, paras: [
  '30 层的楼，先分高中低三个区',
  '具体看低层：楼间距不够，前排会挡光',
  '其次看采光通风，南北通透最好',
  '再看高层：景观视野一下打开',
  '细看梯户比：两梯四户，等梯不超 2 分钟',
  '同时看物业：高层靠电梯，维护要跟上',
  '还要避开嫌恶设施：高架、垃圾站',
  '另外看朝向：朝南最好，西晒要躲',
  '所以：中高区、无遮挡，最稳',
]};
export const STORY_BG = withBgs(STORY, 'Story-这套房值不值得买');
export const FILMS = [compose('FILM-A-首付不够怎么办', SCRIPT_A), compose('FILM-B-选楼层避坑', SCRIPT_B)];
