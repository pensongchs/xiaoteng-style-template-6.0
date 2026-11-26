/** v6.0.3 规则 27：标题放大（S3-FocusZoom 升级，老板 t192u：「之前那种文字放大的效果……从一段标题里面放大出重点」）。纯数据 / 纯函数：组件、编排器、plan:check 共用。
 *  一行标题整体出现（整句一次出现，不逐字）→ 镜头推向重点词：重点词放大、变香槟金渐变并扫一次光，其余字缩小、退虚、淡出 → 可选再拉回整行。
 *  进度 p = SMOOTH（与运镜同一条 easeInOutCubic），缩放按 exp(ln S · p)（对数缩放速度两端为 0）；落定帧 = 重点词念完 + lag（编排器按逐字帧换算）。
 *  组件参数用 keyWord（React 的 key 是保留名，传不进组件）。
 *  字幕：标题就是这一句台词（去标点），标题整行可见期间这句字幕让位（TimedLine.hideTo = 落定帧），落定后只剩重点词（≤6 字）再恢复字幕——同屏不重复堆字。 */
import {SMOOTH, CAM_EASE} from './camfx.ts';

export const TZ_ID = 'S3-FocusZoom';
export type TzSpec = {line: number; title: string; key: string; back?: boolean; lag?: number};
export type TzProps = {title: string; keyWord: string; land: number; back?: boolean; cueAt: number[]};
export const TZ = {
  ease: CAM_EASE,
  /** 推近时长 / 拉回时长（帧） */ dur: 24, backDur: 24,
  /** 整行淡入：组件帧 [inAt, inAt + inLen] */ inAt: 8, inLen: 12,
  /** 落定帧比重点词念完晚 lag 帧（允许 0–lagMax） */ lag: 4, lagMax: 30,
  /** 推近前整行至少停留（帧，从进场交接帧算）；落定后至少停留 */ pre: 24, hold: 30,
  /** 拉回前停多久 */ backAfter: 36,
  /** 字格：最大字宽 / 行宽上限 / 行中心 y */ cell: 96, lineW: 1400, cy: 520,
  /** 重点词放大后的最大宽度（px）和缩放上限 */ keyW: 1100, sMax: 2.4,
  /** 其余字：最终透明度、缩小比例、虚化像素 */ restOp: .12, restS: .82, restBlur: 8,
  /** 扫光：落定帧起 len 帧、强度 ≤ GLOW.sweep */ glintLen: 20,
  maxChars: 14, keyMax: 6, subTop: 940,
};
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const plain = (t: string) => t.replace(/[\s，。、！？；：,.!?;:]/g, '');
/** 版式：字格宽、每字中心 x、重点词范围、重点词中心、放大倍数 */
export const tzLayout = (title: string, key: string) => {
  const ch = [...title], wu = ch.map((c) => (c === ' ' ? .4 : 1)), units = wu.reduce((x, y) => x + y, 0);  // 空格（原标点处）只占 0.4 格
  const cell = Math.min(TZ.cell, TZ.lineW / units), x0 = 960 - (units * cell) / 2;
  let acc = 0; const cx = wu.map((u) => { const c = x0 + (acc + u / 2) * cell; acc += u; return c; }), t = ch.join(''), ki = t.indexOf(key), kn = [...key].length;
  const ks = ki < 0 ? -1 : [...t.slice(0, ki)].length, kcx = ks < 0 ? 960 : (cx[ks] + cx[ks + kn - 1]) / 2;
  const S = Math.min(TZ.sMax, TZ.keyW / (kn * cell));
  return {ch, cell, size: Math.round(cell * .92), cx, ks, kn, kcx, S, w: units * cell};
};
/** 推近进度 k（0 = 整行，1 = 重点词放大）；back 时落定后 backAfter 帧再拉回 */
export const tzK = (f: number, land: number, back?: boolean) => {
  const a = SMOOTH((f - (land - TZ.dur)) / TZ.dur);
  return back ? a * (1 - SMOOTH((f - (land + TZ.backAfter)) / TZ.backDur)) : a;
};
/** 世界层变换：缩放 s = S^k，以「行中心 → 重点词中心」的插值点为中心推近；重点词保持在画面中心偏上 */
export const tzWorld = (L: ReturnType<typeof tzLayout>, k: number) => ({s: Math.pow(L.S, k), cx: 960 + (L.kcx - 960) * k, cy: TZ.cy});
export const tzLineOp = (f: number) => SMOOTH((f - TZ.inAt) / TZ.inLen);
export const tzCues = (land: number) => [Math.round(land)];
/** 静态检查（plan:check 27 / plan:neg 共用） */
export const tzCheck = (o: {title: string; key: string; lineText: string; land: number; landEp: number; kwEnd: number | null; visFrom: number; visTo: number; lineTo: number; back?: boolean; hideTo?: number; props: Record<string, unknown>}) => {
  const bad: string[] = [], n = [...plain(o.title)].length, kn = [...o.key].length;
  if (n > TZ.maxChars || n < 4) bad.push(`标题「${o.title}」${n} 字（要求 4–${TZ.maxChars}）`);
  if (plain(o.title) !== plain(o.lineText)) bad.push(`标题「${o.title}」不是这句台词原文（${o.lineText}）`);
  if (!o.key || kn > TZ.keyMax || !plain(o.title).includes(o.key)) bad.push(`重点词「${o.key}」要 ≤${TZ.keyMax} 字且在标题里`);
  if (o.kwEnd != null) { const lag = o.landEp - o.kwEnd; if (lag < 0 || lag > TZ.lagMax) bad.push(`放大落定帧比重点词念完晚 ${lag} 帧（应在 0–${TZ.lagMax}）`); }
  if (o.landEp - TZ.dur < o.visFrom + TZ.pre - 12) bad.push(`落定帧 ${o.landEp} 太早：推近前整行停留不足`);
  if (o.landEp + TZ.hold > o.visTo) bad.push(`落定帧 ${o.landEp} 太晚：落定后停留不足 ${TZ.hold} 帧`);
  if (o.hideTo == null || o.hideTo < o.landEp) bad.push(`标题整行可见到落定帧 ${o.landEp}，这句字幕要让位到落定帧（hideTo=${o.hideTo}）——否则同屏重复堆字`);
  if (o.back && o.landEp + TZ.backAfter < o.lineTo) bad.push(`拉回整行时这句字幕还在（${o.landEp + TZ.backAfter} < ${o.lineTo}）`);
  const L = tzLayout(o.title, o.key);
  if (L.w > 1792 || L.kn * L.cell * L.S > 1792) bad.push(`标题宽 ${Math.round(L.w)} / 放大后重点词宽 ${Math.round(L.kn * L.cell * L.S)} 出安全区`);
  if (TZ.cy + L.size * L.S * .6 >= TZ.subTop) bad.push(`放大后的重点词压到字幕区`);
  const extra = Object.keys(o.props).filter((k) => !['title', 'keyWord', 'land', 'back', 'cueAt', 'plan'].includes(k));
  if (extra.length) bad.push(`标题放大不得另加文字 / 参数：${extra.join(', ')}`);
  return bad;
};
