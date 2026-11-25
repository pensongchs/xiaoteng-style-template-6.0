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
import {bgCandidates, CITY, epBgSrc, epKey, pickBgs, pickScenes, sceneCands, type BgMatch, type Theme} from './bgmap.ts';
import {hookEnd, pickHook, pickOutro, OUTRO, type Outro} from './script.ts';
import {mkOutro, outroLen} from './outro.ts';
import {COMP_BG} from './compbg.ts';
import {planSfx, type SfxEvent} from './sfx.ts';
import {autoKw} from './subkeys.ts';
import {INTRO_A, INTRO_B, INTRO_A_SPEC, INTRO_B_SPEC, IT, keyPoint, mkIntro, type IntroSpec} from './intro.ts';

export type Rel = 'detail' | 'parallel' | 'turn' | 'summary' | 'next';
export const REL_RULES: {re: RegExp; rel: Rel}[] = [
  {re: /^(所以|总之|结论|记住|一句话|说到底)/, rel: 'summary'},
  {re: /^(具体|算一下|细看|拆开|比如|举个例子)/, rel: 'detail'},
  {re: /^(第[一二三四五]|其次|再看|另外|还有|同时)/, rel: 'parallel'},
  {re: /^(但|注意|还要避开|不过|可是|小心)/, rel: 'turn'},
];
export const REL_TRANS: Record<Rel, TransKind> = {detail: 'expand', parallel: 'pan', turn: 'cross', summary: 'gather', next: 'cross'};
export const LEXICON: {re: RegExp; id: string}[] = [
  // t173u 扩展（新话题只映射到已有组件；放在前面，避免被「得房率/楼龄/利率」等通用词抢走）
  {re: /四个核心判断|几个判断/, id: 'MG38-Checklist'}, {re: /封顶预售|现房新规|新房规则/, id: 'S8-Timeline3D'}, {re: /看似便宜|实则/, id: 'MG31-HighlightStrike'},
  {re: /新标准|旧产品/, id: 'MG42-VsSplit'}, {re: /成交主力|二手房.*主力/, id: 'MG15-FoldOpen'}, {re: /价差|降了多少/, id: 'S5-FlipCompare'},
  {re: /拉开.*距离|缺乏竞争力/, id: 'MG40-DecisionTree'}, {re: /普涨|板块.*调整/, id: 'MG27-DistrictHighlight'}, {re: /密集换手|抛压/, id: 'S10-Converge'},
  {re: /远郊|三四线|库存.*高企/, id: 'MG39-ProsConsScale'}, {re: /标尺/, id: 'S1-ThreeFactors'}, {re: /顶格负债|备用金/, id: 'MG19-RingGauge'},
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
  'S8-Timeline3D': {x: 900, y: 500, w: 120, h: 80}, // 3D 时间线无焦点框：取色带末端（画面中央）
  'PE12-ViewScape': {x: 1200, y: 350, w: 240, h: 150}, 'PE03-MonthlyCalendar': {x: 420, y: 716, w: 300, h: 100}, 'PE04-RateDial': {x: 1060, y: 406, w: 420, h: 130},
};
export const ALL_PLANS: Plan[] = [...PLANS, ...MG_PLANS, MG33R, ...PE_PLANS];
const byId = Object.fromEntries(ALL_PLANS.map((p) => [p.id, p]));
export const anchorOf = (p: Plan): Rect => ANCHOR[p.id] ?? p.focus[p.focus.length - 1].rect;
/** v6.0.2：hook = 首屏钩子（从文案摘的原文，≤12 字，见 script.ts）；outro = 署名后的软收尾卡（预告/悬念/回顾，不引导关注）；
 *  syn = 本期 MG 标签同义词（标签 → 文案原词），bgWhy = 场景匹配率不到 SCENE_MIN 时的说明 */
