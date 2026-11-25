import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Kicker, Txt} from '../lib/ui';
import {C} from '../theme';
import {Card, Chip, MapBase, MapSvg, Pic, Pulse, cl, prog, rise} from './kit';
import {MG34, MG35, MG36, MG37, NODE} from '../plan/mg';

const BOX = {x: 310, y: 190, w: 1300, h: 700};
const Cap: React.FC<{k: string; c: string; p: number}> = ({k, c, p}) => <div style={{position: 'absolute', left: 40, bottom: 40, opacity: p}}><Chip text={k} color={c} size={28} /></div>;

/* 34 扫光换图 */
export const MgLightSweep: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 34, 26, 'pan');
  const bx = -300 + p * (BOX.w + 600);
  return <Stage plan={MG34} bg="city">
    <Card x={BOX.x} y={BOX.y} w={BOX.w} h={BOX.h} tone="navy" r={30} style={rise(prog(f, 0, 12, 'soft'))}>
      <div style={{position: 'absolute', inset: 16, borderRadius: 22, overflow: 'hidden'}}>
        <Pic src="main_road.jpg" x={0} y={0} w={BOX.w - 32} h={BOX.h - 32} r={0} />
        <div style={{position: 'absolute', inset: 0, clipPath: `polygon(0 0, ${bx}px 0, ${bx - 200}px 100%, 0 100%)`}}><Pic src="clean_complex.jpg" x={0} y={0} w={BOX.w - 32} h={BOX.h - 32} r={0} /></div>
        <div style={{position: 'absolute', top: 0, bottom: 0, left: bx - 240, width: 160, transform: 'skewX(-16deg)', background: 'linear-gradient(90deg, transparent, rgba(255,240,210,.55), transparent)', opacity: p > 0 && p < 1 ? 1 : 0, filter: 'blur(6px)'}} />
        <Cap k="临街：噪音大" c={C.wineHi} p={1 - prog(f, 30, 10, 'soft')} />
        <Cap k="内侧：安静" c={C.teal} p={prog(f, 60, 12, 'soft')} />
      </div>
    </Card>
  </Stage>;
};

/* 35 柔边擦除 */
export const MgMaskWipe: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 32, 28, 'pan');
  const pos = -30 + p * 160;
  return <Stage plan={MG35} bg="dusk">
    <Card x={BOX.x} y={BOX.y} w={BOX.w} h={BOX.h} tone="teal" r={30} style={rise(prog(f, 0, 12, 'soft'))}>
      <div style={{position: 'absolute', inset: 16, borderRadius: 22, overflow: 'hidden'}}>
        <Pic src="yard.jpg" x={0} y={0} w={BOX.w - 32} h={BOX.h - 32} r={0} />
        <div style={{position: 'absolute', inset: 0, WebkitMaskImage: `linear-gradient(115deg, #000 ${pos - 20}%, transparent ${pos + 10}%)`, maskImage: `linear-gradient(115deg, #000 ${pos - 20}%, transparent ${pos + 10}%)`}}><Pic src="new_vs_used.jpg" x={0} y={0} w={BOX.w - 32} h={BOX.h - 32} r={0} /></div>
        <Cap k="二手房" c={C.tealHi} p={1 - prog(f, 28, 10, 'soft')} />
        <Cap k="新房" c={C.goldHi} p={prog(f, 60, 12, 'soft')} />
      </div>
    </Card>
  </Stage>;
};

/* 36 节点展开：地图节点 → 圆形展开成实景 */
export const MgIrisReveal: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 40, 30, 'push');
  return <Stage plan={MG36} bg="void">
    <MapBase dim={.1 * p} />
    <MapSvg><Pulse x={NODE.x} y={NODE.y} color={C.gold} r={14} on={1 - p} /></MapSvg>
    <div style={{position: 'absolute', left: NODE.x - 300, top: NODE.y - 160, width: 600, height: 240, borderRadius: 18, overflow: 'hidden', clipPath: `circle(${p * 340}px at 50% 50%)`, boxShadow: '0 24px 60px rgba(0,0,0,.5)'}}>
      <Pic src="clean_complex.jpg" x={0} y={0} w={600} h={240} r={18} />
    </div>
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}><circle cx={NODE.x} cy={NODE.y} r={Math.min(p * 340, 330)} fill="none" stroke={C.goldHi} strokeWidth={2} opacity={p > 0 && p < 1 ? .8 * (1 - p) : 0} /></svg>
    <div style={{position: 'absolute', left: NODE.x - 280, top: NODE.y + 98, opacity: prog(f, 66, 12, 'soft')}}><Chip text="滨江二期 · 实景" color={C.goldHi} size={18} /></div>
  </Stage>;
};

/* 37 分屏推开：上一张从中缝一分为二，露出下一张 */
export const MgSplitSlide: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 34, 26, 'pan');
  const half = (side: 0 | 1) => <div style={{position: 'absolute', left: BOX.x, top: BOX.y, width: BOX.w, height: BOX.h, clipPath: side ? 'inset(0 0 0 50%)' : 'inset(0 50% 0 0)', transform: `translateX(${(side ? 1 : -1) * p * 760}px)`, opacity: 1 - prog(f, 44, 16, 'soft')}}>
    <Card x={0} y={0} w={BOX.w} h={BOX.h} tone="gold" r={30}>
      <Pic src="downpayment.jpg" x={16} y={16} w={BOX.w - 32} h={BOX.h - 32} r={22} />
      <div style={{position: 'absolute', left: 60, top: 60}}><Kicker en="PRICE" cn="价格" color={C.gold} /></div>
    </Card>
  </div>;
  return <Stage plan={MG37} bg="interior">
    <Card x={BOX.x} y={BOX.y} w={BOX.w} h={BOX.h} tone="navy" r={30} style={{transform: `scale(${.92 + .08 * p})`, filter: `brightness(${.6 + .4 * p})`}}>
      <Pic src="floorplan.png" x={16} y={16} w={BOX.w - 32} h={BOX.h - 32} r={22} />
      <div style={{position: 'absolute', left: 60, top: 60, opacity: prog(f, 54, 12, 'soft')}}><Kicker en="LAYOUT" cn="户型" color={C.ice} /></div>
    </Card>
    {half(0)}{half(1)}
    <div style={{position: 'absolute', left: 959, top: BOX.y, width: 2, height: BOX.h, background: C.goldHi, boxShadow: `0 0 20px ${C.gold}`, opacity: cl(prog(f, 22, 12, 'soft') - prog(f, 40, 10, 'soft'))}} />
  </Stage>;
};
export {Txt};
