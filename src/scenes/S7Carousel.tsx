import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, Glass, Kicker, Photo} from '../lib/ui';
import {track} from '../lib/motion';
import {S7, S7_CARD, S7_K} from '../plan/plans';
import {C, F} from '../theme';
import {GLINT} from '../plan/glint';

const ITEMS = [
  {n: '01', cn: '采光', en: 'DAYLIGHT', img: 'sun_room.jpg'},
  {n: '02', cn: '噪音', en: 'NOISE', img: 'road_houses.jpg'},
  {n: '03', cn: '视野', en: 'VIEW', img: 'terrace_view.jpg'},
  {n: '04', cn: '楼龄', en: 'BUILDING AGE', img: 'tower.jpg'},
  {n: '05', cn: '通勤', en: 'COMMUTE', img: 'district.jpg'},
];
const {w, h, cx, cy, step, side} = S7_CARD;
export const S7Carousel: React.FC = () => {
  const f = useCurrentFrame();
  const k = track(f, S7_K), en = track(f, S7.opacity.enter);
  const cards = ITEMS.map((d, i) => ({d, i, pos: i - k})).filter((c) => Math.abs(c.pos) < 1.9).sort((a, b) => Math.abs(b.pos) - Math.abs(a.pos));
  return <Stage plan={S7} bg="garden" threeD>
    {cards.map(({d, i, pos}) => {
      const a = Math.abs(pos), sg = Math.sign(pos), a1 = Math.min(a, 1);
      const dx = sg * (step * a1 + Math.max(0, a - 1) * step * .55);
      const rot = -sg * (a1 * 36 + Math.sin(Math.PI * a1) * 28); // 交接时沿 Y 轴向后翻，停稳时侧卡朝向中心
      const sc = 1 - (1 - side) * a1;
      const o = en * (a <= 1 ? 1 : Math.max(0, 1 - (a - 1) / .9));
      return <div key={i} style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, opacity: o,
        transform: `translateX(${dx}px) translateY(${(1 - en) * 40}px) translateZ(${-a1 * 280}px) rotateY(${rot}deg) scale(${sc})`,
        filter: `brightness(${1 - .55 * a1}) saturate(${1 - .3 * a1})`}}>
        <Glass w={w} h={h} r={30} gold={Math.max(0, 1 - a * 2)} glint={GLINT['S7-Carousel'][i] ?? -1}>
          <Kicker en={`CHECK ${d.n}`} cn="看房要点" style={{position: 'absolute', left: 34, top: 36}} />
          <div style={{position: 'absolute', left: 32, top: 84, fontFamily: F.cn, fontWeight: 700, fontSize: 104, lineHeight: 1.1, color: C.text, letterSpacing: 6}}>{d.cn}</div>
          <En size={20} style={{position: 'absolute', left: 36, top: 210}}>{d.en}</En>
          <Photo src={d.img} w={w - 64} h={300} r={20} style={{left: 32, top: h - 32 - 300}} />
        </Glass>
      </div>;
    })}
  </Stage>;
};
