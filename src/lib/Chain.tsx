import React from 'react';
import {AbsoluteFill, Freeze, Html5Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {camAt, camTracks, prog, type Plan} from './motion';
import {BgOverride, LayerFx, NoSubs, Subs} from './Stage';
import {layerCss, moveFx, openFocus, shotMoveAt, type Fx, type SR} from '../plan/camfx';
import {clearAt, clearSrc, CLEAR} from '../plan/clear';
import {DustLayer, GlintWin} from './glow';
import {glintWindow} from '../plan/glint';
import {ClearPins} from './ClearPins';
import {BG_TAGS} from '../plan/bgmap';
import {DRIFT_RATE, shotLen, type Shot, type Trans} from '../plan/reel';
import {COMP} from '../registry';
import {C, F} from '../theme';

const cl = (v: number) => Math.max(0, Math.min(1, v));
/** 把上一镜的世界坐标焦点换到屏幕坐标（取上一镜最后一帧的摄像机） */
const toScreen = (s: Shot, at: NonNullable<Trans['at']>) => {
  const c = camAt(s.plan.duration - 1, camTracks(s.plan));
  const x = 960 + (at.x - c.x) * c.s, y = 540 + (at.y - c.y) * c.s;
  return {x, y, w: (at.w ?? 0) * c.s, h: (at.h ?? 0) * c.s};
};
const sr = (r: {x: number; y: number; w: number; h: number}): SR => r;
/** v6.0.3：一镜在某帧的分层变换（过渡预设 + 整镜运镜 + 清晰窗），渲染和 plan:check 共用 */
export const shotFx = (shots: Shot[], i: number, f: number) => {
  const s = shots[i], dur = shotLen(s), inT = i ? s.inTrans : undefined, nx = shots[i + 1], outT = nx?.inTrans;
  let fx: Fx | undefined;
  if (inT && s.move && f < inT.len) { const a = inT.at ? sr(toScreen(shots[i - 1], inT.at)) : undefined; fx = moveFx(s.move, 'in', f / inT.len, a, openFocus(s, inT.len)); }
  if (outT && nx.move && f >= dur - outT.len) { const a = outT.at ? sr(toScreen(s, outT.at)) : undefined; const o = moveFx(nx.move, 'out', (f - (dur - outT.len)) / outT.len, a, openFocus(nx, outT.len)); fx = fx ? {...o, outerOp: o.outerOp * fx.outerOp} : o; }
  return {fx, sm: shotMoveAt(s.shotMove, f, dur), c: clearAt(f, s.clear)};
};
export const chainStarts = (shots: Shot[]) => { const st: number[] = []; let t = 0; shots.forEach((s, i) => { if (i) t -= s.inTrans!.len; st.push(t); t += shotLen(s); }); return {st, total: t}; };

const Wrap: React.FC<{shots: Shot[]; i: number; label?: string}> = ({shots, i, label}) => {
  const f = useCurrentFrame(), s = shots[i], dur = shotLen(s), Comp = COMP[s.comp ?? s.plan.id] as React.FC<Record<string, unknown>>, trim = s.trim ?? 0;
  const inT = i ? s.inTrans : undefined, outT = shots[i + 1]?.inTrans;
  let tf = '', origin = '960px 540px', op = 1, clip: string | undefined, filt: string | undefined;
  const {fx, sm, c} = shotFx(shots, i, f);
  if (inT && f < inT.len && !s.move) {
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
  if (outT && f >= dur - outT.len && !shots[i + 1].move) {
    const fo = outT.at ? toScreen(s, outT.at) : {x: 960, y: 540, w: 0, h: 0}, t0 = dur - outT.len;
    if (outT.kind === 'expand') { const q = prog(f, t0, outT.len, 'soft'); tf = `scale(${1 + .15 * q})`; origin = `${fo.x + fo.w / 2}px ${fo.y + fo.h / 2}px`; filt = `brightness(${1 - .45 * q})`; }
    else if (outT.kind === 'cross') { const q = prog(f, t0, outT.len, 'dive'); tf = `scale(${1 + 2.2 * q})`; origin = `${fo.x}px ${fo.y}px`; op = 1 - cl((q - .3) / .7); }
    else if (outT.kind === 'gather') { const q = prog(f, t0, outT.len, 'dive'); tf = `scale(${1 - .85 * q})`; origin = `${fo.x}px ${fo.y}px`; op = 1 - q; }
    else if (outT.kind === 'pan') { const q = prog(f, t0, outT.len, 'pan'); tf = `translateX(${-q * 1152}px)`; op = 1 - q; }
  }
  // 静止段：定格中 + 组件播完后，单向慢推（只放大不回退）
  const held = s.hold ? Math.max(0, Math.min(f, s.hold.at + s.hold.len) - s.hold.at) : 0, cf = f + trim - held;
  const still = held + Math.max(0, cf - s.plan.duration + 1), dz = 1 + DRIFT_RATE * still;
  const bd = s.badge, bo = bd ? prog(f, (inT?.len ?? 0), 14, 'soft') : 0;
  // v6.0.3 分层：world = 过渡预设 × 整镜运镜 × 清晰窗（退后 + 失焦 + 淡出）；bg = 过渡视差 + 整镜运镜 .3 视差 + 清晰版交叉
  const wl = fx ? layerCss(fx.world) : undefined, bl = fx ? layerCss(fx.bg) : undefined;
  const smTf = sm.s !== 1 || sm.x || sm.rz || sm.ry ? `translate(${sm.x.toFixed(2)}px,0px) translate(960px,520px) perspective(2200px) rotateY(${sm.ry.toFixed(3)}deg) rotate(${sm.rz.toFixed(3)}deg) scale(${(sm.s * (1 - CLEAR.worldBack * c)).toFixed(5)}) translate(-960px,-520px)` : c ? `translate(960px,520px) scale(${(1 - CLEAR.worldBack * c).toFixed(5)}) translate(-960px,-520px)` : '';
  const wBlur = (fx?.world.blur ?? 0) + CLEAR.worldBlur * c;
  const layer = (fx || smTf || c) ? {world: {transform: `${wl?.transform ?? ''} ${smTf}`.trim() || undefined, transformOrigin: '0 0', filter: wBlur > .05 ? `blur(${wBlur.toFixed(2)}px)` : undefined, opacity: (fx?.world.op ?? 1) * (1 - c), clipPath: wl?.clipPath},
    bg: {transform: `${bl?.transform ?? ''} translate(${(sm.x * .3).toFixed(2)}px,0px)`, transformOrigin: '0 0'}, clear: c > 0 && s.bgSrc ? {src: clearSrc(s.bgSrc), c} : undefined} : undefined;
  if (fx) op = fx.outerOp;
  return <AbsoluteFill style={{transform: tf || undefined, transformOrigin: origin, opacity: op, clipPath: clip, filter: filt}}>
    <AbsoluteFill style={{transform: still ? `scale(${dz})` : undefined, transformOrigin: '960px 500px'}}>
    <GlintWin.Provider value={glintWindow(trim, dur, s.hold?.len ?? 0, s.inTrans?.len ?? 0, shots[i + 1]?.inTrans?.len ?? 0)}><LayerFx.Provider value={layer}><NoSubs.Provider value><BgOverride.Provider value={s.bgSrc && s.bg ? {src: s.bgSrc, dim: BG_TAGS[s.bg].dim, clock: f + trim} : undefined}>{s.hold && f >= s.hold.at && f < s.hold.at + s.hold.len
      ? <Freeze frame={s.hold.at + trim}><Comp {...(s.comp ? {plan: s.plan} : {})} {...(s.props ?? {})} /></Freeze>
      : <Sequence from={-trim + (s.hold && f >= s.hold.at ? s.hold.len : 0)} layout="none"><Comp {...(s.comp ? {plan: s.plan} : {})} {...(s.props ?? {})} /></Sequence>}</BgOverride.Provider></NoSubs.Provider></LayerFx.Provider></GlintWin.Provider>
    </AbsoluteFill>
    {(s.move || shots[i + 1]?.move) && <DustLayer seed={i * 7 + 3} fx={{x: (fx?.dust.x ?? 0) + sm.x * 1.5, y: fx?.dust.y ?? 0, s: fx?.dust.s ?? 1}} on={1 - .5 * c} />}
    {s.clear && c > 0 && <ClearPins win={s.clear} c={c} />}
    {bd && <div style={{position: 'absolute', left: 64, top: 48, display: 'flex', alignItems: 'baseline', gap: 14, opacity: bo, transform: `translateY(${(1 - bo) * -10}px)`}}>
      <span style={{fontFamily: F.num, fontWeight: 700, fontSize: 40, color: C.gold}}>{bd.n}<span style={{fontSize: 24, color: C.mute}}>{` / ${bd.of}`}</span></span>
      <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 24, color: C.text, letterSpacing: 2}}>{bd.cn}</span></div>}
    {label && <div style={{position: 'absolute', left: 64, top: 48, display: 'flex', gap: 14, alignItems: 'baseline', fontFamily: F.cn, fontWeight: 700, fontSize: 22, color: C.mute}}>
      <span style={{fontFamily: F.num, color: C.gold, fontSize: 24}}>{label.split(' ')[0]}</span>{label.split(' ').slice(1).join(' ')}</div>}
  </AbsoluteFill>;
};
/** 串联：各镜按衔接重叠；字幕由外层按「衔接中点」切换，始终单行。
 *  subs（口播期）：整条片的字幕按音频时间码（绝对帧）显示，不再跟镜头走；audio：本期原声 */
