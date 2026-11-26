/** v6.0.3 光效组件库（规范和强度上限见 src/plan/glow.ts；本文件不许写颜色字面量，颜色一律走 rgba(GLOW_COLORS…)，plan:check 23 扫描） */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {GLOW, rgba, sweepAt, type GlowColor} from '../plan/glow';
import {SMOOTH} from '../plan/camfx';
import {glintAt} from '../plan/glint';

const cl = (v: number) => Math.max(0, Math.min(1, v));
/** 周期扫光：斜向光带从左扫到右（screen 混合），放在有 overflow:hidden 的容器里 */
/** 重点卡扫光的可见窗口（组件帧）：Chain 按每镜的裁剪 / 定格 / 进出转场提供；单独预览组件时是整段 */
export const GlintWin = React.createContext<{first: number; last: number}>({first: 0, last: Infinity});
/** 重点卡扫光（v6.0.3 t190u）：卡片进入重点态（glint = 组件帧）时扫一次；镜头被剪短时提前到镜头开头或压缩长度，保证每镜可见一次 */
export const useGlintK = (glint?: number) => { const f = useCurrentFrame(), w = React.useContext(GlintWin); if (glint == null || glint < 0) return -1; const g = glintAt(glint, w); const k = (f - g.at) / g.len; return k >= 0 && k <= 1 ? k : -1; };
export const SweepGlint: React.FC<{r?: number; on?: number; phase?: number; alpha?: number; color?: GlowColor; k?: number}> = ({r = 0, on = 1, phase = 0, alpha = GLOW.sweep.alpha, color = 'goldHi', k: kk}) => {
  const f = useCurrentFrame(), k = kk ?? sweepAt(f, phase);
  if (k < 0 || on <= 0) return null;
  const x = -40 + 160 * SMOOTH(k), a = alpha * on * Math.sin(Math.PI * k), b = GLOW.sweep.band * 100;
  return <div aria-hidden style={{position: 'absolute', inset: 0, borderRadius: r, pointerEvents: 'none', mixBlendMode: 'screen',
    background: `linear-gradient(105deg, transparent ${x - b}%, ${rgba(color, a)} ${x}%, transparent ${x + b}%)`}} />;
};
/** 描边流光：一段亮弧沿边框匀速转（只画在 1.5px 边框上） */
export const EdgeFlow: React.FC<{r?: number; on?: number; color?: GlowColor; phase?: number; width?: number}> = ({r = 0, on = 1, color = 'goldHi', phase = 0, width = 1.5}) => {
  const f = useCurrentFrame(); if (on <= 0) return null;
  const ang = ((f + phase) / GLOW.edge.period) * 360, A = GLOW.edge.arc;
  return <div aria-hidden style={{position: 'absolute', inset: 0, borderRadius: r, padding: width, pointerEvents: 'none',
    background: `conic-gradient(from ${ang.toFixed(1)}deg, transparent 0deg, ${rgba(color, GLOW.edge.alpha * on)} ${A / 2}deg, transparent ${A}deg, transparent 360deg)`,
    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude'}} />;
};
/** 外缘辉光（box-shadow 值，叠到卡片原有投影后面） */
export const rimShadow = (on: number, color: GlowColor = 'gold') => on > 0 ? `0 0 ${GLOW.rim.blur}px ${rgba(color, GLOW.rim.alpha * on)}` : '';
/** 呼吸光晕（屏幕 / 世界坐标的圆形径向光） */
export const BreathHalo: React.FC<{x: number; y: number; r: number; on?: number; color?: GlowColor; phase?: number}> = ({x, y, r, on = 1, color = 'gold', phase = 0}) => {
  const f = useCurrentFrame(); if (on <= 0) return null;
  const a = (GLOW.halo.min + (GLOW.halo.max - GLOW.halo.min) * (.5 + .5 * Math.sin(((f + phase) / GLOW.halo.period) * Math.PI * 2))) * on;
  return <div aria-hidden style={{position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', pointerEvents: 'none', mixBlendMode: 'screen',
    background: `radial-gradient(circle, ${rgba(color, a)} 0%, ${rgba(color, a * .45)} 38%, transparent 70%)`}} />;
};
/** 落点光圈：at 帧起一圈细光环扩散消失 */
export const LandingRing: React.FC<{x: number; y: number; r: number; at: number; color?: GlowColor}> = ({x, y, r, at, color = 'goldHi'}) => {
  const f = useCurrentFrame(), k = (f - at) / GLOW.ring.len; if (k < 0 || k > 1) return null;
  const R = r * (1 + (GLOW.ring.r - 1) * SMOOTH(k)), a = GLOW.ring.alpha * (1 - k);
  return <div aria-hidden style={{position: 'absolute', left: x - R, top: y - R, width: 2 * R, height: 2 * R, borderRadius: '50%', pointerEvents: 'none',
    border: `2px solid ${rgba(color, a)}`, boxShadow: `0 0 18px ${rgba(color, a * .8)}, inset 0 0 12px ${rgba(color, a * .5)}`}} />;
};
/** 地图核心区域光效（SVG，地图世界坐标）：呼吸光晕 + 落点光圈 + 区域扫光 + 描边流光。pts = 核心区域多边形；at = 锁定帧 */
export const MapCoreGlow: React.FC<{pts: [number, number][]; at: number; on: number; id: string; color?: GlowColor}> = ({pts, at, on, id, color = 'gold'}) => {
  const f = useCurrentFrame(); if (on <= 0) return null;
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const R = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
  const breath = GLOW.core.haloMin + (GLOW.core.haloMax - GLOW.core.haloMin) * (.5 + .5 * Math.sin(((f - at) / GLOW.halo.period) * Math.PI * 2));
  const d = 'M ' + pts.map((q) => q.join(' ')).join(' L ') + ' Z', k = (f - at) / GLOW.ring.len, sw = sweepAt(f - at - 20, 0, GLOW.sweep.every, 36);
  const xs = pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), sx = x0 + (x1 - x0) * (-.3 + 1.6 * SMOOTH(Math.max(0, sw)));
  return <g opacity={on}>
    <defs>
      <radialGradient id={`${id}-halo`}><stop offset="0%" stopColor={rgba(color, breath)} /><stop offset="45%" stopColor={rgba(color, breath * .45)} /><stop offset="100%" stopColor={rgba(color, 0)} /></radialGradient>
      <clipPath id={`${id}-clip`}><path d={d} /></clipPath>
      <linearGradient id={`${id}-sweep`} gradientUnits="userSpaceOnUse" x1={sx - 180} y1={cy - 90} x2={sx + 180} y2={cy + 90}>
        <stop offset="0%" stopColor={rgba('goldHi', 0)} /><stop offset="50%" stopColor={rgba('goldHi', sw >= 0 ? GLOW.core.sweep * Math.sin(Math.PI * sw) : 0)} /><stop offset="100%" stopColor={rgba('goldHi', 0)} /></linearGradient>
    </defs>
    <circle cx={cx} cy={cy} r={R * GLOW.core.r} fill={`url(#${id}-halo)`} />
    <path d={d} fill={`url(#${id}-sweep)`} clipPath={`url(#${id}-clip)`} />
    <path d={d} pathLength={1} fill="none" stroke={rgba('goldHi', GLOW.core.edge)} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray=".14 .86" strokeDashoffset={-((f - at) / GLOW.edge.period)} />
    {k >= 0 && k <= 1 && <circle cx={cx} cy={cy} r={R * (.35 + .9 * SMOOTH(k))} fill="none" stroke={rgba('goldHi', GLOW.ring.alpha * (1 - k))} strokeWidth={3} />}
    {k >= 0 && <circle cx={cx} cy={cy} r={7} fill={rgba('goldHi', GLOW.maxAlpha)} />}
  </g>;
};
/** 前景微光粒子：屏幕空间，确定性伪随机；fx = 视差变换（转场时比 MG 走得快 → 前景纵深） */
const rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
export const DustLayer: React.FC<{seed: number; fx?: {x: number; y: number; s: number}; on?: number}> = ({seed, fx = {x: 0, y: 0, s: 1}, on = 1}) => {
  const f = useCurrentFrame(); if (on <= 0) return null;
  return <div aria-hidden style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', transformOrigin: '960px 540px', transform: `translate(${fx.x.toFixed(1)}px, ${fx.y.toFixed(1)}px) scale(${fx.s.toFixed(4)})`}}>
    {Array.from({length: GLOW.dust.n}, (_, i) => {
      const x = 80 + rnd(i, seed) * 1760, y0 = 90 + rnd(i, seed + 1) * (GLOW.dust.yMax - 140), sz = 1.5 + rnd(i, seed + 2) * (GLOW.dust.sizeMax - 1.5);
      const y = y0 - ((f * (.15 + .35 * rnd(i, seed + 3))) % 60), tw = .55 + .45 * Math.sin(f / (26 + 20 * rnd(i, seed + 4)) + i);
      const c: GlowColor = i % 3 ? 'goldHi' : 'iceHi';
      return y > GLOW.dust.yMax ? null : <div key={i} style={{position: 'absolute', left: x, top: y, width: sz, height: sz, borderRadius: '50%', background: rgba(c, GLOW.dust.alpha * tw * on), boxShadow: `0 0 ${sz * 2.5}px ${rgba(c, GLOW.dust.alpha * .8 * tw * on)}`, filter: sz > 4 ? 'blur(1.2px)' : undefined}} />;
    })}
  </div>;
};
/** 极弱横向镜头光斑（结论卡落定一次） */
export const LensFlare: React.FC<{x: number; y: number; at: number; w?: number}> = ({x, y, at, w = 900}) => {
  const f = useCurrentFrame(), k = (f - at) / GLOW.flare.len; if (k < 0 || k > 1) return null;
  const a = GLOW.flare.alpha * Math.sin(Math.PI * k);
  return <div aria-hidden style={{position: 'absolute', left: x - w / 2, top: y - 3, width: w, height: 6, pointerEvents: 'none', mixBlendMode: 'screen', borderRadius: 3,
    background: `linear-gradient(90deg, transparent, ${rgba('goldHi', a)} 35%, ${rgba('white', a * 1.6)} 50%, ${rgba('goldHi', a)} 65%, transparent)`, filter: 'blur(1.5px)'}}>
    <div style={{position: 'absolute', left: w / 2 - 22, top: -19, width: 44, height: 44, borderRadius: '50%', background: `radial-gradient(circle, ${rgba('white', a * 1.8)}, transparent 70%)`}} /></div>;
};
