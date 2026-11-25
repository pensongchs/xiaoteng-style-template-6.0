import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, Photo} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {S9, S9_ACC, S9_ACC_CX, S9_BARH, S9_BARS, S9_BASE, S9_COL, S9_PANEL, S9_UNFOLD, s9BarX} from '../plan/plans';
import {C, F, ICE_TEXT} from '../theme';

const ORANGE = '#FF8A3D';
const COL_IMG = ['district.jpg', 'road_houses.jpg', 'tower.jpg'];
export const S9DrillDown: React.FC = () => {
  const f = useCurrentFrame();
  const {w, h, cx, cy} = S9_PANEL;
  const po = track(f, S9.opacity.panel), oth = track(f, S9.opacity.others), acc = track(f, S9.opacity.accBar);
  const num = prog(f, 112, 40, 'soft');
  const hud = track(f, S9.opacity.hud);
  return <Stage plan={S9} bg="night" threeD bgDim={.08} hud={
    <div style={{position: 'absolute', left: 96, top: 72, opacity: hud, transform: `translateY(${(1 - hud) * -12}px)`, display: 'flex', alignItems: 'baseline', gap: 16}}>
      <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 34, color: C.text}}>成交量 · 按板块</span><En size={16} color="rgba(255,178,127,.8)">DRILL DOWN · 板块 F</En>
    </div>}>
    <div style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, borderRadius: 32, opacity: po,
      background: 'linear-gradient(158deg, rgba(38,54,82,.72) 0%, rgba(19,28,46,.78) 60%, rgba(12,18,31,.84) 100%)', border: '1px solid rgba(188,214,255,.18)',
      boxShadow: '0 40px 80px rgba(2,6,14,.5), inset 0 1px 0 rgba(236,244,255,.14)'}}>
      <div style={{opacity: oth}}>
        <div style={{opacity: track(f, S9.opacity.title)}}>
          <div style={{position: 'absolute', left: 56, top: 48, fontFamily: F.cn, fontWeight: 700, fontSize: 42, color: C.text}}>成交量 · 按板块</div>
          <En size={16} style={{position: 'absolute', left: 58, top: 108}}>DEALS BY DISTRICT</En>
        </div>
        <div style={{position: 'absolute', right: 56, top: 58, display: 'flex', gap: 28}}>
          {[['主城', 'rgba(156,196,255,.75)'], ['近郊', 'rgba(156,196,255,.4)'], ['重点', ORANGE]].map(([t, c]) =>
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 10}}><div style={{width: 18, height: 18, borderRadius: 5, background: c}} />
              <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 24, color: C.mute}}>{t}</span></div>)}
        </div>
      </div>
    </div>
    {/* 柱与基线放在世界层，保留 3D */}
    <div style={{position: 'absolute', left: s9BarX(0) - 30, top: S9_BASE, width: 8 * 90 + 7 * 50 + 60, height: 2, background: 'rgba(188,214,255,.3)', opacity: po * oth}} />
    {S9_BARS.map((v, i) => {
      const g = prog(f, 4 + i * 3, 22, 'push');
      const isA = i === S9_ACC, bh = S9_BARH * v * g;
      return <React.Fragment key={i}>
        <div style={{position: 'absolute', left: s9BarX(i), top: S9_BASE - bh, width: 90, height: bh, borderRadius: '10px 10px 2px 2px', opacity: po * (isA ? acc : oth),
          background: isA ? `linear-gradient(180deg, #FFC08F, ${ORANGE})` : (i % 3 === 1 ? 'linear-gradient(180deg, rgba(156,196,255,.5), rgba(156,196,255,.25))' : 'linear-gradient(180deg, rgba(156,196,255,.85), rgba(91,155,255,.45))'),
          boxShadow: isA ? '0 0 30px rgba(255,138,61,.35)' : undefined}} />
        <div style={{position: 'absolute', left: s9BarX(i), width: 90, top: S9_BASE + 14, textAlign: 'center', fontFamily: F.en, fontWeight: 700, fontSize: 20, color: C.faint, opacity: po * (isA ? 1 : oth)}}>{String.fromCharCode(65 + i)}</div>
      </React.Fragment>;
    })}
    {/* 下钻：色块立体展开成图片卡立柱 */}
    {Array.from({length: S9_COL.n}, (_, j) => {
      const p = prog(f, S9_UNFOLD + j * 8, 18, 'push');
      const top = S9_BASE - (j + 1) * (S9_COL.h + S9_COL.gap);
      return <div key={j} style={{position: 'absolute', left: S9_ACC_CX - S9_COL.w / 2, top, width: S9_COL.w, height: S9_COL.h, opacity: Math.min(1, p * 3),
        transformOrigin: '50% 100%', transform: `translateZ(${60 + 30 * j}px) rotateX(${-90 * (1 - p)}deg)`}}>
        <Photo src={COL_IMG[j]} w={S9_COL.w} h={S9_COL.h} r={14} style={{left: 0, top: 0, border: j === 2 ? `1.5px solid ${ORANGE}` : undefined}} />
      </div>;
    })}
    <div style={{position: 'absolute', left: S9_ACC_CX - 160, width: 320, top: S9_BASE - 3 * (S9_COL.h + S9_COL.gap) - 92, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 6,
      opacity: track(f, S9.opacity.num), transform: 'translateZ(150px)'}}>
      <span style={{fontFamily: F.num, fontWeight: 700, fontSize: 64, color: 'transparent', backgroundImage: ICE_TEXT, backgroundClip: 'text', WebkitBackgroundClip: 'text'}}>{(2.6 * num).toFixed(1)}</span>
      <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 30, color: ORANGE}}>万套</span>
    </div>
  </Stage>;
};
