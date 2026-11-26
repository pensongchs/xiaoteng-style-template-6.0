import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Kicker, Txt, GradText} from '../lib/ui';
import {track, type Plan} from '../lib/motion';
import {C, F, GOLD_TEXT, ICE_TEXT, type Tone} from '../theme';
import {Card, rise} from '../mg/kit';
import {BOX} from '../plan/pe';
export const EMBER_TEXT = 'linear-gradient(180deg,#FFF0E4 0%,#FFB27F 45%,#D86A2C 100%)';
export const TEAL_TEXT = 'linear-gradient(180deg,#E6FFF9 0%,#8EE6D5 50%,#2E9C89 100%)';
export const WINE_TEXT = 'linear-gradient(180deg,#FBE0E6 0%,#E07A8E 50%,#9C3550 100%)';
export {GOLD_TEXT, ICE_TEXT};
/** 房产元素主卡：固定 BOX，左上角标题；children 用卡内坐标（0..1200 × 0..640） */
export const Panel: React.FC<{plan: Plan; en: string; cn: string; tone?: Tone; color?: string; gold?: number; glint?: number; children: React.ReactNode}> = ({plan, en, cn, tone = 'navy', color = C.gold, gold, glint, children}) => {
  const f = useCurrentFrame(), e = track(f, plan.opacity.card);
  return <Card x={BOX.x} y={BOX.y} w={BOX.w} h={BOX.h} tone={tone} gold={gold} glint={glint} style={rise(e)}>
    <Kicker en={en} cn={cn} color={color} style={{position: 'absolute', left: 48, top: 40}} />
    {children}
  </Card>;
};
export const Num: React.FC<{v: string; u?: string; size?: number; grad?: string; uc?: string; style?: React.CSSProperties}> = ({v, u, size = 72, grad = ICE_TEXT, uc = C.mute, style}) =>
  <div style={{display: 'flex', alignItems: 'baseline', gap: 6, ...style}}><GradText size={size} grad={grad}>{v}</GradText>{u && <Txt size={size * .36} color={uc}>{u}</Txt>}</div>;
export const Abs: React.FC<{x: number; y: number; children: React.ReactNode; style?: React.CSSProperties}> = ({x, y, children, style}) => <div style={{position: 'absolute', left: x, top: y, ...style}}>{children}</div>;
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
export {F};
