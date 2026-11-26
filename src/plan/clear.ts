/** v6.0.3 清晰航拍穿插（老板 t188u：画面不能全是模糊背景，正片中段穿插一点点清晰航拍，时间不长，搭配辅助素材）。纯数据 / 纯函数，plan:check 21 校验。
 *  做法（焦点拉动 rack focus）：在某一镜里开一个 1.5–3s 的「清晰窗」——
 *    ① 拉焦 12 帧：MG 世界层往后退（缩 5%）、失焦（虚化 6px）、淡出；背景从 σ7 虚化版交叉到同一条素材的清晰版（同一时钟、同一调色），由虚变实；
 *    ② 清晰段：只剩清晰航拍 + 轻量辅助标注（1–2 个定位点 + 小标签 + 取景角标），字幕照常；
 *    ③ 回焦 12 帧：反过来，背景回到虚化、MG 由虚变实回到焦平面。
 *  规则（通用，不按某期内容）：
 *  - 频率：正片每约 30s 一段（≥40s 的片至少 2 段、最多 ⌈正片秒数 / 20⌉ 段），清晰段合计 ≤ 正片 10%；两段间隔 ≥12s；
 *  - 位置：开头 10s 内不放（开头要 MG 节奏）；片头、结论镜、收尾卡不放；离本镜进出转场 ≥12 帧；
 *    不压重 MG：窗口（含 ±8 帧）内不能有组件关键动作 / 随台词点亮 / 编号 / 转场的动作帧（音效时间轴就是动作帧表）；
 *  - 镜头：地图镜不放（卫星底盖住背景），结论镜不放；
 *  - 素材：只用航拍（BG_TAGS kind=aerial 且 manifest aerial=true）；清晰版必须看过清晰画面再标 clearReviewed（虚化能藏住的外文招牌、人物、宗教建筑，清晰了会露出来）；
 *    清晰版亮度和虚化版一致（同一调色，manifest lumaClear / luma 偏差 ≤12%）；
 *  - 辅助标注：1–2 个定位点，标签 2–6 字、出自本段文案（优先本段重点词），位置在 x 160–1760、y 140–860（不进字幕区），两点相距 ≥300px。 */
import {SMOOTH} from './camfx.ts';
import type {Shot} from './reel.ts';
import {BG_TAGS} from './bgmap.ts';

export const CLEAR = {len: [45, 90] as [number, number], def: 72, ramp: 12, gap: 360, notBefore: 300, edge: 12, actionPad: 8, everySec: 30, minN: 2, minBodySec: 40, perMaxSec: 20, share: .10,
  pinX: [160, 1760] as [number, number], pinY: [140, 860] as [number, number], pinsMax: 2, pinGap: 300, lumaTol: .12, worldBlur: 6, worldBack: .05, bgBlur: 7};
export type Pin = {x: number; y: number; label: string};
export type ClearWin = {at: number; len: number; pins: Pin[]};
/** 清晰度 0..1（shot 内帧） */
export const clearAt = (f: number, w?: ClearWin) => {
  if (!w) return 0; const a = f - w.at, b = w.at + w.len - f;
  if (a <= 0 || b <= 0) return 0;
  return SMOOTH(Math.min(1, a / CLEAR.ramp, b / CLEAR.ramp));
};
export const clearSrc = (src: string) => src.replace(/\.mp4$/, '.clear.mp4');
const hanLen = (s: string) => [...s.replace(/\s/g, '')].length;
/** 默认定位点位置（画面上半部的视觉焦点区）；看过素材后本期计划可用 clear 覆盖到具体楼群 / 路口上 */
export const PIN_SLOTS = [{x: 1190, y: 400}, {x: 700, y: 330}];
/** 自动排清晰窗：shots + 每镜起点 st + 动作帧（绝对帧）+ 每镜文案重点词 → 每镜最多一个窗口 */
/** skip = 不放清晰窗的镜（结论镜、地图镜——地图卫星底盖住了背景）；ok = 本期看过清晰版、可用的素材标签（tools/bg_luma.mjs 生成的 CLEAR_OK；不给就不限，plan:check 再拦） */
export const planClear = (shots: Shot[], st: number[], actions: number[], kws: string[][], bodyFrom: number, bodyTo: number, skip: number[], ok?: string[]): (ClearWin | undefined)[] => {
  const bodySec = (bodyTo - bodyFrom) / 30, want = bodySec < CLEAR.minBodySec ? 1 : Math.max(CLEAR.minN, Math.min(Math.ceil(bodySec / CLEAR.perMaxSec), Math.round(bodySec / CLEAR.everySec)));
  const cand: {i: number; a: number; b: number}[] = [];
  shots.forEach((s, i) => {
    if (!i || i === shots.length - 1 || skip.includes(i) || (ok && !ok.includes(s.bg ?? '')) || /^OUTRO/.test(s.plan.id) || !s.bg || BG_TAGS[s.bg].kind !== 'aerial') return;
    const dur = s.dur ?? s.plan.duration - (s.trim ?? 0), inL = s.inTrans?.len ?? 0, outL = shots[i + 1]?.inTrans?.len ?? 0;
    let lo = st[i] + inL + CLEAR.edge; const hi = st[i] + dur - outL - CLEAR.edge;
    lo = Math.max(lo, CLEAR.notBefore);
    const cuts = actions.filter((f) => f > lo - CLEAR.actionPad && f < hi + CLEAR.actionPad).sort((x, y) => x - y);
    let a = lo;
    for (const c of [...cuts, hi + CLEAR.actionPad]) { const b = Math.min(hi, c - CLEAR.actionPad - 1); if (b - a >= CLEAR.len[0]) cand.push({i, a, b}); a = Math.max(a, c + CLEAR.actionPad + 1); }
  });
  // 把正片平均分成 want 段，每段里挑最长的空档，再保证间隔
  const out: (ClearWin | undefined)[] = shots.map(() => undefined), picked: {i: number; at: number; len: number}[] = [];
  const seg = (bodyTo - bodyFrom) / want;
  for (let k = 0; k < want; k++) {
    const s0 = bodyFrom + seg * k, s1 = s0 + seg;
    const c = cand.filter((x) => (x.a + x.b) / 2 >= s0 && (x.a + x.b) / 2 < s1 && !picked.some((p) => p.i === x.i)).map((x) => { const len = Math.min(CLEAR.def, x.b - x.a); return {i: x.i, len, at: Math.round((x.a + x.b - len) / 2)}; })
      .filter((x) => picked.every((p) => Math.abs(x.at - p.at) >= CLEAR.gap)).sort((x, y) => y.len - x.len)[0];
    if (c) picked.push(c);
  }
  for (const p of picked) {
    const k = kws[p.i] ?? [], lab = [...k].sort((x, y) => hanLen(x) - hanLen(y)).find((w) => hanLen(w) >= 2 && hanLen(w) <= 6);
    out[p.i] = {at: p.at - st[p.i], len: p.len, pins: lab ? [{...PIN_SLOTS[0], label: lab}] : []};
  }
  return out;
};
