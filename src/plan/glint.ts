/** v6.0.3 重点卡扫光触发（老板 t190u：扫光改为卡片进入重点态时触发一次，不再固定 4s 一次；短镜头也必有一次）。纯数据 + 纯函数，plan:check 24 校验。
 *  - 每个带重点态的组件在 GOLD_FN 里登记「每张重点卡的重点态强度 gold(f)」和「可见度 vis(f)」，用的就是组件自己的分镜常量（单一数据源）；
 *    进入重点态的帧 = 第一次 gold ≥ .3 且可见度 ≥ .5 的帧（GLINT[组件][卡]），组件把它作为 Glass 的 glint 传进去。
 *  - Chain 给每镜提供「可见的组件帧窗口」（进转场中点之后 ～ 出转场中点之前）：触发帧 = max(进入重点态, 窗口起点 + pad)，
 *    长度 = min(GLINT_RULE.len, 窗口终点 − 触发帧)，不短于 minLen —— 组件被剪短时扫光提前到镜头开头 / 压缩长度，保证每镜可见一次。
 *  - 扫光不配音效（光效只做质感；不加密音效），所以没有峰值对齐问题。 */
import {track, prog, type Key} from '../lib/motion.ts';
import {CARD_V, S1_FLIP, S1_LIT, S5, S5_CARD, S5_FLIP, S6A, S6A_CARD, S6B, S6B_CARD, S7, S7_CARD, S7_K, S8} from './plans.ts';
import {FLIP_SEQ, FS, CALC, DRAWER, STACK, MG14, MG16, MG33} from './mg.ts';
import {FLOW} from './pe.ts';
import {TZ, TZ_ID} from './titlezoom.ts';
import {KWCARD, KWCARD_ID, cardBox} from './kwcard.ts';
export const GLINT_RULE = {len: 30, minLen: 18, pad: 4, thr: .3, vis: .5, scan: 600};
type Card = {gold: (f: number) => number; vis: (f: number) => number};
const one = () => 1;
const at = (k: Key[]) => (f: number) => track(f, k);
/** 组件 → 每张重点卡的 gold / 可见度（与组件里的表达式一致；改组件的重点态时同步改这里，plan:check 会对源码做一致性抽查） */
export const GOLD_FN: Record<string, Card[]> = {
  // 第 3 张卡先是问号面，翻到背面（S1_FLIP 过半）才看得见重点态
  'S1-ThreeFactors': S1_LIT.map((k, i) => ({gold: (f: number) => Math.max(0, (track(f, k) - .5) * 2), vis: i === 2 ? (f: number) => (prog(f, S1_FLIP.from, S1_FLIP.dur, 'pan') >= .5 ? 1 : 0) : one})),
  'S5-FlipCompare': [{gold: (f) => (prog(f, S5_FLIP.from, S5_FLIP.dur, 'pan') >= .5 ? 1 : 0), vis: at(S5.opacity.card)}],
  'S6a-ThroughCard': [{gold: (f) => 1 - prog(f, 36, 26, 'push'), vis: at(S6A.opacity.card)}],
  'S6b-CardToGrid': [{gold: (f) => 1 - .35 * prog(f, 30, 26, 'push'), vis: one}],
  'S7-Carousel': [0, 1, 2, 3].map((i) => ({gold: (f: number) => Math.max(0, 1 - Math.abs(i - track(f, S7_K)) * 2), vis: at(S7.opacity.enter)})),
  'S8-Timeline3D': [{gold: one, vis: at(S8.opacity[`card3`])}],
  'MG12-FlipSequence': FLIP_SEQ.steps.map((st) => ({gold: (f: number) => prog(f, st.at + st.dur, 10, 'soft'), vis: one})),
  'MG13-CardStack': [{gold: (f) => prog(f, 100, 14, 'soft'), vis: one}],
  'MG14-Drawer': [{gold: () => .7, vis: at(MG14.opacity.card)}],
  'MG16-CardSplit': [{gold: one, vis: at(MG16.opacity.card)}],
  'MG20-MortgageCalc': [{gold: (f) => (prog(f, CALC.flip, 20, 'pan') >= .5 ? 1 : 0), vis: one}],
  'MG33-QuoteCard': [{gold: (f) => prog(f, 30, 30, 'soft'), vis: at(MG33.opacity.card)}],
  'PE21-TransactionFlow': [{gold: (f) => prog(f, FLOW.at + 5 * FLOW.step - 4, 12, 'soft'), vis: one}],
};
/** v6.0.3 扫光分级（老板 t196u：扫光不用个个卡片都带，只有大卡片带）。按组件的卡片尺寸 / 角色登记，不按某期内容写：
 *  - glint:'major' = 单张主卡（一镜只有这一张重点卡）且卡片 ≥ GLINT_MAJOR.w × GLINT_MAJOR.h：结论金句卡、对比 / 价差主卡、抽屉主卡、标题放大落定、关键词卡；
 *  - glint:'minor' = 三连卡、轮播 / 列表小卡、宫格 / 叠卡、时间轴节点、流程节点、计算结果小格、转场道具卡——一律不扫（描边流光 / 外缘辉光照旧）；
 *  - own:true = 组件自己画扫光（不走 Glass 的 glint），落定帧 = props.land。
 *  plan:check 24：tier 必须和尺寸 / 张数推出来的一致；只有 major 能出 glint（源码里小卡传 glint 即报错）；每个登记了重点态的组件都要分级。 */