export type EpText = {hook?: {text: string; line: number; why?: string}; outro?: Outro & {dur?: number}; syn?: Record<string, string>; bgWhy?: string};
export type Script = {intro: IntroSpec; introPlan: Plan; paras: string[]} & EpText;
/** 收尾卡镜头：接在署名句之后，fade 衔接；上一镜多留 OUTRO.fade 帧给淡化（不压最后一句台词） */
export const outroShot = (o: Outro & {dur?: number}): Shot => ({plan: mkOutro(o.dur), dur: outroLen(o.dur), props: {kind: o.kind, text: o.text, dur: outroLen(o.dur)}, inTrans: {kind: 'fade', len: OUTRO.fade}});
/** 编排器补齐：没写 hook/outro 时用自动摘取（plan:check 仍要求口播期显式写进计划） */
export const hookOf = (sc: {hook?: EpText['hook']}, lines: string[], onScreen: number[]) => sc.hook ?? (() => { const c = pickHook(lines, onScreen); return c ? {text: c.text, line: c.line} : undefined; })();
export const outroOf = (sc: {outro?: EpText['outro']}, lines: string[]): EpText['outro'] => sc.outro ?? pickOutro(lines);
export type Composed = {name: string; shots: Shot[]; log: {para: string; id: string; rel: Rel; trans?: TransKind; bg?: string}[]; intro: IntroSpec; hook?: EpText['hook']; outro?: EpText['outro']; bgMatch: BgMatch[]; textLines: string[]; hookOn: number[]; planned: {hook: boolean; outro: boolean}};
export const relOf = (text: string): Rel => REL_RULES.find((r) => r.re.test(text))?.rel ?? 'next';
const lineFrames = (t: string) => 18 + [...t].length * 4;

export const compose = (name: string, sc: Script): Composed => {
  const allLines = [sc.intro.hook, ...sc.paras.flatMap((p) => p.split(' / '))], hook = hookOf(sc, allLines, [0]), outro = outroOf(sc, allLines);
  const intro: IntroSpec = {...sc.intro, hookCard: hook?.text}, introPlan = hook ? mkIntro(intro, sc.introPlan.duration) : sc.introPlan;
  const used = new Set<string>(), shots: Shot[] = [{plan: introPlan}], log: Composed['log'] = [];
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
    let acc = w0; const subs = lines.map((text) => { const from = Math.round(acc); acc += (w1 - w0) * lineFrames(text) / tot; return {from, to: Math.round(acc), text, kw: autoKw(text)}; });  // 示例样片：重点词用建议器（口播期必须在字幕数据里写 kw）
    subs[subs.length - 1].to = plan.duration;
    const a = prev.anchor as Rect;
    const at = kind === 'pan' ? undefined : kind === 'expand' ? a : {x: a.x + (a.w ?? 0) / 2, y: a.y + (a.h ?? 0) / 2};
    shots.push({plan, trim, comp, props, subs, inTrans: {kind, len, at}});
    log.push({para, id: comp ? `${comp}（结论）` : plan.id, rel, trans: kind});
    prev = {plan, anchor: anchorOf(plan)};
  });
  // 背景：每段按文案关键词给候选（再补组件默认主题），统一过「最多 2 次、不相邻」
  if (outro) shots.push(outroShot(outro));
  const bgMatch = assignBgs(name, shots, [sc.intro.hook + sc.intro.title, ...sc.paras], shots.map((s) => (s.subs ?? []).flatMap((x) => x.kw ?? [])), !!outro);
  bgMatch.slice(1, 1 + sc.paras.length).forEach((m, i) => { log[i].bg = shots[i + 1].bg; });
  return {name, shots, log, intro, hook, outro, bgMatch, textLines: allLines, hookOn: [0], planned: {hook: !!sc.hook, outro: !!sc.outro}};
};
/** v6.0.2 背景分配：片头/收尾卡 = 城市航拍；正片每段先按本段 kw、再按全文映射到具体房产场景（SCENE_MAP），再补组件默认主题，最后城市航拍兜底 */
const assignBgs = (name: string, shots: Shot[], texts: string[], kws: string[][], hasOutro: boolean): BgMatch[] => {
  const city = (t: string) => ({bg: [...bgCandidates(t).filter((x) => CITY.includes(x)), 'cbd' as Theme, 'skyline' as Theme], m: {by: 'fallback' as const, reason: '片头 / 收尾卡固定用城市航拍'}});
  const cands = shots.map((s, i) => {
    if (i === 0) return [city(texts[0])];
    if (hasOutro && i === shots.length - 1) return [{bg: ['skyline', 'river', 'cbd', 'estate'] as Theme[], m: {by: 'fallback' as const, reason: '片头 / 收尾卡固定用城市航拍'}}];
    const d = COMP_BG[s.plan.id], c = sceneCands(kws[i] ?? [], texts[i] ?? '');
    return d ? [...c, {bg: [d], m: {by: 'fallback' as const, reason: `本段没有可用的场景词，用组件默认主题（${d}）`}}] : c;
  });
  const out = pickScenes(cands);
  out.forEach((x, i) => { shots[i].bg = x.bg; shots[i].bgSrc = epBgSrc(epKey(name), x.bg); shots[i].bgMatch = x.m; });
  return out.map((x) => x.m);
};
/** 串联样片也走同一套背景约束（按每段字幕文本选） */
export const withBgs = (shots: Shot[], ep: string): Shot[] => {
  const bgs = pickBgs(shots.map((s) => { const t = (s.subs ?? s.plan.subs ?? []).map((x) => x.text).join(' '); const d = COMP_BG[s.plan.id]; return [...bgCandidates(t), ...(d ? [d] : [])]; }));
  return shots.map((s, i) => ({...s, bg: bgs[i], bgSrc: epBgSrc(ep, bgs[i])}));
};

