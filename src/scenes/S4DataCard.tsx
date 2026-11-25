import React from 'react';
import {RINGS} from '../plan/textfit';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Glass, Kicker, Photo} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {S4, S4_CARD, S4_COUNT, S4_FLY} from '../plan/plans';
import {C, F, ICE_TEXT} from '../theme';

export const S4DataCard: React.FC = () => {
  const f = useCurrentFrame();
  const p = prog(f, S4_FLY.from, S4_FLY.dur, 'soft');
  const cp = prog(f, S4_COUNT.from, S4_COUNT.dur, 'soft');
  const n = Math.round(S4_COUNT.to * cp);
  const {w, h, cx, cy} = S4_CARD;
  const R = 112, L = 2 * Math.PI * R, arc = (S4_COUNT.to / 100) * cp;
  const tick = track(f, S4.opacity.tick), ang = (S4_COUNT.to / 100) * 2 * Math.PI - Math.PI / 2;
  return <Stage plan={S4} bg="garden" threeD>
    <div style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, opacity: track(f, S4.opacity.card), transformStyle: 'preserve-3d',
      transform: `translateX(${560 * (1 - p)}px) translateY(${-60 * (1 - p)}px) translateZ(${-900 * (1 - p)}px) rotateY(${-58 * (1 - p)}deg) rotateX(${12 * (1 - p)}deg)`}}>
      <Glass w={w} h={h} r={32}>
        <Kicker en="RULE OF THUMB" cn="经验线" style={{position: 'absolute', left: 48, top: 44}} />
        <div style={{position: 'absolute', left: 48, top: 96, fontFamily: F.cn, fontWeight: 700, fontSize: 40, color: C.text}}>月供 ÷ 家庭月收入</div>
        <div style={{position: 'absolute', left: 44, top: 150, display: 'flex', alignItems: 'baseline'}}>
          <span style={{fontFamily: F.num, fontWeight: 700, fontSize: 168, lineHeight: 1.05, letterSpacing: -4, color: 'transparent', backgroundImage: ICE_TEXT, backgroundClip: 'text', WebkitBackgroundClip: 'text', fontVariantNumeric: 'tabular-nums'}}>{n}</span>
          <span style={{fontFamily: F.num, fontWeight: 700, fontSize: 72, color: C.ice, marginLeft: 8}}>%</span>
        </div>
        <div style={{position: 'absolute', left: 48, top: 356, fontFamily: F.cn, fontWeight: 700, fontSize: 28, color: C.mute, opacity: track(f, S4.opacity.sub)}}>超过这条线，生活质量明显下滑</div>
        <Photo src="garden.jpg" w={300} h={h - 64} r={22} style={{left: w - 32 - 300, top: 32}} />
        <svg width={170} height={170} style={{position: 'absolute', left: w - 32 - 300 + 65, top: h - 32 - 190}}>
          <g transform="translate(85 85) scale(.56)">
            <circle r={R + 24} fill="rgba(10,16,28,.78)" />
            <circle r={R} fill="none" stroke="rgba(188,214,255,.10)" strokeWidth={18} />
            <circle r={R} fill="none" stroke="url(#ring)" strokeWidth={18} strokeLinecap="round" strokeDasharray={`${L * arc} ${L}`} transform="rotate(-90)" />
            <defs><linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.iceHi} /><stop offset="1" stopColor={C.iceDeep} /></linearGradient></defs>
            <line x1={(R - 22) * Math.cos(ang)} y1={(R - 22) * Math.sin(ang)} x2={(R + 22) * Math.cos(ang)} y2={(R + 22) * Math.sin(ang)} stroke={C.gold} strokeWidth={3} strokeLinecap="round" opacity={tick} />
            <text y={12} textAnchor="middle" fontFamily={F.cn} fontWeight={700} fontSize={RINGS['S4-DataCard'].font} fill={C.text}>安全线</text>
          </g>
        </svg>
      </Glass>
    </div>
  </Stage>;
};
