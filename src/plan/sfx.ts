/** 音效规划（t176u）：按「动作类型 → 音效类别」挂音效，帧对齐组件关键动作 / beat / cue / 转场。模板不内置音效文件：
 *  每期按 SFX_CATS 的搜索词现搜现下免费可商用音效（Freesound CC0 / Pixabay），tools/fetch_sfx.mjs 下载后响度归一到本期人声，manifest 记来源和许可。
 *  音量：gainDb 是相对人声（人声 = 0dB）的电平；人声段落 -18 ~ -24dB（ducking），台词关键词处再压到 ≤ -26dB 不盖人声；片头 / 结论可稍强（≥ -12dB）。
 *  密度：同一秒（30 帧窗口）最多 2 个；相邻同类间隔 ≥ 0.5s（15 帧）。冲突时按优先级保留。 */
import {FOLD} from './mg.ts';
import {S8_LIT, S5_FLIP, S1_FLIP, S10_SUCK} from './plans.ts';
import {kwOf} from './subkeys.ts';
import {IT} from './intro.ts';
import {HOOK} from './script.ts';
import {OUTRO_ID, OT} from './outro.ts';
import type {Shot} from './reel.ts';
import type {TransKind} from './reel.ts';
export type SfxCat = 'whoosh_expand' | 'whoosh_pan' | 'whoosh_cross' | 'whoosh_gather' | 'pop' | 'tick' | 'flip' | 'count' | 'strike' | 'shimmer' | 'ding' | 'sweep' | 'impact' | 'rise' | 'hit';
/** 类别：中文、默认相对人声电平、优先级（大 = 冲突时保留）、时长范围（秒）、搜索词（CC0） */
export const SFX_CATS: Record<SfxCat, {zh: string; gainDb: number; pri: number; dur: [number, number]; queries: string[]; strong?: boolean}> = {
  whoosh_expand: {zh: '转场·展开（柔和 whoosh）', gainDb: -20, pri: 8, dur: [.3, 1.6], queries: ['soft whoosh', 'whoosh air soft']},
  whoosh_pan: {zh: '转场·横移（swoosh 平移）', gainDb: -19, pri: 8, dur: [.3, 1.4], queries: ['swoosh pass', 'swish transition']},
  whoosh_cross: {zh: '转场·穿越（快速 whoosh）', gainDb: -20, pri: 8, dur: [.3, 1.4], queries: ['fast whoosh', 'whoosh quick']},
  whoosh_gather: {zh: '转场·聚拢（反向 whoosh）', gainDb: -20, pri: 8, dur: [.3, 1.8], queries: ['reverse whoosh', 'whoosh reverse suck']},
  pop: {zh: '卡片入场（soft pop）', gainDb: -22, pri: 3, dur: [.05, .6], queries: ['ui pop soft', 'soft pop click']},
  tick: {zh: '打勾 / 小刻度（tick）', gainDb: -23, pri: 2, dur: [.03, .4], queries: ['ui tick', 'soft click tick']},
  flip: {zh: '翻牌（card flip）', gainDb: -20, pri: 6, dur: [.1, .8], queries: ['card flip', 'paper flip']},
  count: {zh: '数值滚动 / 条形增长（counter）', gainDb: -24, pri: 2, dur: [.2, 1.5], queries: ['counter ticking', 'digital counter']},
  strike: {zh: '划线（swipe / strike）', gainDb: -20, pri: 6, dur: [.1, .8], queries: ['marker swipe', 'pen strike swipe', 'swipe', 'swish short']},
  shimmer: {zh: '高亮 / 点亮（shimmer）', gainDb: -20, pri: 4, dur: [.2, 1.6], queries: ['shimmer sparkle soft', 'magic shimmer short']},
  ding: {zh: '编号点亮（light ding）', gainDb: -21, pri: 5, dur: [.2, 1.6], queries: ['soft ding', 'light bell ding']},
  sweep: {zh: '地图描线 / 汇聚（sweep）', gainDb: -22, pri: 3, dur: [.3, 2], queries: ['soft sweep', 'air sweep']},
  impact: {zh: '结论卡落定（low hit）', gainDb: -14, pri: 9, dur: [.3, 2.5], queries: ['low impact hit', 'cinematic boom soft'], strong: true},
  rise: {zh: '片头飞越（riser）', gainDb: -14, pri: 9, dur: [.8, 3], queries: ['riser whoosh', 'swell riser short'], strong: true},
  hit: {zh: '片头标题落定（hit）', gainDb: -12, pri: 10, dur: [.3, 2.5], queries: ['cinematic hit', 'trailer hit short'], strong: true},
};
export const TRANS_SFX: Record<TransKind, SfxCat> = {expand: 'whoosh_expand', pan: 'whoosh_pan', cross: 'whoosh_cross', gather: 'whoosh_gather', fade: 'whoosh_expand'};
/** 组件关键动作帧（组件自己的帧）→ 音效类别；cue: k = 用编排器换算的第 k 个随台词点亮帧 */
type Act = {at?: number; cue?: number; cat: SfxCat; what: string};
export const COMP_SFX: Record<string, Act[]> = {
  // v6.0.2：钩子砸下 = hit（峰值对齐 HOOK.slam）；riser 峰值对齐标题落定（与标题 hit 叠成一记），不再从第 1 帧起
  'INTRO': [{at: HOOK.slam, cat: 'hit', what: '钩子砸下'}, {at: IT.fly + IT.push, cat: 'rise', what: 'riser 冲向标题'}, {at: IT.fly + IT.push, cat: 'hit', what: '标题落定'}],
  [OUTRO_ID]: [{at: OT.textAt, cat: 'shimmer', what: '收尾句浮现'}],
  'PE01-DownPayment': [{at: 18, cat: 'tick', what: '首付目标线'}, {at: 40, cat: 'count', what: '存款柱升起'}, {at: 72, cat: 'pop', what: '缺口标签'}],
  'MG38-Checklist': [{at: 20, cat: 'pop', what: '清单入场'}, ...[0, 1, 2, 3].map((i) => ({at: 50 + i * 16, cat: 'tick' as SfxCat, what: `第 ${i + 1} 项打勾`}))],
  'S8-Timeline3D': S8_LIT.map((f, i) => ({at: f, cat: 'pop' as SfxCat, what: `第 ${i + 1} 站点亮`})),
  'MG31-HighlightStrike': [{at: 26, cat: 'strike', what: '划掉'}, {at: 58, cat: 'shimmer', what: '划重点'}],
  'MG42-VsSplit': [{at: 8, cat: 'pop', what: '左右卡入场'}],
  // v6.0.3 规则 26：cueAt 由编排器按落定帧给（kwcard.ts kwCues）；expand 只有一个 cue，类别由 props.cueCats 覆盖成 whoosh_expand
  // v6.0.3 规则 27：标题放大落定（重点词放大到位 + 扫光）一记 shimmer，峰值 = 落定帧
  'S3-FocusZoom': [{cue: 0, cat: 'shimmer', what: '重点词放大落定'}],
  'MG43-MediaToCard': [{cue: 0, cat: 'whoosh_gather', what: '画面收缩'}, {cue: 1, cat: 'pop', what: '关键词卡落定'}],
  'MG15-FoldOpen': [{at: FOLD.at, cat: 'flip', what: '折页翻开'}],
  'S5-FlipCompare': [{at: S5_FLIP.from, cat: 'flip', what: '翻到实际'}],
  'MG40-DecisionTree': [{at: 4, cat: 'pop', what: '根节点'}, {at: 100, cat: 'shimmer', what: '结论节点'}],
  'MG27-DistrictHighlight': [{at: 4, cat: 'sweep', what: '板块描边'}, {at: 36, cat: 'shimmer', what: '锁定板块'}, {cue: 0, cat: 'pop', what: '副标签随台词'}],
  'S10-Converge': [{at: S10_SUCK.from, cat: 'sweep', what: '人口汇聚'}],
  'MG39-ProsConsScale': [{at: 16, cat: 'pop', what: '左盘'}, {at: 54, cat: 'pop', what: '右盘 / 天平倾斜'}],
  'S1-ThreeFactors': [{at: 54, cat: 'shimmer', what: '卡 1 点亮'}, {at: 114, cat: 'shimmer', what: '卡 2 点亮'}, {at: S1_FLIP.from, cat: 'flip', what: '卡 3 翻开'}],
  'PE22-RentSaleRatio': [{at: 60, cat: 'count', what: '对比条增长'}, {cue: 0, cat: 'pop', what: '结论随台词'}],
  'MG19-RingGauge': [{at: 20, cat: 'count', what: '环增长'}, {cue: 0, cat: 'pop', what: '备用金标签'}],
  'MG33-QuoteCard': [{cue: 0, cat: 'impact', what: '金句落定'}, {cue: 2, cat: 'ding', what: '编号标签点亮'}],
};
/** anchor = 画面动作帧（转场 = 视觉穿越帧 = 衔接中点）；peakF = 该音效文件的峰值偏移（帧，fetch 时实测）；frame = 起播帧 = anchor − peakF（峰值落在动作上）；
 *  skip = 起播帧早于 0 帧 / 上一镜起点时，从文件第 skip 帧开始播（裁掉铺垫头），峰值仍落在动作帧：frame + peakF − skip = anchor */
