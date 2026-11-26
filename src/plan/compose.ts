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
import {MG_PLANS, FLOOR, floorY, META} from './mg.ts';
import {KWCARD, KWCARD_ID, kindOf, kwCues, kwEndFrame, type KwSpec} from './kwcard.ts';
import {TZ, TZ_ID, tzCues, type TzSpec} from './titlezoom.ts';
import {planAuto, type AutoPick} from './autoplace.ts';
import {PE_PLANS, META_PE} from './pe.ts';
import {compType, pickMoves, pickShotMove, type MoveId, type ShotMoveId} from './camfx.ts';
import {planClear, CLEAR, type ClearWin, type Pin} from './clear.ts';
import {glintEpFrames} from './glint.ts';
import {MG33R, STORY, type Shot, type TransKind} from './reel.ts';
import {BG_MAX_USE, BG_TAGS, bgCandidates, CITY, epBgSrc, epKey, pickBgs, pickScenes, sceneCands, type BgMatch, type Theme} from './bgmap.ts';
import {hookEnd, pickHook, pickOutro, OUTRO, type Outro} from './script.ts';
import {mkOutro, outroLen, OUTRO_LOOK, estLuma, outroRatio} from './outro.ts';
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
  // 一、通用语义类别（v6.0.2：按「文案在说什么」选组件，不写任何一期的原句；放在前面，避免被「得房率 / 楼龄 / 利率」等话题词抢走）
  {re: /[一二两三四五六七八九十几\d]+\s*[个条点项步](?:核心|关键|重要|主要)?(?:判断|要点|建议|原则|方面|问题|误区|坑|信号|指标|变化|变量)|清单|逐条/, id: 'MG38-Checklist'},  // 数量列举
  {re: /新规|政策|规则|预售|封顶|交付|现房|期房|周期|时间线|节点|阶段|今年|明年|去年/, id: 'S8-Timeline3D'},                                   // 时间节点 / 政策流程
  {re: /看似|看起来|表面上|实则|其实|实际上|警惕|小心|陷阱|踩坑|避坑/, id: 'MG31-HighlightStrike'},                                   // 表象 vs 实质 / 风险警示
  {re: /还是|对比|相比|区别|分清|二选一|新旧|VS|vs/, id: 'MG42-VsSplit'},                                                                 // 两类对比
  {re: /主力|主流|主导|已成|成了|变成|转向|份额/, id: 'MG15-FoldOpen'},                                                                   // 结构转变（谁成了主角）
  {re: /价差|差价|降了|降价|涨了|贵了|便宜了|折扣|打折|让利/, id: 'S5-FlipCompare'},                                                       // 价格比较
  {re: /如果|假如|要是|一旦|否则|只会|就会|那就/, id: 'MG40-DecisionTree'},                                                               // 条件判断
  {re: /板块|片区|区域|城区|核心区|普涨|分化|回暖/, id: 'MG27-DistrictHighlight'},                                                         // 区域 / 板块分化
  {re: /换手|抛压|消化|流入|涌入|聚集|供需|去化/, id: 'S10-Converge'},                                                                     // 供需 / 汇聚
  {re: /远郊|郊区|三四线|县城|利弊|优缺点|两面|值不值|盲目/, id: 'MG39-ProsConsScale'},                                                     // 利弊权衡 / 城市层级
  {re: /标尺|标准|尺子|维度|衡量|参照|几个因素|三个方面/, id: 'S1-ThreeFactors'},                                                           // 衡量标准 / 维度
  {re: /负债|备用金|安全线|上限|红线|底线|占收入/, id: 'MG19-RingGauge'},                                                                   // 风险安全线 / 比例上限
  // 二、通用话题词（价格、首付月供、户型、楼层、交通、学区、配套、交易…）
  {re: /首付.*(差|不够)|首付三成/, id: 'PE01-DownPayment'}, {re: /公积金|组合贷/, id: 'MG23-DonutSplit'}, {re: /利率/, id: 'PE04-RateDial'},
  {re: /一年就是|月供.*一年/, id: 'PE03-MonthlyCalendar'}, {re: /占收入|安全线|收入占比/, id: 'MG19-RingGauge'}, {re: /利息|本息/, id: 'PE02-LoanInterest'},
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
/** 段落文案 → 命中的语义类别组件（第一条命中；plan-neg 用没见过的句子测通用性） */
export const lexOf = (para: string) => LEXICON.find((l) => l.re.test(para))?.id;
export const anchorOf = (p: Plan): Rect => ANCHOR[p.id] ?? p.focus[p.focus.length - 1].rect;
/** v6.0.2：hook = 首屏钩子（从文案摘的原文，≤12 字，见 script.ts）；outro = 署名后的软收尾卡（预告/悬念/回顾，不引导关注）；
 *  bgLuma = 本期背景素材实测亮度（tools/bg_luma.mjs 生成），收尾卡据此挑背景、算提亮；
 *  syn = 本期 MG 标签同义词（标签 → 文案原词），bgWhy = 场景匹配率不到 SCENE_MIN 时的说明 */
