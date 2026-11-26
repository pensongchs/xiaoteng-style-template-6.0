/** v6.0.3 光效规范（老板 t188u：地图核心区域标记加光效，其他适合处加不突兀的光效，让 MG 更有质感）。纯数据，plan:check 23 校验。
 *  原则：只用色板内的金 / 冰蓝（黑金蓝）；统一强度上限；光效只做「质感」不做「信息」——不带文字、不改版式；不进字幕区；不配音效（不加密音效）。
 *  用在哪（全部是模板组件的通用部位，不按某期内容写）：
 *  - 地图核心区域（MapCoreGlow）：呼吸光晕 + 落点光圈 + 区域扫光 + 描边流光（原有的白色流光点保留）。
 *  - 重点态卡片（Glass gold>0：结论卡、选中项、数字卡）：描边流光 + 周期扫光 + 外缘辉光，强度随 gold 走（没进重点态就没有）。
 *  - 图片框（宽 ≥160 的 Pic / Photo）：边缘高光 + 周期扫光（更弱）。
 *  - 前景微光粒子（DustLayer，每镜一层，转场时按视差系数比 MG 走得快 = 前景纵深）；结论卡落定时极弱的横向镜头光斑（LensFlare）。
 *  - 清晰航拍穿插段的定位点：落点光圈 + 呼吸光点（ClearPins）。 */
export const GLOW_COLORS = {gold: '#E2C285', goldHi: '#F3DFB2', ice: '#9CC4FF', iceHi: '#DCEAFF', white: '#FFFFFF'} as const;
export type GlowColor = keyof typeof GLOW_COLORS;
export const GLOW = {
  /** 任何光效单层透明度上限（叠加后也不发白）；t190u 加一档 .38 → .50 */ maxAlpha: .50,
  halo: {min: .14, max: .32, period: 72},           // 呼吸光晕：透明度在 min–max 之间正弦呼吸，周期 72 帧（2.4s）
  sweep: {alpha: .34, len: 30, every: 120, band: .14}, // 扫光：重点卡进入重点态时扫一次（src/plan/glint.ts）；图片框仍每 120 帧（4s）一次、每次 30 帧
  photoSweep: {alpha: .14},                          // 图片框扫光更弱
  edge: {alpha: .42, period: 150, arc: 70},           // 描边流光：一段 70° 的亮弧沿边框 5s 转一圈
  rim: {alpha: .30, blur: 30},                       // 外缘辉光
  ring: {alpha: .42, len: 32, r: 1.9},               // 落点光圈：32 帧扩散到 1.9 倍半径并消失
  dust: {n: 14, alpha: .30, sizeMax: 5, yMax: 900},   // 微光粒子：14 个，最大 5px，只在 y ≤ 900（不进字幕区）
  flare: {alpha: .16, len: 40},
  core: {haloMin: .26, haloMax: .46, sweep: .40, edge: .50, r: .9},  // 地图核心区域（老板点名要的核心标记）：比卡片光效更明显，但仍在上限内                      // 镜头光斑（极弱）：只在结论卡落定时一次
  /** 字幕区上沿：光效不得画进这条线以下 */ subTop: 940,
};
export const GLOW_RULE = {maxAlpha: .52, minSweepEvery: 90, minHaloPeriod: 48, maxDust: 20};
export const rgba = (c: GlowColor, a: number) => { const h = GLOW_COLORS[c]; const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(GLOW.maxAlpha, a)).toFixed(3)})`; };
/** 周期扫光进度：本周期内 0..1（不在扫光窗口返回 -1）；phase 用来错开同屏多个元素 */
export const sweepAt = (f: number, phase = 0, every = GLOW.sweep.every, len = GLOW.sweep.len) => { const k = ((f + phase) % every + every) % every; return k < len ? k / len : -1; };