export const Chain: React.FC<{shots: Shot[]; labels?: string[]; subs?: Plan['subs']; audio?: string; sfx?: {frame: number; src: string; gainDb: number; skip?: number}[]}> = ({shots, labels, subs, audio, sfx}) => {
  const f = useCurrentFrame(), {st} = chainStarts(shots);
  let k = 0;
  for (let i = 1; i < shots.length; i++) if (f >= st[i] + shots[i].inTrans!.len / 2) k = i;
  return <AbsoluteFill style={{background: C.bg}}>
    {shots.map((s, i) => <Sequence key={i} from={st[i]} durationInFrames={shotLen(s)}><Wrap shots={shots} i={i} label={labels?.[i]} /></Sequence>)}
    {subs ? <Subs plan={{...shots[0].plan, subs}} frame={f} /> : <Subs plan={shots[k].subs ? {...shots[k].plan, subs: shots[k].subs!} : shots[k].plan} frame={f - st[k] + (shots[k].trim ?? 0)} />}
    {audio && <Html5Audio src={staticFile(audio)} />}
    {sfx?.map((e, i) => <Sequence key={`sfx${i}`} from={e.frame} layout="none"><Html5Audio src={staticFile(e.src)} volume={Math.pow(10, e.gainDb / 20)} {...(e.skip ? {trimBefore: e.skip} : {})} /></Sequence>)}
  </AbsoluteFill>;
};
