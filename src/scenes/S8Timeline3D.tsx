import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage, useCam} from '../lib/Stage';
import {En, Glass, Photo} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {S8, S8_FLOOR, S8_LIT, S8_NODES} from '../plan/plans';
import {C, F} from '../theme';
import {GLINT} from '../plan/glint';

const STEPS = [
  {n: 'STEP 01', cn: '定预算', img: 'bg_night.jpg'},
  {n: 'STEP 02', cn: '选板块', img: 'district.jpg'},
  {n: 'STEP 03', cn: '挑楼盘', img: 'tower.jpg'},
  {n: 'STEP 04', cn: '签约', img: 'sun_room.jpg'},
];
const ORANGE = '#FF8A3D';
const CW = 460, CH = 320, RAISE = 96, OFF = 380;
const cl = (v: number) => Math.max(0, Math.min(1, v));
/** 内容参数：4 个步骤的中文（只换文字，配图不变） */
export const S8Timeline3D: React.FC<{steps?: string[]}> = ({steps}) => {
  const f = useCurrentFrame();
  const cam = useCam(S8);
  const ro = track(f, S8.opacity.ribbon);
  return <Stage plan={S8} bg="night" threeD bgDim={.1}>
    {/* 地面淡网格 + 色带：躺在地面，伸向画面深处（蓝→橙） */}
    <div style={{position: 'absolute', left: 960 - 1500, top: S8_FLOOR, width: 3000, height: 4600, transformOrigin: '50% 0', transform: 'translateZ(600px) rotateX(-90deg)', opacity: .22 * ro,
      backgroundImage: 'linear-gradient(rgba(156,196,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(156,196,255,.5) 1px, transparent 1px)', backgroundSize: '150px 150px',
      maskImage: 'linear-gradient(180deg, transparent 0%, #000 12%, #000 55%, transparent 100%)', WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 12%, #000 55%, transparent 100%)'}} />
    <div style={{position: 'absolute', left: 960 - 130, top: S8_FLOOR, width: 260, height: 4600, transformOrigin: '50% 0', transform: 'translateZ(600px) rotateX(-90deg)', opacity: ro,
      background: `linear-gradient(180deg, rgba(91,155,255,0) 0%, rgba(91,155,255,.42) 10%, rgba(140,150,255,.34) 45%, rgba(255,138,61,.42) 78%, rgba(255,138,61,0) 100%)`,
      boxShadow: '0 0 60px rgba(91,155,255,.25)'}}>
      <div style={{position: 'absolute', left: 128, top: 0, width: 4, height: '100%', background: 'linear-gradient(180deg, rgba(220,234,255,0), rgba(220,234,255,.9) 12%, rgba(255,200,160,.9) 78%, rgba(255,200,160,0))'}} />
    </div>
    {S8_NODES.map((n, i) => {
      const rel = n.z + cam.z;
      const pass = 1 - cl((rel - 120) / 380);
      const pre = 1 - cl((f - S8_LIT[i]) / 16); // 到站前：模糊小卡
      const blur = cl((-rel - 600) / 1300) * 6 + (i === 0 ? 0 : 3 * pre);
      const lit = prog(f, S8_LIT[i], 10, 'soft');
      const rp = prog(f, S8_LIT[i], 34, 'soft');
      const rip = f < S8_LIT[i] ? 0 : Math.min(1, (f - S8_LIT[i]) / 4) * (1 - rp);
      const grow = i === 0 ? prog(f, 6, 20, 'push') : .55 + .45 * prog(f, S8_LIT[i] + 2, 18, 'push');
      const co = track(f, S8.opacity[`card${i}`]);
      const x = 960 + n.side * OFF;
      const col = i < 2 ? C.ice : ORANGE;
      const s = {...STEPS[i], cn: steps?.[i] ?? STEPS[i].cn};
      return <React.Fragment key={i}>
        {/* 波纹：躺在地面 */}
        <div style={{position: 'absolute', left: 960 - 130, top: S8_FLOOR - 130, width: 260, height: 260, borderRadius: '50%', border: `3px solid ${col}`, opacity: rip * pass,
          transform: `translateZ(${n.z}px) rotateX(90deg) scale(${.2 + 1.3 * rp})`}} />
        {/* 节点 */}
        <div style={{position: 'absolute', left: 960 - 14, top: S8_FLOOR - 14, width: 28, height: 28, borderRadius: 14, opacity: pass * ro, filter: blur ? `blur(${blur}px)` : undefined,
          transform: `translateZ(${n.z}px) rotateX(${-cam.rx}deg)`, background: lit > 0 ? col : 'rgba(156,196,255,.25)', boxShadow: `0 0 ${24 * lit}px ${col}`, border: '3px solid rgba(236,244,255,.85)'}} />
        {/* 连线：节点 → 卡脚 */}
        <div style={{position: 'absolute', left: n.side > 0 ? 960 : x, top: S8_FLOOR - 1, width: OFF, height: 2, opacity: co * pass, transform: `translateZ(${n.z}px) scaleX(${grow})`, transformOrigin: n.side > 0 ? '0 50%' : '100% 50%',
          background: `linear-gradient(90deg, ${col}, rgba(236,244,255,.5))`}} />
        <div style={{position: 'absolute', left: x - 1, top: S8_FLOOR - RAISE, width: 2, height: RAISE, opacity: co * pass, transform: `translateZ(${n.z}px) scaleY(${grow})`, transformOrigin: '50% 100%', background: 'rgba(236,244,255,.6)'}} />
        {/* 卡：billboard 永远正对镜头，从色带向上生长 */}
        <div style={{position: 'absolute', left: x - CW / 2, top: S8_FLOOR - RAISE - CH, width: CW, height: CH, opacity: co * pass, filter: blur ? `blur(${blur}px)` : undefined,
          transformOrigin: '50% 100%', transform: `translateZ(${n.z}px) rotateX(${-cam.rx}deg) scaleY(${.2 + .8 * grow}) translateY(${(1 - grow) * 30}px)`}}>
          <Glass w={CW} h={CH} r={22} gold={i === 3 ? 1 : 0} glint={GLINT['S8-Timeline3D'][0]}>
            <En size={16} color={col} style={{position: 'absolute', left: 26, top: 24}}>{s.n}</En>
            <div style={{position: 'absolute', left: 24, top: 52, fontFamily: F.cn, fontWeight: 700, fontSize: 60, lineHeight: 1.1, color: C.text, letterSpacing: 3}}>{s.cn}</div>
            <Photo src={s.img} w={CW - 48} h={140} r={14} style={{left: 24, top: CH - 24 - 140}} />
          </Glass>
        </div>
      </React.Fragment>;
    })}
  </Stage>;
};
