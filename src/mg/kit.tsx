import React from 'react';
import {SweepGlint} from '../lib/glow';
import {bigFrame} from '../plan/glint';
import {GLOW, rgba} from '../plan/glow';
import {Img, staticFile, useCurrentFrame} from 'remotion';
import {Glass} from '../lib/ui';
import {C, F, TONE, type Tone} from '../theme';
import {prog} from '../lib/motion';

export const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** 单调入场：上浮 + 透明度（0→1，不回弹） */
export const rise = (p: number, dy = 30): React.CSSProperties => ({opacity: p, transform: `translateY(${(1 - p) * dy}px)`});
export const At: React.FC<{x: number; y: number; children: React.ReactNode; style?: React.CSSProperties}> = ({x, y, children, style}) =>
  <div style={{position: 'absolute', left: x, top: y, ...style}}>{children}</div>;
export const Card: React.FC<{x: number; y: number; w: number; h: number; tone?: Tone; gold?: number; glint?: number; r?: number; style?: React.CSSProperties; children?: React.ReactNode}> = ({x, y, w, h, tone, gold, glint, r, style, children}) =>
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, ...style}}><Glass w={w} h={h} tone={tone} gold={gold} glint={glint} r={r}>{children}</Glass></div>;
export const Pic: React.FC<{src: string; x: number; y: number; w: number; h: number; r?: number; style?: React.CSSProperties; fade?: boolean}> = ({src, x, y, w, h, r = 16, style, fade = true}) =>
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, overflow: 'hidden', ...style}}>
    <Img src={staticFile(`art/${src}`)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(.88) contrast(1.04)'}} />
    {fade && <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,16,28,0) 50%, rgba(10,16,28,.5) 100%)'}} />}
    <div style={{position: 'absolute', inset: 0, borderRadius: r, border: '1px solid rgba(255,255,255,.14)'}} />
    {w >= 160 && <div aria-hidden style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, background: `linear-gradient(90deg, transparent, ${rgba('iceHi', .26)}, transparent)`}} />}
    {bigFrame(w, h) && <SweepGlint r={r} alpha={GLOW.photoSweep.alpha} phase={Math.round((x + y) % 61) + 40} color="iceHi" />}
  </div>;
export const Chip: React.FC<{text: string; color?: string; size?: number; style?: React.CSSProperties; dot?: boolean}> = ({text, color = C.ice, size = 26, style, dot = true}) =>
  <div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: `${size * .38}px ${size * .8}px`, borderRadius: 999, background: 'rgba(10,15,26,.84)', border: `1px solid ${color}55`, boxShadow: '0 10px 24px rgba(0,0,0,.38)', whiteSpace: 'nowrap', ...style}}>
    {dot && <div style={{width: size * .36, height: size * .36, borderRadius: '50%', background: color, boxShadow: `0 0 10px ${color}`}} />}
    <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: size, color: C.text}}>{text}</span>
  </div>;
/** 勾 / 叉：笔画按进度描出 */
export const Tick: React.FC<{p: number; size?: number; color?: string; cross?: boolean}> = ({p, size = 40, color = C.teal, cross}) =>
  <svg width={size} height={size} viewBox="0 0 40 40">
    <circle cx={20} cy={20} r={18} fill={`${color}22`} stroke={color} strokeWidth={2} opacity={cl(p * 3)} />
    {cross
      ? <path d="M13 13 L27 27 M27 13 L13 27" pathLength={1} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - p} />
      : <path d="M11 21 L18 28 L30 13" pathLength={1} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} />}
  </svg>;

