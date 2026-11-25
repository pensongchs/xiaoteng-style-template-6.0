/** 纯函数运动库：分镜数据与组件、检查脚本共用（node 可直接 strip-types 运行）。 */
export type Ease = 'push' | 'dive' | 'pan' | 'linear' | 'drift' | 'soft';
export const EASE: Record<Ease, (t: number) => number> = {
  push: (t) => 1 - Math.pow(1 - t, 5),          // 急推慢落 quint-out
  dive: (t) => t * t * t,                            // cubic-in，穿越加速
  pan: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  linear: (t) => t,
  drift: (t) => t,
  soft: (t) => 1 - Math.pow(1 - t, 3),
};
export type Key = {f: number; v: number; e?: Ease};
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
/** 分段插值：段内使用终点关键帧的 ease；首帧前取首值，末帧后取末值。 */
export const track = (frame: number, keys: Key[]): number => {
  if (frame <= keys[0].f) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (frame <= b.f) {
      const t = clamp01((frame - a.f) / Math.max(1e-6, b.f - a.f));
      const e = EASE[b.e ?? 'push'](t);
      return t >= 1 ? b.v : a.v + (b.v - a.v) * e;
    }
  }
  return keys[keys.length - 1].v;
};
export type Cam = {x: number; y: number; s: number; rx: number; ry: number; z: number};
/** 运镜目的：emph=推近强调，sum=拉远总结，par=平移并列，cross=穿越转场。非 drift 的运镜段必须写明。 */
export type Why = 'emph' | 'sum' | 'par' | 'cross';
export type CamKey = {f: number; e?: Ease; why?: Why} & Partial<Cam>;
const CAM0: Cam = {x: 960, y: 540, s: 1, rx: 0, ry: 0, z: 0};
/** 摄像机关键帧：缺省属性沿用上一关键帧，保证保持段恒定。 */
export const camKeys = (keys: CamKey[]): Record<keyof Cam, Key[]> => {
  const out: Record<keyof Cam, Key[]> = {x: [], y: [], s: [], rx: [], ry: [], z: []};
  let cur = {...CAM0};
  for (const k of keys) {
    cur = {...cur, ...Object.fromEntries(Object.entries(k).filter(([n]) => n in CAM0 && n !== 'f'))} as Cam;
    (Object.keys(out) as (keyof Cam)[]).forEach((p) => out[p].push({f: k.f, v: cur[p], e: k.e}));
  }
  return out;
};
export const camAt = (frame: number, tracks: Record<keyof Cam, Key[]>): Cam => ({
  x: track(frame, tracks.x), y: track(frame, tracks.y), s: track(frame, tracks.s), rx: track(frame, tracks.rx), ry: track(frame, tracks.ry), z: track(frame, tracks.z),
});
/** 世界 → 屏幕（2D 近似，保持段旋转很小时用于安全区检查）。 */
export const project = (c: Cam, x: number, y: number) => ({x: 960 + (x - c.x) * c.s, y: 540 + (y - c.y) * c.s});
export type Rect = {x: number; y: number; w: number; h: number};
export type Focus = {from: number; to: number; rect: Rect; name: string; space?: 'world' | 'screen'};
export type Plan = {
  id: string; duration: number;
  cam: CamKey[];
  /** 所有透明度轨道（含元素入场、压暗），检查单调/回弹 */
  opacity: Record<string, Key[]>;
  focus: Focus[];
  /** 画面变化点（组件帧，可选）：片头由 mkIntro 按时间表算出；其他组件由 plan-check 从运镜关键帧 + COMP_SFX 动作帧推出 */
  hits?: {f: number; what: string}[];
  subs: {from: number; to: number; text: string; starts?: number[]; kw?: string[]}[];  // starts：各短语起点（只给编排对齐动作用，字幕整句直出不用它）；kw：本句重点词（1–2 个）
};
export const camTracks = (p: Plan) => camKeys(p.cam);
/** 局部区间 0..1 进度（单调） */
export const prog = (frame: number, from: number, dur: number, e: Ease = 'push') => {
  const t = clamp01((frame - from) / dur);
  return t >= 1 ? 1 : EASE[e](t);
};
