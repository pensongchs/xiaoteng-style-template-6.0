import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Stage, useCam} from '../lib/Stage';
import {En, Metal} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {S2, S2_GAP, S2_MAP} from '../plan/plans';
import {C, F} from '../theme';
import {RM_BRIDGES, S2_LINES, S2_STATIONS} from '../plan/geo';

// 三条线的折线点在 plan/geo.ts（过河只走底图上的桥，plan:check 检查）
const LINES = S2_LINES.map((r, i) => ({c: [C.ice, C.teal, 'rgba(236,244,255,.85)'][i], pts: r.pts, st: S2_STATIONS[i], br: r.bridges}));
const HOME = {x: 960, y: 560};
const Chip: React.FC<{x: number; y: number; dot: string; text: string; o: number}> = ({x, y, dot, text, o}) =>
  <div style={{position: 'absolute', left: x, top: y, opacity: o, transform: `translateY(${(1 - o) * 10}px)`, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 22px',
    borderRadius: 999, background: 'rgba(12,20,34,.82)', border: '1px solid rgba(188,214,255,.22)', boxShadow: '0 10px 24px rgba(0,0,0,.4)'}}>
    <div style={{width: 10, height: 10, borderRadius: 5, background: dot, boxShadow: `0 0 10px ${dot}`}} />
    <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 28, color: C.text, whiteSpace: 'nowrap'}}>{text}</span>
  </div>;