export const GLINT_MAJOR = {w: 600, h: 260, cards: 1};
export type GlintTier = {glint: 'major' | 'minor'; w: number; h: number; cards: number; role: string; own?: boolean};
export const GLINT_TIER: Record<string, GlintTier> = {
  'S1-ThreeFactors': {glint: 'minor', w: CARD_V.w, h: CARD_V.h, cards: 3, role: '三连卡'},
  'S5-FlipCompare': {glint: 'major', w: S5_CARD.w, h: S5_CARD.h, cards: 1, role: '对比 / 价差主卡（翻面）'},
  'S6a-ThroughCard': {glint: 'minor', w: S6A_CARD.w, h: S6A_CARD.h, cards: 1, role: '穿越转场卡（转场道具，镜头穿过去）'},
  'S6b-CardToGrid': {glint: 'minor', w: S6B_CARD.w, h: S6B_CARD.h, cards: 6, role: '宫格小卡'},
  'S7-Carousel': {glint: 'minor', w: S7_CARD.w, h: S7_CARD.h, cards: 4, role: '轮播列表卡'},
  'S8-Timeline3D': {glint: 'minor', w: 460, h: 320, cards: 4, role: '时间轴节点卡（S8Timeline3D CW × CH）'},
  'MG12-FlipSequence': {glint: 'minor', w: FS.w, h: FS.h, cards: FLIP_SEQ.steps.length, role: '翻牌序列小卡'},
  'MG13-CardStack': {glint: 'minor', w: STACK.w, h: STACK.h, cards: STACK.slots.length, role: '叠卡 / 发牌小卡'},
  'MG14-Drawer': {glint: 'major', w: DRAWER.w, h: DRAWER.h, cards: 1, role: '抽屉主卡'},
  'MG16-CardSplit': {glint: 'minor', w: 520, h: 340, cards: 1, role: '拆分前母卡（随即拆成小卡）'},
  'MG20-MortgageCalc': {glint: 'minor', w: CALC.rw, h: CALC.h, cards: 1, role: '计算结果小格'},
  'MG33-QuoteCard': {glint: 'major', w: 1200, h: 380, cards: 1, role: '结论金句卡'},
  'PE21-TransactionFlow': {glint: 'minor', w: 220, h: 160, cards: 6, role: '流程节点小卡'},
  [TZ_ID]: {glint: 'major', w: TZ.keyW, h: Math.round(TZ.cell * 1.2 * TZ.sMax), cards: 1, role: '标题放大落定（重点词）', own: true},
  [KWCARD_ID]: {glint: 'major', w: cardBox('关键').w, h: KWCARD.h, cards: 1, role: '关键词卡（最短两字时的卡宽）', own: true},
};
/** 尺寸 / 张数推出来的分级（plan:check 拿它和登记的 glint 比） */
export const tierOf = (t: Pick<GlintTier, 'w' | 'h' | 'cards'>): GlintTier['glint'] => (t.cards <= GLINT_MAJOR.cards && t.w >= GLINT_MAJOR.w && t.h >= GLINT_MAJOR.h ? 'major' : 'minor');
/** 图片框周期扫光也只给大图（≥ 大卡尺寸）；小缩略图不扫 */
export const bigFrame = (w: number, h: number) => w >= GLINT_MAJOR.w && h >= GLINT_MAJOR.h;
export const isMajor = (id: string) => GLINT_TIER[id]?.glint === 'major';
/** 进入重点态的组件帧：第一次 gold ≥ thr 且可见 */
export const onsetOf = (c: Card) => { for (let f = 0; f <= GLINT_RULE.scan; f++) if (c.gold(f) >= GLINT_RULE.thr && c.vis(f) >= GLINT_RULE.vis) return f; return -1; };
/** 每张重点卡进入重点态的帧（所有登记组件都算，plan:check 用） */
export const ONSET: Record<string, number[]> = Object.fromEntries(Object.entries(GOLD_FN).map(([id, cs]) => [id, cs.map(onsetOf)]));
/** 扫光触发帧：只给 major（大卡）——小卡在这里查不到，组件也不许传 glint */
export const GLINT: Record<string, number[]> = Object.fromEntries(Object.entries(ONSET).filter(([id]) => isMajor(id)));
/** 一镜里组件帧的可见窗口 [first, last]（first/last 都是组件帧） */
export const glintWindow = (trim: number, dur: number, holdLen: number, inLen: number, outLen: number) => ({first: trim + Math.ceil(inLen / 2), last: trim + dur - holdLen - Math.ceil(outLen / 2)});
/** 触发帧和长度（Glass 渲染用）：触发 = max(进入重点态, 窗口起点 + pad)，长度 = min(len, 窗口终点 − 触发)，不短于 minLen */
export const glintAt = (onset: number, win: {first: number; last: number} = {first: 0, last: Infinity}) => {
  const a = Math.max(onset, win.first + GLINT_RULE.pad); return {at: a, len: Math.max(GLINT_RULE.minLen, Math.min(GLINT_RULE.len, win.last - a))};
};
/** plan:check 用：这张卡在本镜可见窗口里是否进过重点态；进过就必须有一次完整（≥minLen）且发生在重点态里的扫光 */
export const glintCheck = (c: Card, onset: number, win: {first: number; last: number}) => {
  let seen = -1; for (let f = Math.max(0, win.first); f <= win.last; f++) if (c.gold(f) >= GLINT_RULE.thr && c.vis(f) >= GLINT_RULE.vis) { seen = f; break; }
  if (seen < 0) return {need: false} as const;
  const g = glintAt(onset, win), fits = g.at + GLINT_RULE.minLen <= win.last, lit = c.gold(g.at) >= GLINT_RULE.thr;
  return {need: true, ok: onset >= 0 && fits && lit, at: g.at, len: g.len, seen} as const;
};
/** 一期里所有扫光占用的成片帧（每 6 帧取一个点，给清晰航拍窗当「动作帧」避开：扫光要在 MG 清楚的时候发生） */
type GShot = {comp?: string; plan: {id: string}; trim?: number; hold?: {at: number; len: number}; inTrans?: {len: number}};
export const glintEpFrames = (shots: GShot[], st: number[], lenOf: (s: GShot) => number) => {
  const out: number[] = [];
  shots.forEach((s, i) => { const id = s.comp ?? s.plan.id, cs = GOLD_FN[id]; if (!cs || !GLINT[id]) return; const trim = s.trim ?? 0;
    const win = glintWindow(trim, lenOf(s), s.hold?.len ?? 0, s.inTrans?.len ?? 0, shots[i + 1]?.inTrans?.len ?? 0);
    cs.forEach((c, k) => { const r = glintCheck(c, GLINT[id][k], win); if (!r.need || !r.ok) return;
      for (let d = 0; d <= r.len; d += 6) { let ef = st[i] + (r.at + d - trim); if (s.hold && r.at + d - trim >= s.hold.at) ef += s.hold.len; out.push(ef); } }); });
  return out;
};