/* ---------- 地图光效 ---------- */
export type Pt = [number, number];
export const polyLen = (pts: Pt[]) => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
export const pointAt = (pts: Pt[], t: number): Pt => {
  let d = cl(t) * polyLen(pts);
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d <= seg) { const k = seg ? d / seg : 0; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; }
    d -= seg;
  }
  return pts[pts.length - 1];
};
const D = (pts: Pt[]) => 'M ' + pts.map((p) => p.join(' ')).join(' L ');
/** 流光线：描出 + 光晕底 + 沿线流动的光粒 + 彗星头拖尾 */
export const FlowLine: React.FC<{pts: Pt[]; color: string; draw: number; width?: number; comet?: number | null; flow?: boolean}> = ({pts, color, draw, width = 5, comet = null, flow = true}) => {
  const f = useCurrentFrame();
  const d = D(pts);
  return <g>
    <path d={d} pathLength={1} fill="none" stroke={color} strokeOpacity={.4} strokeWidth={width * 4} filter="url(#mgGlow)" strokeDasharray="1 1" strokeDashoffset={1 - draw} strokeLinejoin="round" />
    <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeDasharray="1 1" strokeDashoffset={1 - draw} strokeLinejoin="round" strokeLinecap="round" />
    {flow && draw >= 1 && <path d={d} fill="none" stroke="#FFFFFF" strokeOpacity={.85} strokeWidth={width * .6} strokeDasharray="18 120" strokeDashoffset={-f * 5} strokeLinecap="round" />}
    {comet !== null && comet > 0 && comet < 1 && Array.from({length: 7}, (_, i) => {
      const [x, y] = pointAt(pts, comet - i * .012);
      return <circle key={i} cx={x} cy={y} r={(width * 1.5) * (1 - i / 8)} fill={i ? color : '#FFFFFF'} opacity={(1 - i / 7) * .9} />;
    })}
    {comet !== null && comet > 0 && comet < 1 && (() => { const [x, y] = pointAt(pts, comet); return <circle cx={x} cy={y} r={width * 6} fill={`url(#halo-${color.replace('#', '')})`} />; })()}
  </g>;
};
/** 节点脉冲：周期扩散圈（平滑淡出，不闪） */
export const Pulse: React.FC<{x: number; y: number; color: string; on: number; r?: number; period?: number; phase?: number}> = ({x, y, color, on, r = 10, period = 42, phase = 0}) => {
  const f = useCurrentFrame();
  return <g opacity={on}>
    {[0, .5].map((o) => { const k = (((f + phase) / period + o) % 1); return <circle key={o} cx={x} cy={y} r={r + k * r * 4} fill="none" stroke={color} strokeWidth={2} opacity={(1 - k) * .7} />; })}
    <circle cx={x} cy={y} r={r * 2.6} fill={`url(#halo-${color.replace('#', '')})`} />
    <circle cx={x} cy={y} r={r} fill="#0B1220" stroke={color} strokeWidth={3} />
    <circle cx={x} cy={y} r={r * .42} fill={color} />
  </g>;
};
export const MapDefs: React.FC<{colors: string[]}> = ({colors}) => <defs>
  <filter id="mgGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
  {colors.map((c) => <radialGradient key={c} id={`halo-${c.replace('#', '')}`}><stop offset="0" stopColor={c} stopOpacity=".55" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}
</defs>;
/** 桥面小高光：路线描到桥时亮起（香槟金辉光 + 白色细芯），亮起后保持不闪 */
export const BridgeGlow: React.FC<{a: Pt; b: Pt; on: number}> = ({a, b, on}) => on <= 0 ? null : <g opacity={on}>
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={C.goldHi} strokeOpacity={.6} strokeWidth={36} filter="url(#mgGlow)" strokeLinecap="round" />
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#FFF6E0" strokeOpacity={.35} strokeWidth={14} strokeLinecap="round" />
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#FFFFFF" strokeOpacity={.9} strokeWidth={3} strokeLinecap="round" />
  {[a, b].map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={6} fill="#0B1220" stroke={C.goldHi} strokeWidth={2.5} />)}
</g>;
/** 实景卫星底（USGS 公有领域影像，调成深青夜色），放在世界层，随摄像机一起缩放，叠加线条不会错位 */
export const MapBase: React.FC<{dim?: number}> = ({dim = 0}) => <>
  <Img src={staticFile('art/satellite.jpg')} style={{position: 'absolute', left: -240, top: -135, width: 2400, height: 1350, filter: 'brightness(1.2)'}} />
  <div style={{position: 'absolute', left: -240, top: -135, width: 2400, height: 1350, background: `rgba(4,9,14,${.06 + dim * .8})`}} />
</>;
export const MAP_COLORS = [C.teal, C.gold, C.ice, C.ember, C.wine, '#FFFFFF'];
export const MapSvg: React.FC<{children: React.ReactNode}> = ({children}) =>
  <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}><MapDefs colors={MAP_COLORS} />{children}</svg>;
export const Label: React.FC<{x: number; y: number; text: string; color?: string; p: number; size?: number; anchor?: 'l' | 'c'}> = ({x, y, text, color, p, size = 26, anchor = 'l'}) =>
  <div style={{position: 'absolute', left: x, top: y, transform: `translate(${anchor === 'c' ? '-50%' : '0'}, ${(1 - p) * 10}px)`, opacity: p}}><Chip text={text} color={color} size={size} /></div>;
export {prog, TONE};