export type SfxEvent = {frame: number; cat: SfxCat; gainDb: number; shot: number; src: 'trans' | 'action' | 'cue' | 'badge'; what: string; anchor: number; peakF: number; skip?: number; speech: boolean; kwDuck?: boolean; dropped?: string};
/** 峰值对齐容差（帧） */
export const SFX_PEAK_TOL = 2;
/** 秒 → 帧 */
export const peakFrames = (peaks: Record<string, number> | undefined, cat: SfxCat) => Math.round((peaks?.[cat] ?? 0) * 30);
/** 转场的视觉穿越帧：衔接区间中点（expand/cross/gather/pan 都在这一帧画面交接） */
export const crossingFrame = (st: number, len: number) => Math.round(st + len / 2);
/** 本期音效文件（现搜现下，fetch_sfx 归一到人声响度） */
export const epSfxSrc = (ep: string, cat: SfxCat) => `sfx/ep/${ep}/${cat}.wav`;
/** v6.0.2：横移 whoosh、shimmer 原来太轻听不见 → 默认电平上调 2dB（-21→-19、-22→-20），台词关键词处只压到 -23dB（其它仍 -26dB）——仍在人声之下 */
export const SFX_SOFT_DUCK: SfxCat[] = ['whoosh_pan', 'shimmer'];
export const SFX_DENSITY = {win: 30, max: 2}, SFX_GAP_SAME = 15, SFX_SPEECH: [number, number] = [-24, -18], SFX_KW_DB = -26, SFX_KW_DB_SOFT = -23, SFX_KW_WIN: [number, number] = [-2, 8], SFX_STRONG_MAX = -12;
type Line = {from: number; to: number; text: string; cf?: number[]; kw?: string[]};
export const kwDuckDb = (c: SfxCat) => (SFX_SOFT_DUCK.includes(c) ? SFX_KW_DB_SOFT : SFX_KW_DB);
/** 台词关键词帧（金色关键词 / 数字的首字帧） */
export const keywordFrames = (lines: Line[]) => lines.flatMap((l) => {
  const t = l.text.replace(/[，。：？！；、\s]/g, ''); if (!l.cf) return [];
  return kwOf(l).map((k) => l.cf![t.indexOf(k)]).filter((x) => x != null);  // 每句重点词（kw）首字帧
});
/** 组件帧 → 整片帧（扣进场裁剪，跨过定格） */
const absOf = (st: number, s: Shot, cf: number) => { const lf = cf - (s.trim ?? 0); return lf < 0 ? null : st + lf + (s.hold && lf > s.hold.at ? s.hold.len : 0); };
export const planSfx = (shots: Shot[], lines: Line[], peaks?: Record<string, number>, introCompId = 'INTRO') => {
  const st: number[] = []; { let t = 0; shots.forEach((s, i) => { if (i) t -= s.inTrans!.len; st.push(t); t += s.dur ?? 0; }); }
  const raw: SfxEvent[] = [];
  // 起播 = 动作帧 − 峰值偏移；早于下限（0 帧 / 上一镜起点）时从下限起播并裁掉文件开头 skip 帧，峰值照样落在动作帧
  const push = (e: Omit<SfxEvent, 'gainDb' | 'speech' | 'peakF' | 'frame' | 'skip'> & {min: number}) => {
    const peakF = peakFrames(peaks, e.cat), want = e.anchor - peakF, frame = Math.max(e.min, want), {min, ...rest} = e;
    raw.push({...rest, frame, peakF, gainDb: SFX_CATS[e.cat].gainDb, speech: false, ...(frame > want ? {skip: frame - want} : {})});
  };
  shots.forEach((s, i) => {
    const end = st[i] + (s.dur ?? 0);
    if (i && s.inTrans!.kind !== 'fade') push({cat: TRANS_SFX[s.inTrans!.kind], shot: i, src: 'trans', what: `转场 ${s.inTrans!.kind}`, anchor: crossingFrame(st[i], s.inTrans!.len), min: Math.max(0, st[i - 1])});  // 收尾淡入（fade）不配 whoosh
    if (s.badge && (!shots[i - 1]?.badge || shots[i - 1].badge!.n !== s.badge.n)) { const f = st[i] + (s.inTrans?.len ?? 0); push({cat: 'ding', shot: i, src: 'badge', what: `编号 ${s.badge.n}/${s.badge.of}`, anchor: f, min: st[i]}); }
    const id = i ? (s.comp ?? s.plan.id) : introCompId, cueAt = (s.props?.cueAt as number[] | undefined) ?? [], cueCats = (s.props?.cueCats as SfxCat[] | undefined) ?? [];
    for (const a of COMP_SFX[id] ?? []) {
      const cf = a.cue != null ? cueAt[a.cue] : a.at; if (cf == null) continue;
      const f = absOf(st[i], s, cf); if (f == null || f < st[i] + (i ? s.inTrans!.len / 2 : 0) || f >= end - 4) continue;
      push({cat: (a.cue != null ? cueCats[a.cue] : undefined) ?? a.cat, shot: i, src: a.cue != null ? 'cue' : 'action', what: a.what, anchor: Math.round(f), min: st[i]});
    }
  });
  raw.sort((a, b) => a.frame - b.frame || SFX_CATS[b.cat].pri - SFX_CATS[a.cat].pri);
  // 规则：同类间隔、每秒密度（按优先级保留）
  const keep: SfxEvent[] = [];
  for (const e of [...raw].sort((a, b) => SFX_CATS[b.cat].pri - SFX_CATS[a.cat].pri || a.frame - b.frame)) {
    if (keep.some((k) => k.cat === e.cat && Math.abs(k.frame - e.frame) < SFX_GAP_SAME)) { e.dropped = '同类间隔 <0.5s'; continue; }
    const over = Array.from({length: SFX_DENSITY.win}, (_, k) => e.frame - k).some((w0) => keep.filter((k) => k.frame >= w0 && k.frame < w0 + SFX_DENSITY.win).length + 1 > SFX_DENSITY.max);
    if (over) { e.dropped = '同一秒超过 2 个'; continue; }
    keep.push(e);
  }
  // 电平：人声段 ducking；关键词处再压
  const kws = keywordFrames(lines);
  for (const e of keep) {
    const c = SFX_CATS[e.cat];
    e.speech = lines.some((l) => e.frame >= l.from && e.frame < l.to);
    if (!c.strong) e.gainDb = e.speech ? Math.max(SFX_SPEECH[0], Math.min(SFX_SPEECH[1], c.gainDb)) : c.gainDb + 2;
    if (kws.some((k) => e.frame - k >= SFX_KW_WIN[0] && e.frame - k <= SFX_KW_WIN[1])) { e.gainDb = Math.min(e.gainDb, kwDuckDb(e.cat)); e.kwDuck = true; }
  }
  keep.sort((a, b) => a.frame - b.frame);
  return {events: keep, dropped: raw.filter((e) => e.dropped), st};
};
