/** v6.0.3 运镜预设库（老板 t188u：运镜更丰富、更丝滑，重点是运镜的丝滑感和空间关系变化）。纯数据 / 纯函数：Chain 渲染、plan:check、plan:neg 共用同一份公式。
 *
 * 一、镜头之间的过渡预设（MOVES）：转场「类型」仍由文案关系词决定（expand / cross / gather / pan / fade，第四节语法不变），
 *    预设只决定这一类转场「怎么动」。每个预设把上一镜（out）和下一镜（in）放在同一条进度 p(t) 上：
 *      p = SMOOTH(t)，t = 过渡内第几帧 / 过渡长度；统一缓动 SMOOTH = easeInOutCubic（两端速度 0，中点最快，中点 = 画面交接帧 = 音效峰值帧）。
 *    缩放类预设用 s = exp(±K·p) —— 对数缩放速度 K·p'(t) 在上下两镜完全一样，交接帧没有速度跳变；横移类用同一个 D·p'(t)。
 *    分层：world（MG 世界层 + HUD）、bg（背景视频，视差系数 BG_PAR）、dust（前景微光粒子，视差系数 DUST_PAR）→ 前中后三层不同速度 = 空间纵深。
 *    景深：Z 轴推拉时离开焦平面的一层按速度加虚化（DOF_MAX），交接帧附近加极轻的运动模糊（MBLUR_MAX）。
 * 二、镜头内的整镜运镜（SHOT_MOVES）：在组件自己的摄像机之上再叠一层很轻的单向运镜（推近 / 横移 / 轻旋 / 透视回正），
 *    全镜一条 SMOOTH 曲线、单向不回退，幅度有上限；相邻两镜不得重复同一种。
 * 三、选择规则（pickMoves）：按「上一镜组件类型 → 下一镜组件类型」自动选，相邻转场不重复；本期计划可用 moves 覆盖（plan:check 22 校验）。 */
import type {Shot, Trans, TransKind} from './reel.ts';
import {camAt, camTracks} from '../lib/motion.ts';

export const SMOOTH = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const CAM_EASE = 'smooth' as const;
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a: number, b: number, t: number) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };

/** 屏幕坐标矩形（上一镜锚点 / 下一镜焦点） */
export type SR = {x: number; y: number; w: number; h: number};
/** 一层的变换：先绕 o 缩放 / 旋转，再平移 (x, y)；blur 像素；op 透明度 */
export type Layer = {o: {x: number; y: number}; s: number; x: number; y: number; rz: number; ry: number; blur: number; op: number; clip?: string};
export type Fx = {world: Layer; bg: Layer; dust: {x: number; y: number; s: number}; outerOp: number};

/** 过渡预设参数上限（plan:check 22 读同一份） */
export const MOVE_RULE = {len: [14, 24] as [number, number], K: [.35, 1.05] as [number, number], panD: 1152, BG_PAR: .12, DUST_PAR: 1.5, DOF_MAX: 9, MBLUR_MAX: 2.5,
  /** 交接帧两侧速度比（慢 / 快）下限：≥ .8 视为速度连续 */ vRatioMin: .8,
  /** 每帧最大变化：对数缩放 / 横移像素 / 透明度（防跳变） */ maxStep: {lnS: .2, x: 200, op: .4, ry: 2.4}};