/** 口播期（真实音频时间码）：字幕行来自 tools/ep_subs.py（逐字对齐），groups 把行分成镜头（第 0 组 = 片头 = 文案首句）；
 *  镜头起止 = 该组首句起点/下一组首句起点，衔接中点正好落在句子分界上；props 只换组件里的文字（版式动效不变）。 */
export type TimedLine = {from: number; to: number; text: string; starts?: number[]; cf?: number[]; kw?: string[]};  // cf：逐字帧（去标点后每个字的起始帧，只给音效对齐用）；kw：本句重点词（必填，1–2 个，见 subkeys.ts KW_RULE）
/** beats：组内关键动作对齐台词——组件第 at 帧要落在第 line 行（第 phrase 个短语）的起点；动作早了就在动作前定格等台词，动作晚了就多裁进场（保留 ≥24 帧铺垫） */
export type Beat = {at: number; line: number; phrase?: number};
/** cues：组件内「随台词点亮」——props.cues = 行号（或 [行号, 短语号]）列表，编排器换算成组件自己的帧 props.cueAt（已扣掉进场裁剪和定格）
 *  badges：四段式文案的统一编号角标（如 1/4 新房）——键 = 组号 */
export type TimedScript = {intro: IntroSpec; introPlan?: Plan; lines: TimedLine[]; groups: number[][]; total: number; audio: string; props?: Record<number, Record<string, unknown>>; beats?: Record<number, Beat>;
  badges?: Record<number, {n: number; of: number; cn: string}>; sfxPeaks?: Record<string, number>} & EpText;