export type EpText = {/** v6.0.3 规则 26：关键词卡（镜号 → 词 / 素材 / 方向），这一镜换成 MG43-MediaToCard，见 kwcard.ts；不写 = 自动选位（autoplace.ts） */ kwCards?: Record<number, KwSpec>;
  /** v6.0.3 规则 27：标题放大（镜号 → 句号 / 标题 / 重点词），这一镜换成 S3-FocusZoom，见 titlezoom.ts；不写 = 自动选位 */ titleZooms?: Record<number, TzSpec>;
  /** 本期关键词卡过审素材（词 → src），由 tools/fetch_kwcard.mjs 生成 src/plan/ep/<期名>.kwmedia.ts；auto: false 关掉自动选位 */ kwMedia?: Record<string, {src: string}>; auto?: false;
  /** v6.0.3：手动指定过渡预设（镜号 → 预设），不写就按规则自动选 */ moves?: Record<number, MoveId>;
  /** v6.0.3：清晰航拍窗覆盖（镜号 → 窗口 / 定位点；看过素材后把定位点放到具体楼群上）；false = 本期不加（plan:check 21 会报数量不够） */ clear?: Record<number, {at?: number; len?: number; pins?: (Partial<Pin> & {x: number; y: number})[]}> | false;
  /** v6.0.3：本期看过清晰版、可做清晰窗的素材（tools/bg_luma.mjs 生成 CLEAR_OK） */ clearOk?: string[];
  bgLuma?: Record<string, number>; /** 收尾卡背景人工指定（自动挑的那条看过画面不合适时用，必须写原因；亮度仍按 19b 校验，提亮自动算） */ outroBg?: {bg: Theme; why: string}; hook?: {text: string; line: number; why?: string}; outro?: Outro & {dur?: number}; syn?: Record<string, string>; bgWhy?: string};
export type Script = {intro: IntroSpec; introPlan: Plan; paras: string[]} & EpText;
/** 收尾卡镜头：接在署名句之后，fade 衔接；上一镜多留 OUTRO.fade 帧给淡化（不压最后一句台词） */
export const outroShot = (o: Outro & {dur?: number}): Shot => ({plan: mkOutro(o.dur), dur: outroLen(o.dur), props: {kind: o.kind, text: o.text, dur: outroLen(o.dur)}, inTrans: {kind: 'fade', len: OUTRO.fade}});
/** 编排器补齐：没写 hook/outro 时用自动摘取（plan:check 仍要求口播期显式写进计划） */
export const hookOf = (sc: {hook?: EpText['hook']}, lines: string[], onScreen: number[]) => sc.hook ?? (() => { const c = pickHook(lines, onScreen); return c ? {text: c.text, line: c.line} : undefined; })();
export const outroOf = (sc: {outro?: EpText['outro']}, lines: string[]): EpText['outro'] => sc.outro ?? pickOutro(lines);
export type Composed = {name: string; shots: Shot[]; moves?: Record<number, MoveId>; log: {para: string; id: string; rel: Rel; trans?: TransKind; bg?: string}[]; intro: IntroSpec; hook?: EpText['hook']; outro?: EpText['outro']; bgMatch: BgMatch[]; textLines: string[]; bgLuma?: Record<string, number>; outroBg?: EpText['outroBg']; hookOn: number[]; planned: {hook: boolean; outro: boolean}};
export const relOf = (text: string): Rel => REL_RULES.find((r) => r.re.test(text))?.rel ?? 'next';
const lineFrames = (t: string) => 18 + [...t].length * 4;

