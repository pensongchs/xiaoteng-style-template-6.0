import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {camAt, camTracks, prog} from './motion';
import {BgOverride, NoSubs, Subs} from './Stage';
import {BG_TAGS} from '../plan/bgmap';
import {shotLen, type Shot, type Trans} from '../plan/reel';
import {COMP} from '../registry';
import {C, F} from '../theme';

const cl = (v: number) => Math.max(0, Math.min(1, v));
/** 把上一镜的世界坐标焦点换到屏幕坐标（取上一镜最后一帧的摄像机） */
const toScreen = (s: Shot, at: NonNullable<Trans['at']>) => {
  const c = camAt(s.plan.duration - 1, camTracks(s.plan));
  const x = 960 + (at.x - c.x) * c.s, y = 540 + (at.y - c.y) * c.s;
  return {x, y, w: (at.w ?? 0) * c.s, h: (at.h ?? 0) * c.s};
};
export const chainStarts = (shots: Shot[]) => { const st: number[] = []; let t = 0; shots.forEach((s, i) => { if (i) t -= s.inTrans!.len; st.push(t); t += shotLen(s); }); return {st, total: t}; };

const Wrap: React.FC<{shots: Shot[]; i: number; label?: string}> = ({shots, i, label}) => {
  const f = useCurrentFrame(), s = shots[i], dur = shotLen(s), Comp = COMP[s.comp ?? s.plan.id] as React.FC<Record<string, unknown>>, trim = s.trim ?? 0;
  const inT = i ? s.inTrans : undefined, outT = shots[i + 1]?.inTrans;
  let tf = '', origin = '960px 540px', op = 1, clip: string | undefined, filt: string | undefined;
  if (inT && f < inT.len) {
    const fo = inT.at ? toScreen(shots[i - 1], inT.at) : {x: 960, y: 540, w: 0, h: 0};
    if (inT.kind === 'expand') {
      const p = prog(f, 0, inT.len, 'push'), x0 = fo.x, y0 = fo.y;
      clip = `inset(${y0 * (1 - p)}px ${(1920 - x0 - fo.w) * (1 - p)}px ${(1080 - y0 - fo.h) * (1 - p)}px ${x0 * (1 - p)}px round ${24 * (1 - p)}px)`;
      tf = `scale(${1.06 - .06 * p})`; origin = `${fo.x + fo.w / 2}px ${fo.y + fo.h / 2}px`; op = cl(p * 4);
    } else if (inT.kind === 'cross') {
      const p = prog(f, 0, inT.len, 'push'); tf = `scale(${1.25 - .25 * p})`; origin = `${fo.x}px ${fo.y}px`; op = cl(p / .6);
    } else if (inT.kind === 'gather') {
      const p = prog(f, 0, inT.len, 'push'); clip = `circle(${p * 2300}px at ${fo.x}px ${fo.y}px)`; tf = `scale(${.8 + .2 * p})`; origin = `${fo.x}px ${fo.y}px`; op = cl(p * 3);
    } else if (inT.kind === 'pan') {
      const p = prog(f, 0, inT.len, 'pan'); tf = `translateX(${(1 - p) * 1152}px)`; op = p;
    } else { op = prog(f, 0, inT.len, 'soft'); }
  }
  if (outT && f >= dur - outT.len) {
    const fo = outT.at ? toScreen(s, outT.at) : {x: 960, y: 540, w: 0, h: 0}, t0 = dur - outT.len;
    if (outT.kind === 'expand') { const q = prog(f, t0, outT.len, 'soft'); tf = `scale(${1 + .15 * q})`; origin = `${fo.x + fo.w / 2}px ${fo.y + fo.h / 2}px`; filt = `brightness(${1 - .45 * q})`; }
    else if (outT.kind === 'cross') { const q = prog(f, t0, outT.len, 'dive'); tf = `scale(${1 + 2.2 * q})`; origin = `${fo.x}px ${fo.y}px`; op = 1 - cl((q - .3) / .7); }
    else if (outT.kind === 'gather') { const q = prog(f, t0, outT.len, 'dive'); tf = `scale(${1 - .85 * q})`; origin = `${fo.x}px ${fo.y}px`; op = 1 - q; }
    else if (outT.kind === 'pan') { const q = prog(f, t0, outT.len, 'pan'); tf = `translateX(${-q * 1152}px)`; op = 1 - q; }
  }
  return <AbsoluteFill style={{transform: tf || undefined, transformOrigin: origin, opacity: op, clipPath: clip, filter: filt}}>
    <NoSubs.Provider value><BgOverride.Provider value={s.bgSrc && s.bg ? {src: s.bgSrc, dim: BG_TAGS[s.bg].dim} : undefined}><Sequence from={-trim} layout="none"><Comp {...(s.comp ? {plan: s.plan, ...s.props} : {})} /></Sequence></BgOverride.Provider></NoSubs.Provider>
    {label && <div style={{position: 'absolute', left: 64, top: 48, display: 'flex', gap: 14, alignItems: 'baseline', fontFamily: F.cn, fontWeight: 700, fontSize: 22, color: C.mute}}>
      <span style={{fontFamily: F.num, color: C.gold, fontSize: 24}}>{label.split(' ')[0]}</span>{label.split(' ').slice(1).join(' ')}</div>}
  </AbsoluteFill>;
};
/** 串联：各镜按衔接重叠；字幕由外层按「衔接中点」切换，始终单行 */
export const Chain: React.FC<{shots: Shot[]; labels?: string[]}> = ({shots, labels}) => {
  const f = useCurrentFrame(), {st} = chainStarts(shots);
  let k = 0;
  for (let i = 1; i < shots.length; i++) if (f >= st[i] + shots[i].inTrans!.len / 2) k = i;
  return <AbsoluteFill style={{background: C.bg}}>
    {shots.map((s, i) => <Sequence key={i} from={st[i]} durationInFrames={shotLen(s)}><Wrap shots={shots} i={i} label={labels?.[i]} /></Sequence>)}
    <Subs plan={shots[k].subs ? {...shots[k].plan, subs: shots[k].subs!} : shots[k].plan} frame={f - st[k] + (shots[k].trim ?? 0)} />
  </AbsoluteFill>;
};