export type MoveId = 'zoom.match' | 'push.pull' | 'z.dolly' | 'gather.converge' | 'pan.parallax' | 'pan.swing' | 'fade.soft';
export const MOVES: Record<MoveId, {kinds: TransKind[]; cn: string; use: string; ease: typeof CAM_EASE; channel: 'zoom' | 'pan' | 'none'}> = {
  'zoom.match': {kinds: ['expand'], cn: '缩放匹配', use: '总→分：推进上一镜关键元素，下一镜从这个元素的框里长满全屏（连续推近）', ease: CAM_EASE, channel: 'zoom'},
  'push.pull': {kinds: ['expand', 'cross'], cn: '推入拉出', use: '文字卡 → 图片卡：推进上一镜卡片，穿过卡面后从下一镜图片卡里拉出', ease: CAM_EASE, channel: 'zoom'},
  'z.dolly': {kinds: ['cross'], cn: 'Z 轴纵深推拉', use: '转折 / 默认：上一镜冲过镜头并失焦，下一镜从远处由虚变实推到焦平面', ease: CAM_EASE, channel: 'zoom'},
  'gather.converge': {kinds: ['gather'], cn: '聚合长出', use: '分→总：上一镜收拢到焦点，结论从同一点长出', ease: CAM_EASE, channel: 'zoom'},
  'pan.parallax': {kinds: ['pan'], cn: '横移视差', use: '并列：前景粒子、MG、背景三层不同速度横移', ease: CAM_EASE, channel: 'pan'},
  'pan.swing': {kinds: ['pan'], cn: '横移透视', use: '并列：横移 + 绕 Y 轴轻转（像镜头摇过去），背景视差', ease: CAM_EASE, channel: 'pan'},
  'fade.soft': {kinds: ['fade'], cn: '柔和淡入', use: '只给收尾卡', ease: CAM_EASE, channel: 'none'},
};
const fillK = (r?: SR) => { if (!r || !r.w || !r.h) return 1; return cl(Math.log(Math.min(1920 / r.w, 1080 / r.h) * .92), MOVE_RULE.K[0], MOVE_RULE.K[1]); };
export const moveK = (id: MoveId, a?: SR, b?: SR) => id === 'z.dolly' ? .9 : id === 'gather.converge' ? 1.0 : id === 'push.pull' ? cl((fillK(a) + fillK(b)) / 2, MOVE_RULE.K[0], MOVE_RULE.K[1]) : fillK(a);
const L0 = (): Layer => ({o: {x: 960, y: 540}, s: 1, x: 0, y: 0, rz: 0, ry: 0, blur: 0, op: 1});
const ctr = (r?: SR) => (r ? {x: r.x + r.w / 2, y: r.y + r.h / 2} : {x: 960, y: 540});
/** 进度导数（数值）：运动模糊按速度给 */
const dp = (t: number) => (SMOOTH(Math.min(1, t + .01)) - SMOOTH(Math.max(0, t - .01))) / .02;
/** 过渡里一镜的分层变换。side='out' 是上一镜（交出画面），'in' 是下一镜；t∈[0,1]；a = 上一镜锚点（屏幕），b = 下一镜开场焦点（屏幕） */
export const moveFx = (id: MoveId, side: 'out' | 'in', t: number, a?: SR, b?: SR): Fx => {
  const p = SMOOTH(t), K = moveK(id, a, b), w = L0(), bg = L0(), dust = {x: 0, y: 0, s: 1};
  let outerOp = 1; const mb = MOVE_RULE.MBLUR_MAX * cl(dp(t) / 1.5 - .4) ;  // 只在中段速度最快时有极轻运动模糊
  const A = ctr(a), B = ctr(b);
  if (id === 'fade.soft') { if (side === 'in') outerOp = p; return {world: w, bg, dust, outerOp}; }
  if (id === 'pan.parallax' || id === 'pan.swing') {
    const D = MOVE_RULE.panD, x = side === 'out' ? -D * p : D * (1 - p);
    w.x = x; bg.x = x * MOVE_RULE.BG_PAR; bg.s = 1 + .1 * (side === 'out' ? p : 1 - p); dust.x = x * MOVE_RULE.DUST_PAR;
    if (id === 'pan.swing') { w.ry = side === 'out' ? -14 * p : 14 * (1 - p); w.o = {x: side === 'out' ? 0 : 1920, y: 540}; }
    w.blur = mb;
    if (side === 'in') outerOp = sstep(0, .55, t);
    return {world: w, bg, dust, outerOp};
  }
  if (id === 'zoom.match') {
    if (side === 'out') { w.o = A; w.s = Math.exp(K * p); const k = (w.s - 1) / (Math.exp(K) - 1); w.x = (960 - A.x) * k; w.y = (540 - A.y) * k; bg.s = Math.exp(.06 * K * p); w.blur = mb; }
    else { w.s = Math.exp(-K * (1 - p)); const k = 1 - (w.s - Math.exp(-K)) / (1 - Math.exp(-K)); w.x = (A.x - 960) * k; w.y = (A.y - 540) * k; w.blur = mb;
      const r = 26 * (1 - p); w.clip = p < 1 ? `inset(0px round ${r / Math.max(.2, w.s)}px)` : undefined; bg.s = Math.exp(-.06 * K * (1 - p)) * 1.0; outerOp = sstep(.04, .34, t); }
    dust.s = side === 'out' ? Math.exp(1.5 * K * p) : Math.exp(-1.5 * K * (1 - p));
    return {world: w, bg, dust, outerOp};
  }
  if (id === 'push.pull') {
    if (side === 'out') { w.o = A; w.s = Math.exp(K * p); const k = (w.s - 1) / (Math.exp(K) - 1); w.x = (960 - A.x) * k; w.y = (540 - A.y) * k; bg.s = Math.exp(.06 * K * p); }
    else { w.o = B; w.s = Math.exp(K * (1 - p)); const k = (w.s - 1) / (Math.exp(K) - 1); w.x = (960 - B.x) * k; w.y = (540 - B.y) * k; bg.s = Math.exp(.06 * K * (1 - p)); outerOp = sstep(.42, .66, t); }
    w.blur = mb * 1.2; dust.s = Math.exp(1.5 * K * (side === 'out' ? p : 1 - p));
    return {world: w, bg, dust, outerOp};
  }
  if (id === 'z.dolly') {
    if (side === 'out') { w.o = A; w.s = Math.exp(K * p); w.blur = Math.max(mb, MOVE_RULE.DOF_MAX * p * p); bg.s = Math.exp(.06 * K * p); w.op = 1 - sstep(.55, .95, t); }
    else { w.o = B; w.s = Math.exp(-K * (1 - p)); w.blur = Math.max(mb, MOVE_RULE.DOF_MAX * (1 - p) * (1 - p)); bg.s = Math.exp(-.06 * K * (1 - p)) * 1.0; outerOp = sstep(.2, .6, t); }
    dust.s = Math.exp(1.5 * K * (side === 'out' ? p : -(1 - p)));
    return {world: w, bg, dust, outerOp};
  }
  // gather.converge：上一镜收拢到焦点（缩小），下一镜从同一点长出（放大）；|对数速度| 连续
  if (side === 'out') { w.o = A; w.s = Math.exp(-K * p); w.op = 1 - sstep(.5, .9, t); bg.s = Math.exp(-.03 * K * p) * 1.0; }
  else { w.o = A; w.s = Math.exp(-K * (1 - p)); w.clip = `circle(${Math.round(2300 * sstep(0, .8, t))}px at ${A.x}px ${A.y}px)`; outerOp = sstep(.15, .5, t); }
  w.blur = mb; dust.s = Math.exp((side === 'out' ? -1 : 1) * 1.5 * K * (side === 'out' ? p : -(1 - p)));
  return {world: w, bg, dust, outerOp};
};
/** 层变换 → CSS（屏幕坐标，和 Stage 世界层同一套 1920×1080 坐标） */
export const layerCss = (l: Layer) => {
  const tf = `translate(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px) translate(${l.o.x}px, ${l.o.y}px)${l.ry ? ` perspective(2200px) rotateY(${l.ry.toFixed(3)}deg)` : ''}${l.rz ? ` rotate(${l.rz.toFixed(3)}deg)` : ''} scale(${l.s.toFixed(5)}) translate(${-l.o.x}px, ${-l.o.y}px)`;
  return {transform: tf, filter: l.blur > .05 ? `blur(${l.blur.toFixed(2)}px)` : undefined, opacity: l.op, clipPath: l.clip};
};