/** total = 音频帧数；filmTotal = 成片帧数（音频 + 收尾卡） */
export type TimedComposed = Composed & {subs: TimedLine[]; total: number; filmTotal: number; audio: string; groups: number[][]; intro: IntroSpec; sfx: SfxEvent[]; sfxDropped: SfxEvent[]; sfxPeaks?: Record<string, number>; syn?: Record<string, string>; bgWhy?: string};
/** 片头钩子期间（0–hookEnd 帧）屏幕上出现过的字幕行号 */
export const hookScreenLines = (lines: {from: number; to: number}[]) => lines.map((l, k) => (l.from < hookEnd() && l.to > 0 ? k : -1)).filter((k) => k >= 0);
export const composeTimed = (name: string, sc: TimedScript): TimedComposed => {
  const used = new Set<string>(), log: Composed['log'] = [];
  const paras = sc.groups.slice(1).map((g) => g.map((k) => sc.lines[k].text).join(' / '));
  const rels = paras.map((p, i) => (i === 0 ? 'next' : relOf(p)) as Rel), kinds = rels.map((r) => REL_TRANS[r]), lens = kinds.map((k) => (k === 'cross' ? 16 : 18));
  const B = sc.groups.slice(1).map((g) => sc.lines[g[0]].from);           // 每段首句起点 = 分界
  const st = [0, ...B.map((b, i) => b - lens[i] / 2)];                     // 镜头起点（衔接中点落在分界上）
  const texts = sc.lines.map((l) => l.text), hook = hookOf(sc, texts, hookScreenLines(sc.lines)), outro = outroOf(sc, texts);
  const en = [...B.map((b, i) => b + lens[i] / 2), sc.total + (outro ? OUTRO.fade : 0)];  // 镜头终点（有收尾卡时最后一镜多留淡化帧，卡片从音频结束处开始）
  // 片头（v6.0.1）：按首组台词长度直接生成 96–120 帧的紧凑片头（不再「5s 片头 + 定格补足」）；首组超过 4s 时仍会补定格，plan:check 第 15 项判不合格 → 首组只放第一句
  const introDur = en[0], intro: IntroSpec = {...sc.intro, hookCard: hook?.text}, introPlan = mkIntro(intro, introDur), extra = introDur - introPlan.duration;
  const shots: Shot[] = [{plan: introPlan, dur: introDur, ...(extra > 0 ? {hold: {at: IT.fly + IT.push + 4, len: extra}} : {})}];
  let prev: {anchor: Rect | {x: number; y: number}} = {anchor: keyPoint(intro)};
  paras.forEach((para, i) => {
    const rel = rels[i], kind = kinds[i], len = lens[i];
    let plan: Plan, comp: string | undefined, props: Record<string, unknown> | undefined;
    if (rel === 'summary') {
      const body = para.replace(/^[^：:，,]*[：:，,]/, ''), words = body.split(/[，, /]+/).map((w) => w.trim()).filter(Boolean).slice(0, 2);
      plan = {...MG33R, id: `${name}-结论`}; comp = 'MG33-QuoteCard'; props = {words};
    } else {
      const hit = LEXICON.find((l) => l.re.test(para) && !used.has(l.id));
      if (!hit) throw new Error(`「${para}」没匹配到组件`);
      used.add(hit.id); plan = byId[hit.id];
    }
    const own = sc.props?.[i + 1]; if (own) props = {...props, ...own};
    let trim = rel === 'summary' ? 10 : TRIM[plan.id] ?? 12; const a = prev.anchor as Rect;
    const at = kind === 'pan' ? undefined : kind === 'expand' ? a : {x: a.x + (a.w ?? 0) / 2, y: a.y + (a.h ?? 0) / 2};
    const bt = sc.beats?.[i + 1], ln = bt && sc.lines[bt.line];
    let wait = ln ? ln.from + (ln.starts?.[bt.phrase ?? 0] ?? 0) - (st[i + 1] + bt.at - trim) : 0;
    if (bt && wait < 0) { const skip = Math.min(-wait, Math.max(0, bt.at - 24 - trim)); trim += skip; wait = 0; } // 动作来得太晚：进场多裁几帧（保留 ≥24 帧铺垫）
    const hold = bt && wait > 0 ? {at: Math.max(0, bt.at - trim - 4), len: Math.round(wait)} : undefined;
    if (props?.cues) {
      const toComp = (abs: number) => { const lf = abs - st[i + 1]; return (hold && lf >= hold.at ? Math.max(hold.at, lf - hold.len) : lf) + trim; };
      const {cues, ...rest} = props as {cues: (number | [number, number])[]};
      props = {...rest, cueAt: cues.map((c) => { const [k, ph] = Array.isArray(c) ? c : [c, 0]; const l = sc.lines[k]; return Math.round(toComp(l.from + (l.starts?.[ph] ?? 0))); })};
    }
    const badge = sc.badges?.[i + 1];
    shots.push({plan, trim, comp, props, dur: en[i + 1] - st[i + 1], inTrans: {kind, len, at}, ...(hold ? {hold} : {}), ...(badge ? {badge} : {})});
    log.push({para, id: comp ? `${comp}（结论）` : plan.id, rel, trans: kind});
    prev = {anchor: anchorOf(plan)};
  });
  if (outro) shots.push(outroShot(outro));
  const kws = [[], ...sc.groups.slice(1).map((g) => g.flatMap((k) => sc.lines[k].kw ?? []))];
  const bgMatch = assignBgs(name, shots, [sc.intro.hook + sc.intro.title, ...paras], kws, !!outro);
  paras.forEach((_, i) => { log[i].bg = shots[i + 1].bg; });
  const {events, dropped} = planSfx(shots, sc.lines, sc.sfxPeaks);
  return {name, shots, log, textLines: texts, hookOn: hookScreenLines(sc.lines), planned: {hook: !!sc.hook, outro: !!sc.outro}, subs: sc.lines, total: sc.total, filmTotal: sc.total + (outro ? outroLen(outro.dur) : 0), audio: sc.audio, groups: sc.groups, intro, hook, outro, bgMatch,
    sfx: events, sfxDropped: dropped, sfxPeaks: sc.sfxPeaks, syn: sc.syn, bgWhy: sc.bgWhy};
};

/** 【示例】样片 A 文案与数字都是房产科普示例数据，不代表真实楼盘；每期换成本期文案 */
export const SCRIPT_A: Script = {intro: INTRO_A_SPEC, introPlan: INTRO_A, hook: {text: '手里只有 66 万还差 30 万', line: 2}, outro: {kind: 'recap', text: '首付不够先算月供再出手'}, paras: [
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
export const SCRIPT_B: Script = {intro: INTRO_B_SPEC, introPlan: INTRO_B, hook: {text: '楼间距不够前排会挡光', line: 2}, outro: {kind: 'recap', text: '中高区无遮挡最稳'}, paras: [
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