/** v6.0.3 运镜编排：每个衔接按「转场类型（文案关系词）× 上下镜组件类型」选过渡预设，相邻不重复；每镜按组件类型选整镜运镜，相邻不重复。
 *  over = 本期计划手动指定的过渡预设（镜号 → 预设），plan:check 22 仍要校验类型匹配、相邻不重复、速度连续。 */
const CAT_OF = Object.fromEntries([...META, ...META_PE].map((m) => [m.id, m.cat as string]));
export const typeOf = (s: Shot) => { const id = s.comp ?? s.plan.id; return compType(id, CAT_OF[id]); };
export const transSlots = (shots: Shot[]) => shots.slice(1).map((s, k) => ({kind: s.inTrans!.kind, from: typeOf(shots[k]), to: typeOf(s)}));
export const assignMoves = (shots: Shot[], over?: Record<number, MoveId>) => {
  const mv = pickMoves(transSlots(shots), shots.slice(1).map((_, k) => over?.[k + 1]));
  let prevSM: ShotMoveId | undefined;
  shots.forEach((s, i) => {
    if (i) s.move = mv[i - 1];
    const sm = pickShotMove(typeOf(s), prevSM); s.shotMove = sm; if (sm) prevSM = sm;
  });
  return shots;
};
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
  const bgMatch = assignBgs(name, shots, [sc.intro.hook + sc.intro.title, ...sc.paras], shots.map((s) => (s.subs ?? []).flatMap((x) => x.kw ?? [])), !!outro, sc.bgLuma, sc.outroBg);
  bgMatch.slice(1, 1 + sc.paras.length).forEach((m, i) => { log[i].bg = shots[i + 1].bg; });
  assignMoves(shots, sc.moves);
  return {name, shots, log, moves: sc.moves, intro, hook, outro, bgMatch, bgLuma: sc.bgLuma, outroBg: sc.outroBg, textLines: allLines, hookOn: [0], planned: {hook: !!sc.hook, outro: !!sc.outro}};
};
/** v6.0.2 背景分配：片头/收尾卡 = 城市航拍；正片每段先按本段 kw、再按全文映射到具体房产场景（SCENE_MAP），再补组件默认主题，最后城市航拍兜底 */
const assignBgs = (name: string, shots: Shot[], texts: string[], kws: string[][], hasOutro: boolean, luma?: Record<string, number>, outroBg?: EpText["outroBg"]): BgMatch[] => {
  const city = (t: string) => ({bg: [...bgCandidates(t).filter((x) => CITY.includes(x)), 'cbd' as Theme, 'skyline' as Theme], m: {by: 'fallback' as const, reason: '片头 / 收尾卡固定用城市航拍'}});
  const cands = shots.map((s, i) => {
    if (i === 0) return [city(texts[0])];
    if (hasOutro && i === shots.length - 1) return [{bg: ['skyline', 'river', 'cbd', 'estate'] as Theme[], m: {by: 'fallback' as const, reason: '片头 / 收尾卡固定用城市航拍'}}];
    const d = COMP_BG[s.plan.id], c = sceneCands(kws[i] ?? [], texts[i] ?? '');
    return d ? [...c, {bg: [d], m: {by: 'fallback' as const, reason: `本段没有可用的场景词，用组件默认主题（${d}）`}}] : c;
  });
  const out = pickScenes(cands);
  // 收尾卡背景（v6.0.2 t186u）：有本期实测亮度时，在已下载的航拍里挑「达到 正片成片中位 × OUTRO_LOOK.target 所需亮度倍数最接近 1」的一条，再算出倍数
  if (hasOutro && luma) {
    const n = out.length - 1, used: Record<string, number> = {}; out.slice(0, n).forEach((x) => { used[x.bg] = (used[x.bg] ?? 0) + 1; });
    const body = out.slice(1, n).map((x) => luma[x.bg] != null ? estLuma(luma[x.bg], BG_TAGS[x.bg].dim) : null).filter((v): v is number => v != null).sort((a, b) => a - b);
    const target = body.length ? body[Math.floor(body.length / 2)] : 0;
    const need = (t: Theme) => OUTRO_LOOK.target / outroRatio(luma[t], BG_TAGS[t].dim, 1, target);
    const pool = (Object.keys(luma) as Theme[]).filter((t) => BG_TAGS[t]?.kind === 'aerial' && t !== out[n - 1].bg && (used[t] ?? 0) < BG_MAX_USE);
    const best = target ? pool.sort((a, b) => Math.abs(Math.log(need(a))) - Math.abs(Math.log(need(b))))[0] : undefined;
    if (outroBg && luma[outroBg.bg] != null) out[n] = {bg: outroBg.bg, m: {by: 'fallback', reason: `收尾卡：本期指定（${outroBg.why}）`}};
    else if (best) out[n] = {bg: best, m: {by: 'fallback', reason: `收尾卡：本期航拍里最容易调到正片亮度 ×${OUTRO_LOOK.target} 的一条（正片背景估算中位 ${target.toFixed(0)}）`}};
    const t = out[n].bg, lift = luma[t] != null && target ? Math.min(OUTRO_LOOK.liftRange[1], Math.max(OUTRO_LOOK.liftRange[0], need(t))) : OUTRO_LOOK.lift;
    shots[n].props = {...shots[n].props, lift: +lift.toFixed(2)};
  }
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
export type TimedLine = {from: number; to: number; text: string; starts?: number[]; cf?: number[]; kw?: string[]; hideTo?: number};  // hideTo：规则 27 标题放大整行可见期间这句字幕让位到该帧  // cf：逐字帧（去标点后每个字的起始帧，只给音效对齐用）；kw：本句重点词（必填，1–2 个，见 subkeys.ts KW_RULE）
/** beats：组内关键动作对齐台词——组件第 at 帧要落在第 line 行（第 phrase 个短语）的起点；动作早了就在动作前定格等台词，动作晚了就多裁进场（保留 ≥24 帧铺垫） */
export type Beat = {at: number; line: number; phrase?: number};
/** cues：组件内「随台词点亮」——props.cues = 行号（或 [行号, 短语号]）列表，编排器换算成组件自己的帧 props.cueAt（已扣掉进场裁剪和定格）
 *  badges：四段式文案的统一编号角标（如 1/4 新房）——键 = 组号 */
export type TimedScript = {intro: IntroSpec; introPlan?: Plan; lines: TimedLine[]; groups: number[][]; total: number; audio: string; props?: Record<number, Record<string, unknown>>; beats?: Record<number, Beat>;
  badges?: Record<number, {n: number; of: number; cn: string}>; sfxPeaks?: Record<string, number>} & EpText;
/** total = 音频帧数；filmTotal = 成片帧数（音频 + 收尾卡） */
export type TimedComposed = Composed & {subs: TimedLine[]; total: number; filmTotal: number; audio: string; groups: number[][]; intro: IntroSpec; sfx: SfxEvent[]; sfxDropped: SfxEvent[]; auto?: AutoPick[]; sfxPeaks?: Record<string, number>; bgLuma?: Record<string, number>; syn?: Record<string, string>; bgWhy?: string};
/** 片头钩子期间（0–hookEnd 帧）屏幕上出现过的字幕行号 */
export const hookScreenLines = (lines: {from: number; to: number}[]) => lines.map((l, k) => (l.from < hookEnd() && l.to > 0 ? k : -1)).filter((k) => k >= 0);
const composeOnce = (name: string, sc: TimedScript): TimedComposed => {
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
  const hides: Record<number, number> = {};
  paras.forEach((para, i) => {
    const rel = rels[i], kind = kinds[i], len = lens[i];
    let plan: Plan, comp: string | undefined, props: Record<string, unknown> | undefined;
    const kc = sc.kwCards?.[i + 1], tz = kc ? undefined : sc.titleZooms?.[i + 1];
    if (rel === 'summary') {
      const body = para.replace(/^[^：:，,]*[：:，,]/, ''), words = body.split(/[，, /]+/).map((w) => w.trim()).filter(Boolean).slice(0, 2);
      plan = {...MG33R, id: `${name}-结论`}; comp = 'MG33-QuoteCard'; props = {words};
    } else {
      const hit = LEXICON.find((l) => l.re.test(para) && !used.has(l.id));
      if (!hit) throw new Error(`「${para}」没匹配到组件`);
      used.add(hit.id); plan = byId[hit.id];
      if (kc) plan = byId[KWCARD_ID]; else if (tz) plan = byId[TZ_ID];  // 规则 26 / 27：这一镜换成关键词卡 / 标题放大（照常占用词典命中，后面各镜的选择不变；原组件的 props / beats 不再用）
    }
    const own = kc || tz ? undefined : sc.props?.[i + 1]; if (own) props = {...props, ...own};
    let trim = rel === 'summary' ? 10 : TRIM[plan.id] ?? 12; const a = prev.anchor as Rect;
    const at = kind === 'pan' ? undefined : kind === 'expand' ? a : {x: a.x + (a.w ?? 0) / 2, y: a.y + (a.h ?? 0) / 2};
    const bt = kc || tz ? undefined : sc.beats?.[i + 1], ln = bt && sc.lines[bt.line];
    let wait = ln ? ln.from + (ln.starts?.[bt.phrase ?? 0] ?? 0) - (st[i + 1] + bt.at - trim) : 0;
    if (bt && wait < 0) { const skip = Math.min(-wait, Math.max(0, bt.at - 24 - trim)); trim += skip; wait = 0; } // 动作来得太晚：进场多裁几帧（保留 ≥24 帧铺垫）
    const hold = bt && wait > 0 ? {at: Math.max(0, bt.at - trim - 4), len: Math.round(wait)} : undefined;
    if (props?.cues) {
      const toComp = (abs: number) => { const lf = abs - st[i + 1]; return (hold && lf >= hold.at ? Math.max(hold.at, lf - hold.len) : lf) + trim; };
      const {cues, ...rest} = props as {cues: (number | [number, number])[]};
      props = {...rest, cueAt: cues.map((c) => { const [k, ph] = Array.isArray(c) ? c : [c, 0]; const l = sc.lines[k]; return Math.round(toComp(l.from + (l.starts?.[ph] ?? 0))); })};
    }
    const visFrom = st[i + 1] + len / 2;
    if (kc) {  // 落定帧 = 关键词念完 + lag（不写 lag 时至少留够全屏画面 pre 帧，lag 不超过 lagMax），换算成组件帧；cueAt = 音效动作帧
      const dir = kc.dir ?? 'collapse', g = sc.groups[i + 1], ends = g.map((k) => kwEndFrame(sc.lines[k], kc.word)).filter((v): v is number => v != null);
      const e0 = ends[0] ?? sc.lines[g[0]].from + 60, landEp = kc.lag != null ? e0 + kc.lag : Math.min(e0 + KWCARD.lagMax, Math.max(e0 + KWCARD.lag, Math.ceil(visFrom + KWCARD.pre + KWCARD.dur)));
      const land = Math.round(landEp - st[i + 1] + trim);
      props = {word: kc.word, src: kc.src, kind: kindOf(kc.src), dir, land, cueAt: kwCues(land, dir), ...(dir === 'expand' ? {cueCats: KWCARD.sfx.expand} : {})};
    }
    if (tz) {  // 落定帧 = 重点词念完 + lag（至少留够整行停留），这句字幕让位到落定帧
      const l = sc.lines[tz.line], e0 = kwEndFrame(l, tz.key) ?? l.to;
      const landEp = tz.lag != null ? e0 + tz.lag : Math.min(e0 + TZ.lagMax, Math.max(e0 + TZ.lag, Math.ceil(visFrom + TZ.pre - 12 + TZ.dur))), land = Math.round(landEp - st[i + 1] + trim);
      props = {title: tz.title, keyWord: tz.key, land, cueAt: tzCues(land), ...(tz.back ? {back: true} : {})}; hides[tz.line] = Math.round(landEp);
    }
    const badge = sc.badges?.[i + 1];
    shots.push({plan, trim, comp, props, dur: en[i + 1] - st[i + 1], inTrans: {kind, len, at}, ...(hold ? {hold} : {}), ...(badge ? {badge} : {})});
    log.push({para, id: comp ? `${comp}（结论）` : plan.id, rel, trans: kind});
    prev = {anchor: anchorOf(plan)};
  });
  if (outro) shots.push(outroShot(outro));
  const kws = [[], ...sc.groups.slice(1).map((g) => g.flatMap((k) => sc.lines[k].kw ?? []))];
  const bgMatch = assignBgs(name, shots, [sc.intro.hook + sc.intro.title, ...paras], kws, !!outro, sc.bgLuma, sc.outroBg);
  paras.forEach((_, i) => { log[i].bg = shots[i + 1].bg; });
  const {events, dropped} = planSfx(shots, sc.lines, sc.sfxPeaks);
  // v6.0.3 运镜预设 + 清晰航拍窗（动作帧 = 音效时间轴上的全部动作帧，含被密度规则丢掉的）
  assignMoves(shots, sc.moves);
  { const stA: number[] = []; let t = 0; shots.forEach((s, i) => { if (i) t -= s.inTrans!.len; stA.push(t); t += s.dur ?? s.plan.duration - (s.trim ?? 0); });
    const acts = [...[...events, ...dropped].map((e) => e.anchor), ...glintEpFrames(shots, stA, (s) => (s as Shot).dur ?? (s as Shot).plan.duration - ((s as Shot).trim ?? 0))], q = shots.map((s, i) => (s.comp === 'MG33-QuoteCard' || typeOf(s) === 'map' || s.plan.id === KWCARD_ID || s.plan.id === TZ_ID ? i : -1)).filter((i) => i >= 0);
    const wins = sc.clear === false ? [] : planClear(shots, stA, acts, kws, stA[1], sc.total, q, sc.clearOk);
    wins.forEach((w, i) => { if (w) shots[i].clear = w; });
    if (sc.clear) for (const [k, o] of Object.entries(sc.clear)) { const i = +k, base = shots[i].clear ?? {at: 0, len: CLEAR.def, pins: []}; const lab = base.pins[0]?.label ?? (kws[i] ?? [])[0] ?? '';
      shots[i].clear = {at: o.at ?? base.at, len: o.len ?? base.len, pins: o.pins ? o.pins.map((p) => ({x: p.x, y: p.y, label: p.label ?? lab})) : base.pins} as ClearWin; } }
  return {name, shots, log, moves: sc.moves, textLines: texts, hookOn: hookScreenLines(sc.lines), planned: {hook: !!sc.hook, outro: !!sc.outro}, subs: sc.lines.map((l, k) => (hides[k] != null ? {...l, hideTo: hides[k]} : l)), total: sc.total, filmTotal: sc.total + (outro ? outroLen(outro.dur) : 0), audio: sc.audio, groups: sc.groups, intro, hook, outro, bgMatch,
    sfx: events, sfxDropped: dropped, sfxPeaks: sc.sfxPeaks, bgLuma: sc.bgLuma, outroBg: sc.outroBg, syn: sc.syn, bgWhy: sc.bgWhy};
};

/** 每镜在成片里的起点（与 Chain / plan:check 同一算法） */
export const epStarts = (shots: Shot[]) => { const st: number[] = []; let t = 0; shots.forEach((s, i) => { if (i) t -= s.inTrans!.len; st.push(t); t += s.dur ?? s.plan.duration - (s.trim ?? 0); }); return st; };
/** 口播期编排（v6.0.3 t192u）：本期没手写 kwCards / titleZooms 时自动选位——先按原组件排一遍拿到清晰窗 / 地图 / 结论卡位置，
 *  再按 autoplace.ts 选标题放大和关键词卡的镜，重排；复核时长（kwcard / titlezoom 的 pre / hold / lagMax）和进出运镜（同一镜进出两个衔接不同预设），不合格的那处降级回原组件。 */
export const composeTimed = (name: string, sc: TimedScript): TimedComposed => {
  if (sc.auto === false || sc.kwCards || sc.titleZooms) return composeOnce(name, sc);
  const base = composeOnce(name, sc), st = epStarts(base.shots);
  const block = base.shots.map((s, i) => (s.comp === 'MG33-QuoteCard' || typeOf(s) === 'map' || /^OUTRO/.test(s.plan.id) ? i : -1)).filter((i) => i >= 0);
  const clear = base.shots.map((s, i) => (s.clear ? i : -1)).filter((i) => i >= 0);
  const picks = planAuto({lines: sc.lines, groups: sc.groups, st, total: sc.total, block, clear, kwMedia: sc.kwMedia});
  for (let round = 0; round < 4; round++) {
    const on = picks.filter((p) => p.status === 'applied');
    const kwCards = Object.fromEntries(on.filter((p) => p.kind === 'kw').map((p) => [p.shot, {word: p.word, src: sc.kwMedia![p.word].src}]));
    const titleZooms = Object.fromEntries(on.filter((p) => p.kind === 'title').map((p) => { const l = sc.lines[p.line]; return [p.shot, {line: p.line, title: l.text.replace(/[，,、：:；;。！？!?]/g, ' ').replace(/\s+/g, ' ').trim(), key: p.word}]; }));
    const out = composeOnce(name, {...sc, kwCards, titleZooms}), s2 = epStarts(out.shots);
    let bad = false;
    for (const p of on) {
      const i = p.shot, s = out.shots[i], nx = out.shots[i + 1], land = (s.props?.land as number) - (s.trim ?? 0) + s2[i];
      const visFrom = s2[i] + s.inTrans!.len / 2, visTo = nx ? s2[i + 1] + nx.inTrans!.len / 2 : s2[i] + (s.dur ?? 0);
      const [pre, dur, hold] = p.kind === 'kw' ? [KWCARD.pre, KWCARD.dur, KWCARD.hold] : [TZ.pre - 12, TZ.dur, TZ.hold];
      const why = land - dur < visFrom + pre ? '这一镜太短：放大 / 收缩前停留不够' : land + hold > visTo ? '这一镜太短：落定后停留不够' : nx && s.move === nx.move ? `进出两个衔接都是 ${s.move}（运镜重复）` : out.shots[i].clear || out.shots[i - 1]?.clear || nx?.clear ? '重排后与清晰航拍窗同镜或相邻' : '';
      if (why) { p.status = 'fallback'; p.why = `${why} → 降级回原组件`; bad = true; }
    }
    if (!bad) return {...out, auto: picks};
  }
  return {...composeOnce(name, sc), auto: picks.map((p) => (p.status === 'applied' ? {...p, status: 'fallback' as const, why: '复核 4 轮仍有冲突 → 全部降级'} : p))};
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
