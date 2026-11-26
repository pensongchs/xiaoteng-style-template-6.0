import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, F, GLASS, ICE_TEXT, TONE, type Tone} from '../theme';
import {EdgeFlow, rimShadow, SweepGlint, useGlintK} from './glow';
import {bigFrame} from '../plan/glint';
import {GLOW} from '../plan/glow';
/** 冰蓝银金属字：渐变字面 + 下层暗影位移，不描边不扫光。 */
export const Metal: React.FC<{children: React.ReactNode; size: number; font?: string; style?: React.CSSProperties; spacing?: number}> = ({children, size, font = F.head, style, spacing = 2}) =>
  <div style={{position: 'relative', fontFamily: font, fontWeight: font === F.head ? 400 : 700, fontSize: size, lineHeight: 1.1, letterSpacing: spacing, whiteSpace: 'nowrap', ...style}}>
    <div aria-hidden style={{position: 'absolute', inset: 0, color: '#0B1A2E', transform: `translate(${size * .012}px, ${size * .03}px)`, textShadow: `0 ${size * .08}px ${size * .16}px rgba(0,0,0,.55)`}}>{children}</div>
    <div style={{position: 'relative', color: 'transparent', backgroundImage: ICE_TEXT, backgroundClip: 'text', WebkitBackgroundClip: 'text'}}>{children}</div>
  </div>;
export const En: React.FC<{children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties; spacing?: number}> = ({children, size = 20, color = C.faint, style, spacing}) =>
  <div style={{fontFamily: F.en, fontWeight: 700, fontSize: size, letterSpacing: spacing ?? size * .32, color, whiteSpace: 'nowrap', textTransform: 'uppercase', ...style}}>{children}</div>;
export const Kicker: React.FC<{en: string; cn: string; color?: string; style?: React.CSSProperties}> = ({en, cn, color = C.ice, style}) =>
  <div style={{display: 'flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap', ...style}}>
    <div style={{width: 6, height: 6, borderRadius: 3, background: color, boxShadow: `0 0 10px ${color}`}} />
    <span style={{fontFamily: F.en, fontWeight: 700, fontSize: 17, letterSpacing: 4, color}}>{en}</span>
    <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 20, color: C.mute}}>{cn}</span>
  </div>;
/** 玻璃卡：tone 决定渐变底与强调色；gold>0 时出现强调色细描边（重点态）。radius 与内饰线同心。 */
export const Glass: React.FC<{w: number; h: number; r?: number; gold?: number; glint?: number; tone?: Tone; children?: React.ReactNode; style?: React.CSSProperties}> = ({w, h, r = 28, gold = 0, glint, tone = 'navy', children, style}) => {
  const T = TONE[tone];
  // v6.0.3 光效：只在重点态（gold>0）出现，强度随 gold——描边流光 + 进入重点态时扫光一次（glint，t190u）+ 外缘辉光（GLOW 上限内，金 / 冰蓝）
  const gk = useGlintK(glint);
  const g = Math.max(0, Math.min(1, gold)), gc = tone === 'navy' || tone === 'deep' ? 'goldHi' as const : tone === 'gold' ? 'goldHi' as const : 'iceHi' as const, ph = Math.round((w * 7 + h * 3) % 97);
  return <div style={{position: 'relative', width: w, height: h, borderRadius: r, overflow: 'hidden', ...GLASS, background: T.bg, border: `1px solid ${T.edge}`, ...(g > 0 ? {boxShadow: `${GLASS.boxShadow}, ${rimShadow(g, gc === 'goldHi' ? 'gold' : 'ice')}`} : {}), ...style}}>
    <div aria-hidden style={{position: 'absolute', inset: 10, borderRadius: r - 10, border: '1px solid rgba(255,255,255,0.05)'}} />
    <div aria-hidden style={{position: 'absolute', left: 0, right: 0, top: 0, height: '45%', background: 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0))'}} />
    {children}
    {gold > 0 && <div aria-hidden style={{position: 'absolute', inset: 0, borderRadius: r, border: `1.5px solid ${tone === 'navy' || tone === 'deep' ? C.gold : T.acc}`, opacity: gold, boxShadow: `inset 0 0 22px rgba(226,194,133,0.10)`}} />}
    {g > .3 && <>{gk >= 0 && <SweepGlint r={r} on={g} k={gk} color={gc} />}<EdgeFlow r={r} on={g} phase={ph} color={gc} /></>}
  </div>;
};
export const Photo: React.FC<{src: string; w: number; h: number; r?: number; style?: React.CSSProperties; pos?: string}> = ({src, w, h, r = 18, style, pos = 'center'}) =>
  <div style={{position: 'absolute', width: w, height: h, borderRadius: r, overflow: 'hidden', boxShadow: '0 14px 30px rgba(2,6,14,.45)', ...style}}>
    <Img src={staticFile(`art/${src}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, filter: 'saturate(.85) contrast(1.05)'}} />
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,16,28,0) 45%, rgba(10,16,28,.45) 100%)'}} />
    <div style={{position: 'absolute', inset: 0, borderRadius: r, border: '1px solid rgba(214,228,255,.18)'}} />
    {bigFrame(w, h) && <SweepGlint r={r} alpha={GLOW.photoSweep.alpha} phase={Math.round(w % 61) + 40} color="iceHi" />}
  </div>;

/** 渐变字（冰蓝银 / 香槟金 / 任意） */
export const GradText: React.FC<{children: React.ReactNode; size: number; grad?: string; font?: string; style?: React.CSSProperties}> = ({children, size, grad = ICE_TEXT, font = F.num, style}) =>
  <span style={{fontFamily: font, fontWeight: 700, fontSize: size, lineHeight: 1.05, color: 'transparent', backgroundImage: grad, backgroundClip: 'text', WebkitBackgroundClip: 'text', whiteSpace: 'nowrap', ...style}}>{children}</span>;
export const Txt: React.FC<{children: React.ReactNode; size: number; color?: string; style?: React.CSSProperties; font?: string}> = ({children, size, color = C.text, style, font = F.cn}) =>
  <div style={{fontFamily: font, fontWeight: 700, fontSize: size, lineHeight: 1.18, color, whiteSpace: 'nowrap', ...style}}>{children}</div>;