/** 组件画面类型（选预设用）：text 文字 / 清单卡，photo 带图片卡，map 地图，data 数字 / 图表，space 3D 空间，quote 结论卡 */
export type CompType = 'text' | 'photo' | 'map' | 'data' | 'space' | 'quote' | 'intro' | 'outro';
/** 带图片卡的组件（tools/photo_scan.mjs 扫源码：组件或其子组件里有宽 ≥160 的 <Pic> / <Photo>；plan:check 22 核对这份名单和扫描结果一致） */
export const PHOTO_COMPS = ['MG12-FlipSequence', 'MG13-CardStack', 'MG14-Drawer', 'MG15-FoldOpen', 'MG16-CardSplit', 'MG17-ImageNumber', 'MG19-RingGauge', 'MG20-MortgageCalc', 'MG21-PriceTrend', 'MG22-TaxBreakdown', 'MG23-DonutSplit', 'MG32-TagPop', 'MG34-LightSweep', 'MG35-MaskWipe', 'MG36-IrisReveal', 'MG37-SplitSlide', 'MG41-FloorSection', 'MG42-VsSplit', 'PE01-DownPayment', 'PE06-UsableArea', 'PE07-SchoolLink', 'PE08-PropertyMgmt', 'PE10-SunWind', 'PE12-ViewScape', 'PE16-FlowPath', 'PE20-UnitVsTotal', 'S1-ThreeFactors', 'S4-DataCard', 'S6b-CardToGrid', 'S7-Carousel', 'S8-Timeline3D', 'S9-DrillDown'];
/** 全屏视频 / 图片类（规则 26 关键词卡：画面本身就是图片卡，按 photo 选运镜） */
export const MEDIA_COMPS = ['MG43-MediaToCard'];
export const SPACE_COMPS = ['S8-Timeline3D', 'MG41-FloorSection', 'PE09-BuildingSpacing'];
export const compType = (id: string, cat?: string): CompType => {
  if (/^INTRO/.test(id)) return 'intro';
  if (/^OUTRO/.test(id)) return 'outro';
  if (/^MG33|结论$/.test(id)) return 'quote';
  if (SPACE_COMPS.includes(id)) return 'space';
  if (cat === '地图' || /^MG2[5-9]-|^MG30-|^S2-|^PE05|^PE11|^PE23/.test(id)) return 'map';
  if (PHOTO_COMPS.includes(id) || MEDIA_COMPS.includes(id)) return 'photo';
  if (cat === '数据' || /^PE0[1-4]|^PE2[02]|^MG1[69]|^MG2[0-3]/.test(id)) return 'data';
  return 'text';
};
/** 选预设：kind 定了转场语义，上下镜组件类型决定动法——
 *  ① 语义规则（优先）：文字 / 数据卡 → 图片卡 = push.pull（推入拉出）；cross 进地图 / 3D = z.dolly（Z 轴纵深）；expand 进地图 / 数据 = zoom.match（从元素框长满）；
 *  ② 其余同类轮换；③ 相邻两个衔接不得同一预设（语义规则撞车时后一个让位，避让也看下一个衔接）。 */
