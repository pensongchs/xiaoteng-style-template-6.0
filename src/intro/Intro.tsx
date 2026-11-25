import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage, useCam} from '../lib/Stage';
import {En} from '../lib/ui';
import {C, F} from '../theme';
import {cl, prog} from '../mg/kit';
import {IT, TITLE, flyerDepth, glintAt, type IntroSpec} from '../plan/intro';
import {HOOK} from '../plan/script';
import {hanLen} from '../plan/textfit';
import type {Plan} from '../lib/motion';
import {BRAND} from '../brand';

const SILVER = 'linear-gradient(180deg,#FFFFFF 0%,#E8EEF6 38%,#9FB0C6 62%,#E4EAF2 78%,#7D8DA4 100%)';
const GOLDM = 'linear-gradient(180deg,#FFF8E6 0%,#F6E2B4 35%,#C9A35E 60%,#F3DFB2 78%,#8E6C34 100%)';
/** 景深：根据摄像机 z 推导（不是元素自己漂） */
const depth = (camZ: number, d: number) => { const Z = camZ - d; return {Z, op: cl((Z + 3000) / 600) * cl((1350 - Z) / 350), blur: Math.max(0, Math.abs(Z) / 300 - .5)}; };
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const Intro: React.FC<{plan: Plan; spec: IntroSpec}> = ({plan, spec}) => {
  const f = useCurrentFrame(), cam = useCam(plan), chars = [...spec.title], n = chars.length, W = n * TITLE.size, x0 = 960 - W / 2;
  // 时间表见 src/plan/intro.ts IT（v6.0.1 压缩：标题 66 帧落定，慢漂中段二次扫光）
  const g2 = glintAt(plan.duration), sweep = f < g2 ? prog(f, IT.sweepAt, IT.sweepLen, 'pan') : prog(f, g2, IT.glintLen, 'pan'), rule = prog(f, IT.ruleAt, IT.ruleLen, 'push'), en = prog(f, IT.enAt, IT.enLen, 'soft');
  // v6.0.2 首屏钩子：0 帧就在（首屏即钩子），HOOK.slam 帧砸到位（hit 音效峰值对齐），HOOK.out 起随镜头前飞冲过镜头淡出；屏幕层，不进 3D 世界
  const hk = spec.hookCard, slam = prog(f, 0, HOOK.slam, 'push'), out = prog(f, HOOK.out, HOOK.outLen, 'dive'), hkOp = f < HOOK.out ? 1 : 1 - out;
  const hkSize = hk ? Math.min(HOOK.size, Math.floor(1560 / Math.max(1, hanLen(hk) + ((hk.match(/[\x00-\x7F]/g) ?? []).length * .55)))) : 0;
  const hud = hk && f < HOOK.out + HOOK.outLen ? <>
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 46% at 50% 50%, rgba(5,9,16,.62), rgba(5,9,16,.18) 70%, rgba(5,9,16,0))', opacity: hkOp}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 540 - hkSize * .72, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: hkOp,
      transform: `scale(${(1.16 - .16 * slam) * (1 + 1.4 * out)})`, filter: `blur(${out * 14}px)`, transformOrigin: '50% 50%'}}>
      <span style={{fontFamily: F.head, fontSize: hkSize, lineHeight: 1.12, whiteSpace: 'nowrap', backgroundImage: GOLDM, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
        filter: 'drop-shadow(0 2px 0 rgba(255,255,255,.18)) drop-shadow(0 22px 34px rgba(0,0,0,.7)) drop-shadow(0 0 18px rgba(226,194,133,.3))'}}>{hk}</span>
      <div style={{marginTop: 18, width: 420 * slam, height: 2, background: 'linear-gradient(90deg, rgba(226,194,133,0), #E2C285 20%, #FFF2D0 50%, #E2C285 80%, rgba(226,194,133,0))'}} />
    </div>
  </> : undefined;
  return <Stage plan={plan} bg="night" threeD bgDim={.08} hud={hud}>
    {/* 速度感：光尘按深度分布，随镜头前飞掠过 */}
    {Array.from({length: 70}, (_, i) => { const d = 200 + rnd(i) * 3200, {op, Z} = depth(cam.z, d); const x = 960 + (rnd(i + 99) - .5) * 2600, y = 540 + (rnd(i + 199) - .5) * 1500;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 5, height: 5, borderRadius: 3, boxShadow: '0 0 8px rgba(220,234,255,.8)', background: i % 5 === 0 ? C.goldHi : '#DCEAFF', opacity: op * .6 * cl((Z + 2000) / 800), transform: `translateZ(${-d}px)`}} />; })}
    {/* 掠过的关键词卡 */}
    {spec.flyers.map((y, i) => { const yd = flyerDepth(i, spec.flyers.length), {op, blur} = depth(cam.z, yd); return <div key={i} style={{position: 'absolute', left: y.x, top: y.y, transform: `translate(-50%,-50%) translateZ(${-yd}px)`, opacity: op, filter: `blur(${blur}px)`}}>
      <div style={{padding: '18px 34px', borderRadius: 22, background: 'linear-gradient(158deg, rgba(38,54,82,.86), rgba(12,18,31,.9))', border: `1px solid ${y.gold ? 'rgba(226,194,133,.5)' : 'rgba(188,214,255,.2)'}`, boxShadow: '0 30px 60px rgba(0,0,0,.5)'}}>
        <span style={{fontFamily: F.head, fontSize: 64, backgroundImage: y.gold ? GOLDM : SILVER, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', whiteSpace: 'nowrap'}}>{y.t}</span></div></div>; })}
    {/* 标题：质感金属字，逐字从前方落位 + 扫光 + 金线展开 */}
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translateZ(${-TITLE.z}px)`, transformStyle: 'preserve-3d'}}>
      <div style={{position: 'absolute', left: 960 - 700, top: TITLE.y - 330, width: 1400, height: 660, background: 'radial-gradient(ellipse at center, rgba(226,194,133,.16), rgba(226,194,133,0) 60%)', opacity: prog(f, IT.glowAt, 26, 'soft')}} />
      {chars.map((ch, i) => { const p = prog(f, IT.titleAt + i * IT.titleStep, IT.titleLen, 'push'), gold = i >= spec.goldFrom && i < spec.goldTo; return <div key={i} style={{position: 'absolute', left: x0 + i * TITLE.size, top: TITLE.y - TITLE.size * .62, width: TITLE.size, textAlign: 'center',
        transform: `translateZ(${(1 - p) * 600}px)`, opacity: cl(p * 1.6), filter: `blur(${(1 - p) * 10}px)`}}>
        <span style={{position: 'relative', fontFamily: F.head, fontSize: TITLE.size, lineHeight: 1.1, backgroundImage: gold ? GOLDM : SILVER, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
          filter: `drop-shadow(0 2px 0 rgba(255,255,255,.18)) drop-shadow(0 22px 34px rgba(0,0,0,.65))${gold ? ' drop-shadow(0 0 18px rgba(226,194,133,.35))' : ''}`}}>{ch}</span>
        <span style={{position: 'absolute', left: 0, right: 0, top: 0, fontFamily: F.head, fontSize: TITLE.size, lineHeight: 1.1, color: 'transparent', WebkitBackgroundClip: 'text', backgroundClip: 'text',
          backgroundImage: 'linear-gradient(105deg, rgba(255,255,255,0) 40%, rgba(255,255,255,.95) 50%, rgba(255,255,255,0) 60%)', backgroundSize: `${W * 1.6}px 100%`, backgroundPosition: `${-(x0 + i * TITLE.size - x0) + (-W * .6 + sweep * W * 1.8)}px 0`, backgroundRepeat: 'no-repeat', opacity: sweep > 0 && sweep < 1 ? 1 : 0}}>{ch}</span>
      </div>; })}
      <div style={{position: 'absolute', left: 960 - (W / 2 + 40) * rule, top: TITLE.y + TITLE.size * .58, width: (W + 80) * rule, height: 2, background: 'linear-gradient(90deg, rgba(226,194,133,0), #E2C285 20%, #FFF2D0 50%, #E2C285 80%, rgba(226,194,133,0))'}} />
      <div style={{position: 'absolute', left: 0, width: 1920, top: TITLE.y - TITLE.size * .95, textAlign: 'center', opacity: en, transform: `translateY(${(1 - en) * 10}px)`}}><En size={22} color={C.gold} spacing={8}>{spec.en}</En></div>
      {BRAND.tagline && <div style={{position: 'absolute', left: 0, width: 1920, top: TITLE.y + TITLE.size * .72, textAlign: 'center', opacity: en}}><En size={18} color="rgba(214,226,244,.55)" spacing={6}>{BRAND.tagline}</En></div>}
    </div>
  </Stage>;
};
