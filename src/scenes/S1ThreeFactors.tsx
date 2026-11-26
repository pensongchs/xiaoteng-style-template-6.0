import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Glass, Kicker, Metal, En, Photo} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {CARD_V, S1, S1_CARDS, S1_FLIP, S1_LIT} from '../plan/plans';
import {C, F} from '../theme';
import {GLINT} from '../plan/glint';

/** v6.0.2：卡片角标不再用「因素一/二/三」占位，示例数据的角标取自示例字幕；口播期换词时角标用 props.tags（须从本段文案取），不给就不显示角标 */
const DATA = [
  {en: 'BLOCKED LIGHT', cn: '低层挡光', word: '采光', sub: 'DAYLIGHT', img: 'west_sun.jpg', tone: 'gold' as const},
  {en: 'STREET NOISE', cn: '临街吵', word: '噪音', sub: 'NOISE', img: 'main_road.jpg', tone: 'wine' as const},
  {en: 'OFTEN MISSED', cn: '最易忽略', word: '视野', sub: 'VIEW', img: 'terrace_view.jpg', tone: 'teal' as const},
];
const {w, h} = CARD_V;
const Face: React.FC<{d: typeof DATA[number]; gold: number; glint: number}> = ({d, gold, glint}) =>
  <Glass w={w} h={h} gold={gold} glint={glint} tone={d.tone}>
    {d.cn ? <Kicker en={d.en} cn={d.cn} color={d.tone === 'gold' ? C.gold : d.tone === 'wine' ? C.wineHi : C.tealHi} style={{position: 'absolute', left: 32, top: 34}} /> : null}
    <div style={{position: 'absolute', left: 32, top: 84, fontFamily: F.cn, fontWeight: 700, fontSize: 92, lineHeight: 1.1, color: C.text, letterSpacing: 4}}>{d.word}</div>
    <En size={20} style={{position: 'absolute', left: 34, top: 196}}>{d.sub}</En>
    <Photo src={d.img} w={w - 64} h={244} style={{left: 32, top: h - 32 - 244}} />
  </Glass>;
const Mystery: React.FC<{d: typeof DATA[number]}> = ({d}) =>
  <Glass w={w} h={h} tone="deep">
    {d.cn ? <Kicker en={d.en} cn={d.cn} style={{position: 'absolute', left: 32, top: 34}} /> : null}
    <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
      <circle cx={w / 2} cy={h / 2 + 20} r={92} fill="none" stroke="rgba(156,196,255,.22)" strokeWidth={1.5} />
      <circle cx={w / 2} cy={h / 2 + 20} r={110} fill="none" stroke="rgba(156,196,255,.5)" strokeWidth={2} strokeDasharray="2 10" strokeLinecap="round" />
    </svg>
    <div style={{position: 'absolute', left: 0, right: 0, top: h / 2 + 20 - 70, display: 'flex', justifyContent: 'center'}}><Metal size={130}>?</Metal></div>
    <En size={18} style={{position: 'absolute', left: 0, right: 0, bottom: 40, textAlign: 'center'}} color="rgba(156,196,255,.55)">TO BE REVEALED</En>
  </Glass>;

/** 内容参数：标题、英文副标、三张卡的词和英文（只换文字，配图和色调不变） */
export const S1ThreeFactors: React.FC<{title?: string; en?: string; words?: [string, string][]; tags?: [string, string][]}> = ({title = '买房选楼层', en = 'CHOOSING THE RIGHT FLOOR', words, tags}) => {
  const D = DATA.map((d, i) => (words?.[i] ? {...d, word: words[i][0], sub: words[i][1], cn: tags?.[i]?.[0] ?? '', en: tags?.[i]?.[1] ?? ''} : d));
  const f = useCurrentFrame();
  return <Stage plan={S1} bg="dusk">
    <div style={{position: 'absolute', left: 0, right: 0, top: 112, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: track(f, S1.opacity.title)}}>
      <Metal size={92}>{title}</Metal>
      <En size={20} color="rgba(214,226,244,.5)">{en}</En>
    </div>
    {S1_CARDS.map((pos, i) => {
      const l = track(f, S1_LIT[i]), a = Math.max(0, (l - .5) * 2), dm = Math.max(0, (.5 - l) * 2);
      const e = track(f, S1.opacity[`card${i + 1}`]);
      const flipP = i === 2 ? prog(f, S1_FLIP.from, S1_FLIP.dur, 'pan') : 1;
      const lift = i === 2 ? Math.sin(Math.PI * flipP) : 0;
      const faceStyle: React.CSSProperties = {position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
        filter: `brightness(${1 - .5 * dm}) saturate(${1 - .35 * dm})`, opacity: e};
      return <div key={i} style={{position: 'absolute', left: pos.cx - w / 2, top: pos.cy - h / 2, width: w, height: h, perspective: 1400,
        transform: `translateY(${(1 - e) * 46}px) scale(${1 + .06 * a - .05 * dm + .04 * lift})`}}>
        <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: i === 2 ? `rotateY(${180 * flipP}deg)` : undefined}}>
          {i === 2 ? <>
            <div style={faceStyle}><Mystery d={D[2]} /></div>
            <div style={{...faceStyle, transform: 'rotateY(180deg)'}}><Face d={D[2]} gold={a} glint={GLINT['S1-ThreeFactors'][2]} /></div>
          </> : <div style={faceStyle}><Face d={D[i]} gold={a} glint={GLINT['S1-ThreeFactors'][i]} /></div>}
        </div>
      </div>;
    })}
  </Stage>;
};