export const KIND_MOVES: Record<TransKind, MoveId[]> = {expand: ['zoom.match', 'push.pull'], cross: ['z.dolly', 'push.pull'], gather: ['gather.converge'], pan: ['pan.parallax', 'pan.swing'], fade: ['fade.soft']};
export const semanticMove = (kind: TransKind, from: CompType, to: CompType): MoveId | undefined => {
  if ((kind === 'expand' || kind === 'cross') && to === 'photo' && from !== 'photo') return 'push.pull';
  if (kind === 'cross' && (to === 'map' || to === 'space')) return 'z.dolly';
  if (kind === 'expand' && (to === 'map' || to === 'data')) return 'zoom.match';
  return undefined;
};
export type TransSlot = {kind: TransKind; from: CompType; to: CompType};
export const pickMoves = (ts: TransSlot[], over: (MoveId | undefined)[] = []): MoveId[] => {
  const sem = ts.map((t, i) => over[i] ?? semanticMove(t.kind, t.from, t.to));
  for (let i = 1; i < sem.length; i++) if (sem[i] && sem[i] === sem[i - 1] && !over[i] && KIND_MOVES[ts[i].kind].length > 1) sem[i] = undefined;
  const out: MoveId[] = [], lastOf: Partial<Record<TransKind, MoveId>> = {};
  ts.forEach((t, i) => {
    let m = sem[i];
    if (!m) { const all = KIND_MOVES[t.kind], ok = all.filter((x) => x !== out[i - 1] && x !== sem[i + 1]); m = (ok.find((x) => x !== lastOf[t.kind]) ?? ok[0] ?? all.find((x) => x !== out[i - 1]) ?? all[0]); }
    out.push(m); lastOf[t.kind] = m;
  });
  return out;
};

