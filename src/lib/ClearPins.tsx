/** v6.0.3 清晰航拍穿插段的辅助标注：取景角标 + 定位点（落点光圈 + 呼吸光点）+ 细引线 + 磨砂小标签。屏幕坐标，不进字幕区。 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {GLOW, rgba} from '../plan/glow';
import {SMOOTH} from '../plan/camfx';
import {CLEAR, type ClearWin} from '../plan/clear';

const cl = (v: number) => Math.max(0, Math.min(1, v));
export const ClearPins: React.FC<{win: ClearWin; c: number}> = ({win, c}) => {
  const f = useCurrentFrame(), k = f - win.at - CLEAR.ramp;           // 拉焦完成后开始
  if (c <= 0) return null;
  const br = cl(c * 1.2), L = 64, m = 120;
  const corner = (x: number, y: number, sx: number, sy: number) => <path key={`${x}${y}`} d={`M ${x + sx * L} ${y} L ${x} ${y} L ${x} ${y + sy * L}`} fill="none" stroke={rgba('iceHi', .34 * br)} strokeWidth={2} strokeLinecap="round" />;
  return <div aria-hidden style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
      {corner(m, m, 1, 1)}{corner(1920 - m, m, -1, 1)}{corner(m, 900, 1, -1)}{corner(1920 - m, 900, -1, -1)}
    </svg>
    <div style={{position: 'absolute', right: m + 4, top: m - 32, fontFamily: F.en, fontWeight: 700, fontSize: 15, letterSpacing: 5, color: rgba('iceHi', .55 * br)}}>AERIAL VIEW</div>
    {win.pins.map((p, i) => {
      const t = cl((k - i * 8) / 14), e = SMOOTH(t), ring = (k - i * 8) / GLOW.ring.len, br2 = .5 + .5 * Math.sin((f + i * 20) / 12);
      const lx = p.x + 26, ly = p.y - 70;
      return <div key={i} style={{opacity: c}}>
        {ring >= 0 && ring <= 1 && <div style={{position: 'absolute', left: p.x - 46 * (.4 + .9 * SMOOTH(ring)), top: p.y - 46 * (.4 + .9 * SMOOTH(ring)), width: 92 * (.4 + .9 * SMOOTH(ring)), height: 92 * (.4 + .9 * SMOOTH(ring)), borderRadius: '50%', border: `2px solid ${rgba('goldHi', GLOW.ring.alpha * (1 - ring))}`}} />}
        <div style={{position: 'absolute', left: p.x - 22, top: p.y - 22, width: 44, height: 44, borderRadius: '50%', background: `radial-gradient(circle, ${rgba('gold', (GLOW.halo.min + .12 * br2) * e)}, transparent 70%)`}} />
        <div style={{position: 'absolute', left: p.x - 6, top: p.y - 6, width: 12, height: 12, borderRadius: '50%', background: C.goldHi, opacity: e, boxShadow: `0 0 12px ${rgba('gold', .38)}`}} />
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}><path d={`M ${p.x + 6} ${p.y - 6} L ${lx} ${ly + 18}`} stroke={rgba('goldHi', .38)} strokeWidth={1.5} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray={`${e} 1`} /></svg>
        <div style={{position: 'absolute', left: lx, top: ly - 22, display: 'flex', alignItems: 'center', gap: 10, padding: '7px 18px 8px', borderRadius: 999, background: 'rgba(7,11,19,.5)', border: `1px solid ${rgba('gold', .3)}`, backdropFilter: 'blur(8px)',
          opacity: cl((k - i * 8 - 8) / 10), transform: `translateY(${(1 - SMOOTH(cl((k - i * 8 - 8) / 10))) * 8}px)`, whiteSpace: 'nowrap'}}>
          <span style={{fontFamily: F.cn, fontWeight: 700, fontSize: 28, color: C.text, letterSpacing: 1}}>{p.label}</span></div>
      </div>;
    })}
  </div>;
};
