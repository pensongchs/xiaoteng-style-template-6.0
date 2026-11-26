import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, Glass, Kicker, Metal, Photo} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {S6A, S6A_CARD, S6A_IMG, S6B, S6B_CARD, s6bCard} from '../plan/plans';
import {C, F} from '../theme';
import {GLINT} from '../plan/glint';

export const S6aThroughCard: React.FC = () => {
  const f = useCurrentFrame();
  const dive = prog(f, 36, 26, 'push');
  const {w, h, cx, cy} = S6A_CARD, I = S6A_IMG;
  const co = track(f, S6A.opacity.card);
  return <Stage plan={S6A} bg="dusk" hud={<>
    <AbsoluteFill style={{opacity: track(f, S6A.opacity.shade), background: 'linear-gradient(180deg, rgba(6,10,18,.35) 0%, rgba(6,10,18,.62) 100%)'}} />
    <AbsoluteFill style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, paddingBottom: 40}}>
      <div style={{opacity: track(f, S6A.opacity.title), transform: `translateY(${(1 - track(f, S6A.opacity.title)) * 24}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16}}>
        <Kicker en="MAINTENANCE" cn="看维护" />
        <Metal size={150}>楼龄</Metal>
      </div>
      <div style={{opacity: track(f, S6A.opacity.sub), fontFamily: F.cn, fontWeight: 700, fontSize: 32, color: C.mute}}>房龄 20 年以上 · 看维护、看电梯</div>
    </AbsoluteFill>
  </>}>
    <div style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, opacity: co, transform: `translateY(${(1 - co) * 30}px)`}}>
      <Glass w={w} h={h} gold={1 - dive} glint={GLINT['S6a-ThroughCard'][0]}>
        <Kicker en="NEXT" cn="下一个" style={{position: 'absolute', left: 28, top: 32}} />
        <div style={{position: 'absolute', left: 28, top: 66, fontFamily: F.cn, fontWeight: 700, fontSize: 80, lineHeight: 1.1, color: C.text, letterSpacing: 4}}>楼龄</div>
        <En size={18} style={{position: 'absolute', left: 30, top: 170}}>BUILDING AGE</En>
      </Glass>
    </div>
    {/* 图片单独放在卡之上，按 1920×1080 原尺寸排版再缩小，推满时 1:1 清晰 */}
    <div style={{position: 'absolute', left: I.cx - I.w / 2, top: I.cy - I.h / 2, width: I.w, height: I.h, borderRadius: 16 * (1 - dive), overflow: 'hidden', opacity: co,
      transform: `translateY(${(1 - co) * 30}px)`, boxShadow: `0 14px 30px rgba(2,6,14,${.45 * (1 - dive)})`}}>
      <Img src={staticFile('art/tower.jpg')} style={{width: 1920, height: 1080, transform: `scale(${I.w / 1920})`, transformOrigin: '0 0', objectFit: 'cover'}} />
      <div style={{position: 'absolute', inset: 0, borderRadius: 16 * (1 - dive), border: `1px solid rgba(214,228,255,${.18 * (1 - dive)})`}} />
    </div>
  </Stage>;
};

const SIX = [
  {n: '01', cn: '采光', en: 'DAYLIGHT', img: 'sun_room.jpg'},
  {n: '02', cn: '楼层', en: 'FLOOR', img: 'tower.jpg'},
  {n: '03', cn: '噪音', en: 'NOISE', img: 'road_houses.jpg'},
  {n: '04', cn: '视野', en: 'VIEW', img: 'terrace_view.jpg'},
  {n: '05', cn: '通勤', en: 'COMMUTE', img: 'district.jpg'},
  {n: '06', cn: '楼龄', en: 'BUILDING AGE', img: 'bg_night.jpg'},
];
export const S6bCardToGrid: React.FC = () => {
  const f = useCurrentFrame();
  const back = prog(f, 30, 26, 'push');
  const to = track(f, S6B.opacity.title);
  return <Stage plan={S6B} bg="city">
    <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: to}}>
      <Metal size={84}>看房六关</Metal>
      <En size={19} color="rgba(214,226,244,.5)">SIX CHECKS BEFORE YOU BUY</En>
    </div>
    {SIX.map((d, i) => {
      const r = s6bCard(i), hi = i === 1;
      return <div key={i} style={{position: 'absolute', left: r.x, top: r.y, filter: hi ? undefined : `brightness(${.78})`}}>
        <Glass w={S6B_CARD.w} h={S6B_CARD.h} r={24} gold={hi ? 1 - .35 * back : 0} glint={GLINT['S6b-CardToGrid'][0]}>
          <div style={{position: 'absolute', left: 30, top: 28, fontFamily: F.num, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: C.ice}}>{d.n}</div>
          <div style={{position: 'absolute', left: 28, top: 76, fontFamily: F.cn, fontWeight: 700, fontSize: 64, lineHeight: 1.1, color: C.text, letterSpacing: 3}}>{d.cn}</div>
          <En size={16} style={{position: 'absolute', left: 30, top: 170}}>{d.en}</En>
          <Photo src={d.img} w={170} h={250 - 48} r={14} style={{left: S6B_CARD.w - 24 - 170, top: 24}} />
        </Glass>
      </div>;
    })}
  </Stage>;
};
