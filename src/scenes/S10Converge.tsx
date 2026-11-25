import React from 'react';
import {Img, staticFile, useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {prog, track} from '../lib/motion';
import {S10, S10_CENTER, S10_N, S10_SUCK} from '../plan/plans';
import {C, F, ICE_TEXT} from '../theme';

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ICONS = Array.from({length: S10_N}, (_, i) => {
  const ang = (i / S10_N) * Math.PI * 2 + rnd() * .3;
  const r = 330 + rnd() * 640;
  return {x: S10_CENTER.x + Math.cos(ang) * r * 1.15, y: S10_CENTER.y + Math.sin(ang) * r * .62, z: -260 + rnd() * 420, size: 42 + rnd() * 34, delay: rnd() * S10_SUCK.spread};
});
const Person: React.FC<{s: number}> = ({s}) => <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="7" r="4.2" fill="rgba(214,228,255,.9)" /><path d="M3.5 22c0-5 3.8-8.2 8.5-8.2s8.5 3.2 8.5 8.2z" fill="rgba(214,228,255,.9)" /></svg>;
/** 内容参数：中心下方的数字和说明；num=null 时只显示说明（只换文字） */
export const S10Converge: React.FC<{num?: number | null; unit?: string; label?: string}> = ({num = 120, unit = '万', label = '人口净流入'}) => {
  const f = useCurrentFrame();
  const {x: cx, y: cy, d} = S10_CENTER;
  const io = track(f, S10.opacity.icons), co = track(f, S10.opacity.center);
  const absorbed = ICONS.filter((ic) => prog(f, S10_SUCK.from + ic.delay, S10_SUCK.dur, 'dive') >= 1).length / S10_N;
  const n = Math.round((num ?? 0) * prog(f, 44, 70, 'soft'));
  return <Stage plan={S10} bg="city" threeD bgDim={.1}>
    {ICONS.map((ic, i) => {
      const t = prog(f, S10_SUCK.from + ic.delay, S10_SUCK.dur, 'dive');
      const ex = cx + (ic.x - cx) * (1 - t), ey = cy + (ic.y - cy) * (1 - t);
      const o = io * (1 - Math.max(0, Math.min(1, (t - .55) / .45)));
      return <div key={i} style={{position: 'absolute', left: ex - ic.size / 2, top: ey - ic.size / 2, opacity: o, transform: `translateZ(${ic.z * (1 - t)}px) scale(${1 - .5 * t})`}}><Person s={ic.size} /></div>;
    })}
    <div style={{position: 'absolute', left: cx - d / 2, top: cy - d / 2, width: d, height: d, opacity: co, transform: `scale(${.92 + .08 * co})`}}>
      <svg width={d + 160} height={d + 160} style={{position: 'absolute', left: -80, top: -80, transform: `rotate(${f * .35}deg)`}}>
        <circle cx={(d + 160) / 2} cy={(d + 160) / 2} r={d / 2 + 62} fill="none" stroke="rgba(156,196,255,.45)" strokeWidth={2} strokeDasharray="2 12" strokeLinecap="round" />
      </svg>
      <div style={{position: 'absolute', inset: -26, borderRadius: '50%', border: '1.5px solid rgba(156,196,255,.3)', boxShadow: `0 0 ${20 + 50 * absorbed}px rgba(91,155,255,${.15 + .35 * absorbed})`}} />
      <div style={{position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', border: '2px solid rgba(236,244,255,.5)'}}>
        <Img src={staticFile('art/tower.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(.8) brightness(.9)'}} />
      </div>
    </div>
    <div style={{position: 'absolute', left: cx - 300, width: 600, top: cy + d / 2 + 36, textAlign: 'center', opacity: track(f, S10.opacity.num)}}>
      <span style={{fontFamily: F.num, fontWeight: 700, fontSize: 96, lineHeight: 1, color: 'transparent', backgroundImage: ICE_TEXT, backgroundClip: 'text', WebkitBackgroundClip: 'text'}}>{num == null ? '' : `+${n}`}</span>
      <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 40, color: C.gold, marginLeft: 8}}>{num == null ? '' : unit}</span>
      <div style={{fontFamily: F.cn, fontWeight: 700, fontSize: num == null ? 44 : 26, color: num == null ? C.text : C.mute, marginTop: num == null ? -60 : 10}}>{label}</div>
    </div>
  </Stage>;
};