/** 镜头内整镜运镜：全镜一条 SMOOTH，单向不回退；叠在组件摄像机之上，只动世界层（背景按 .3 视差跟随） */
export type ShotMoveId = 'pushIn' | 'driftL' | 'driftR' | 'orbit' | 'tiltIn';
export const SHOT_MOVES: Record<ShotMoveId, {cn: string; s: number; x: number; rz: number; ry: number}> = {
  pushIn: {cn: '缓推', s: .045, x: 0, rz: 0, ry: 0},
  driftL: {cn: '左移', s: .02, x: -36, rz: 0, ry: 0},
  driftR: {cn: '右移', s: .02, x: 36, rz: 0, ry: 0},
  orbit: {cn: '轻旋', s: .025, x: 0, rz: .8, ry: 0},
  tiltIn: {cn: '透视回正', s: .03, x: 0, rz: 0, ry: 2.6},  // ry 从 2.6° 回到 0
};
export const SHOT_RULE = {sMax: .05, xMax: 40, rzMax: 1, ryMax: 3};
export const shotMoveAt = (id: ShotMoveId | undefined, f: number, dur: number) => {
  if (!id) return {s: 1, x: 0, rz: 0, ry: 0};
  const m = SHOT_MOVES[id], p = SMOOTH(cl(f / Math.max(1, dur)));
  return {s: 1 + m.s * p, x: m.x * p, rz: m.rz * p, ry: m.ry * (1 - p)};
};
const TYPE_SHOT: Record<CompType, ShotMoveId[]> = {map: ['pushIn', 'tiltIn'], space: ['tiltIn', 'orbit'], data: ['pushIn', 'orbit'], photo: ['driftR', 'pushIn'], text: ['driftL', 'driftR'], quote: ['pushIn', 'orbit'], intro: [], outro: []};
export const pickShotMove = (t: CompType, prev?: ShotMoveId): ShotMoveId | undefined => {
  const o = TYPE_SHOT[t]; if (!o.length) return undefined;
  return o.find((x) => x !== prev) ?? (Object.keys(SHOT_MOVES) as ShotMoveId[]).find((x) => x !== prev);
};

/** 上一镜锚点（世界坐标）→ 屏幕（取上一镜最后一帧的摄像机）；下一镜开场焦点（组件第 trim+len 帧生效的焦点框）→ 屏幕。Chain 渲染和 plan:check 共用 */
export const anchorScreen = (s: Shot, at: NonNullable<Trans['at']>): SR => {
  const c = camAt(s.plan.duration - 1, camTracks(s.plan));
  return {x: 960 + (at.x - c.x) * c.s, y: 540 + (at.y - c.y) * c.s, w: (at.w ?? 0) * c.s, h: (at.h ?? 0) * c.s};
};
export const openFocus = (s: Shot, len: number): SR | undefined => {
  const f = (s.trim ?? 0) + len, fo = s.plan.focus.find((x) => f >= x.from && f < x.to) ?? s.plan.focus[0]; if (!fo) return undefined;
  if (fo.space === 'screen') return fo.rect;
  const c = camAt(f, camTracks(s.plan)); return {x: 960 + (fo.rect.x - c.x) * c.s, y: 540 + (fo.rect.y - c.y) * c.s, w: fo.rect.w * c.s, h: fo.rect.h * c.s};
};
/** 第 i 镜进场过渡的上下两镜采样（plan:check 22 用）：返回每帧 out / in 两侧的 world 层 */
export const sampleMove = (shots: Shot[], i: number) => {
  const s = shots[i], tr = s.inTrans!, id = s.move!, a = tr.at ? anchorScreen(shots[i - 1], tr.at) : undefined, b = openFocus(s, tr.len);
  return Array.from({length: tr.len + 1}, (_, k) => ({k, out: moveFx(id, 'out', k / tr.len, a, b), in: moveFx(id, 'in', k / tr.len, a, b)}));
};