const MapLayer: React.FC = () => {
  const f = useCurrentFrame();
  const o = track(f, S2.opacity.map);
  if (o <= 0) return null;
  const st = prog(f, S2_MAP.in, S2_MAP.settle - S2_MAP.in, 'push');
  const lp = prog(f, S2_MAP.lines[0], S2_MAP.lines[1] - S2_MAP.lines[0], 'soft');
  const pin = track(f, S2.opacity.pin);
  const ring = prog(f, 100, 22, 'push');
  return <AbsoluteFill style={{perspective: 1600, opacity: o}}>
    <AbsoluteFill style={{transform: `rotateX(${20 * (1 - st)}deg) scale(${1 + .5 * (1 - st)})`, transformOrigin: `${HOME.x}px ${HOME.y}px`}}>
      <Img src={staticFile('art/roadmap_base.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
      <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
        <defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter></defs>
        {[380, 180].map((r, i) => <circle key={r} cx={HOME.x} cy={HOME.y} r={r * ring} fill={i ? 'rgba(156,196,255,.05)' : 'none'} stroke="rgba(156,196,255,.38)" strokeWidth={1.5} strokeDasharray="4 8" />)}
        {LINES.map((l, i) => {
          const d = 'M ' + l.pts.map((p) => p.join(' ')).join(' L ');
          const p = Math.min(1, lp * 1.15 - i * .08);
          return <g key={i}>
            <path d={d} pathLength={1} fill="none" stroke={l.c} strokeOpacity={.35} strokeWidth={14} filter="url(#glow)" strokeDasharray="1 1" strokeDashoffset={1 - Math.max(0, p)} strokeLinejoin="round" />
            <path d={d} pathLength={1} fill="none" stroke={l.c} strokeWidth={5} strokeDasharray="1 1" strokeDashoffset={1 - Math.max(0, p)} strokeLinejoin="round" strokeLinecap="round" />
            {l.st.map(([x, y], j) => <circle key={j} cx={x} cy={y} r={7} fill="#0B1220" stroke={l.c} strokeWidth={3} opacity={p >= .25 + j * .18 ? 1 : 0} />)}
          </g>;
        })}
        {RM_BRIDGES.filter((b) => LINES.some((l) => l.br.includes(b.id))).map((b) => <g key={b.id} opacity={Math.max(0, Math.min(1, lp * 1.15 - .2))}>
          <line x1={b.a[0]} y1={b.a[1]} x2={b.b[0]} y2={b.b[1]} stroke={C.goldHi} strokeOpacity={.6} strokeWidth={36} filter="url(#glow)" strokeLinecap="round" />
          <line x1={b.a[0]} y1={b.a[1]} x2={b.b[0]} y2={b.b[1]} stroke="#FFF6E0" strokeOpacity={.35} strokeWidth={14} strokeLinecap="round" />
          <line x1={b.a[0]} y1={b.a[1]} x2={b.b[0]} y2={b.b[1]} stroke="#FFFFFF" strokeOpacity={.9} strokeWidth={3} strokeLinecap="round" />
          {[b.a, b.b].map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={6} fill="#0B1220" stroke={C.goldHi} strokeWidth={2.5} />)}
        </g>)}
        <g transform={`translate(${HOME.x} ${HOME.y}) scale(${pin})`}>
          <circle r={30} fill="rgba(156,196,255,.18)" />
          <circle r={15} fill="#0B1220" stroke={C.iceHi} strokeWidth={4} />
          <circle r={6} fill={C.iceHi} />
        </g>
      </svg>
      <Chip x={1000} y={470} dot={C.teal} text="地铁 · 步行 6 分钟" o={track(f, S2.opacity.label1)} />
      <Chip x={1010} y={640} dot={C.ice} text="主干道 · 1.2 km" o={track(f, S2.opacity.label2)} />
    </AbsoluteFill>
  </AbsoluteFill>;
};

export const S2WordToMap: React.FC = () => {
  const f = useCurrentFrame();
  const wo = track(f, S2.opacity.word), go = track(f, S2.opacity.grid);
  // 穿字时字面随镜头放大单调压暗，避免大面积亮笔画铺满屏造成白闪
  const s = useCam(S2).s, dark = Math.max(0, Math.min(1, (s - 1.3) / 1.6));
  return <Stage plan={S2} bg="void" hud={<>
      <MapLayer />
      <div style={{position: 'absolute', left: 96, top: 72, opacity: track(f, S2.opacity.label1), display: 'flex', alignItems: 'baseline', gap: 16}}>
        <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 34, color: C.text}}>交通</span><En size={17} color="rgba(156,196,255,.7)">TRANSPORT</En>
      </div>
    </>}>
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: go}}>
      <defs><radialGradient id="gm" cx="50%" cy="48%" r="55%"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id="m"><rect width="1920" height="1080" fill="url(#gm)" /></mask></defs>
      <g mask="url(#m)" stroke="rgba(156,196,255,.10)" strokeWidth={1}>
        {Array.from({length: 25}, (_, i) => <line key={'v' + i} x1={i * 80} y1={0} x2={i * 80} y2={1080} />)}
        {Array.from({length: 14}, (_, i) => <line key={'h' + i} x1={0} y1={i * 80 + 40} x2={1920} y2={i * 80 + 40} />)}
      </g>
    </svg>
    <div style={{position: 'absolute', left: 0, right: 0, top: S2_GAP.y - 175, display: 'flex', justifyContent: 'center', gap: 80, opacity: wo}}>
      {['交', '通'].map((ch) => <div key={ch} style={{position: 'relative', width: 300, display: 'flex', justifyContent: 'center'}}>
        <div style={{opacity: 1 - dark}}><Metal size={300} spacing={0}>{ch}</Metal></div>
        {/* 穿字时冷色深蓝字面接替亮银字面（不是压灰），大面积笔画铺屏也不白闪 */}
        <div style={{position: 'absolute', top: 0, opacity: dark, fontFamily: 'Headline', fontSize: 300, lineHeight: 1.1, color: 'transparent', backgroundImage: 'linear-gradient(180deg,#5D86C2 0%,#2E4F82 55%,#1A3159 100%)', backgroundClip: 'text', WebkitBackgroundClip: 'text'}}>{ch}</div>
      </div>)}
    </div>
    <En size={22} color="rgba(156,196,255,.6)" style={{position: 'absolute', left: 0, right: 0, top: S2_GAP.y + 180, textAlign: 'center', opacity: track(f, S2.opacity.en)}}>TRANSPORT</En>
  </Stage>;
};
