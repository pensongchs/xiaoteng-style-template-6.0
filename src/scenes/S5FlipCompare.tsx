import React from 'react';
import {s5BigSize} from '../plan/textfit';
import {Img, staticFile, useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Glass, Kicker, GradText, Txt, En} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {S5, S5_CARD, S5_FLIP} from '../plan/plans';
import {C, F, GOLD_TEXT, ICE_TEXT} from '../theme';
import {GLINT} from '../plan/glint';

/** 翻转对比：两面都是「图片 + 数字」。正面实景客厅 + 建筑面积，背面户型图（套内高亮）+ 套内面积。 */
/** 内容参数：正反面的大字、单位、说明（只换文字）；bar=null 时不画得房率条 */
type FlipFace = {big: string; unit?: string; label: string; note?: string};
export const S5FlipCompare: React.FC<{front?: FlipFace; back?: FlipFace; enFront?: string; bar?: number | null}> = ({front = {big: '100', unit: '㎡', label: '建筑面积'}, back = {big: '78', unit: '㎡', label: '套内 · 得房率 78%', note: '公摊 22%'}, enFront = 'GROSS AREA', bar: barPct = 78}) => {
  const f = useCurrentFrame();
  const {w, h, cx, cy} = S5_CARD;
  const fp = prog(f, S5_FLIP.from, S5_FLIP.dur, 'pan');
  const co = track(f, S5.opacity.card), bs = track(f, S5.opacity.backSub);
  const bar = prog(f, 104, 30, 'soft');
  const face: React.CSSProperties = {position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', opacity: co};
  const IW = 380;
  return <Stage plan={S5} bg="interior">
    <div style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, perspective: 1800,
      transform: `translateY(${(1 - co) * 30}px) scale(${1 + .05 * Math.sin(Math.PI * fp)})`}}>
      {/* 翻转时卡片抬起的落影（不随卡转）：侧面那一帧卡片几乎不可见，落影托住画面亮度，避免亮背景上闪一下（t177u 闪烁检查） */}
      <div style={{position: 'absolute', inset: '6% 4%', borderRadius: 32, background: 'rgba(6,10,18,.7)', filter: 'blur(28px)', opacity: co * Math.sin(Math.PI * fp)}} />
      <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${180 * fp}deg)`}}>
        <div style={face}><Glass w={w} h={h} r={32}>
          <div style={{position: 'absolute', left: 0, top: 0, width: IW, height: h, overflow: 'hidden'}}>
            <Img src={staticFile('art/interior_warm.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(12,18,31,0) 55%, rgba(12,18,31,.95) 100%)'}} />
          </div>
          <Kicker en="ON PAPER" cn="看起来" style={{position: 'absolute', left: IW + 20, top: 54}} />
          <div style={{position: 'absolute', left: IW + 16, top: 120, display: 'flex', alignItems: 'baseline'}}><GradText size={s5BigSize(front.big)} grad={ICE_TEXT} style={{letterSpacing: -4}}>{front.big}</GradText><Txt size={48} color={C.ice} style={{marginLeft: 6}}>{front.unit ?? ''}</Txt></div>
          <Txt size={34} color={C.mute} style={{position: 'absolute', left: IW + 20, top: 300}}>{front.label}</Txt>
          <En size={15} style={{position: 'absolute', left: IW + 22, top: 352}}>{enFront}</En>
        </Glass></div>
        <div style={{...face, transform: 'rotateY(180deg)'}}><Glass w={w} h={h} r={32} tone="gold" gold={1} glint={GLINT['S5-FlipCompare'][0]}>
          <div style={{position: 'absolute', left: 28, top: 28, width: IW - 40, height: h - 56, borderRadius: 18, overflow: 'hidden', background: '#0E1626'}}>
            <Img src={staticFile('art/floorplan.png')} style={{width: '100%', height: '100%', objectFit: 'cover', opacity: .9}} />
            <div style={{position: 'absolute', inset: 0, background: `linear-gradient(0deg, rgba(226,194,133,${.18 * bar}), rgba(226,194,133,0))`}} />
          </div>
          <Kicker en="IN REALITY" cn="实际上" color={C.gold} style={{position: 'absolute', left: IW + 20, top: 54}} />
          <div style={{position: 'absolute', left: IW + 16, top: 120, display: 'flex', alignItems: 'baseline'}}><GradText size={s5BigSize(back.big)} grad={GOLD_TEXT} style={{letterSpacing: -4}}>{back.big}</GradText><Txt size={48} color={C.gold} style={{marginLeft: 6}}>{back.unit ?? ''}</Txt></div>
          <Txt size={34} color={C.text} style={{position: 'absolute', left: IW + 20, top: 300}}>{back.label}</Txt>
          <div style={{position: 'absolute', left: IW + 20, top: 362, width: w - IW - 60, height: 12, borderRadius: 6, background: 'rgba(226,194,133,.14)', overflow: 'hidden'}}>
            <div style={{width: `${(barPct ?? 0) * bar}%`, height: '100%', borderRadius: 6, background: `linear-gradient(90deg, #9C7840, ${C.goldHi})`}} />
          </div>
          <Txt size={22} color={C.faint} style={{position: 'absolute', left: IW + 20, top: 386, opacity: bs}}>{back.note ?? ''}</Txt>
        </Glass></div>
      </div>
    </div>
  </Stage>;
};
