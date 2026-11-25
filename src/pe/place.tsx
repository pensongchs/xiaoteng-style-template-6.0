import React from 'react';
import {useCurrentFrame} from 'remotion';
import {AbsoluteFill} from 'remotion';
import {Stage} from '../lib/Stage';
import {Txt} from '../lib/ui';
import {C, F} from '../theme';
import {Chip, FlowLine, Label, MapBase, MapSvg, Pic, Pulse, Tick, cl, prog, rise} from '../mg/kit';
import {PE05, PE07, PE11, PE13, PE14, PE19, PE19_HOME, PE23} from '../plan/pe';
import {HZ_PTS, P23_BRIDGES, P23_RIVER, P23_ROUTE} from '../plan/geo';
import {Abs, GOLD_TEXT, Num, Panel, TEAL_TEXT, WINE_TEXT} from './kit';

const Glow: React.FC = () => <defs><filter id="peGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter></defs>;

/* PE05 交通配套圈 */
export const PeTransitHub: React.FC = () => {
  const f = useCurrentFrame(), cx = 330, cy = 360;
  const rings = [{r: 70, t: '500m'}, {r: 140, t: '1km'}, {r: 230, t: '2km'}];
  const st = [{a: -40, r: 70, n: '地铁 2 号线', c: C.teal, m: '步行 6 分钟'}, {a: 150, r: 45, n: '公交 3 条', c: C.ice, m: '步行 4 分钟'}, {a: 60, r: 200, n: '地铁 5 号线', c: C.gold, m: '步行 18 分钟'}];
  return <Stage plan={PE05} bg="city">
    <Panel plan={PE05} en="TRANSIT" cn="交通配套" tone="teal" color={C.tealHi}>
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}><Glow />
        {rings.map((g, i) => { const p = prog(f, 14 + i * 8, 20, 'push'); return <g key={i} opacity={p}><circle cx={cx} cy={cy} r={g.r * p} fill="none" stroke={C.tealHi} strokeOpacity={.4} strokeDasharray="6 8" strokeWidth={2} /><text x={cx + g.r * .72} y={cy - g.r * .72} fontFamily={F.num} fontSize={20} fill={C.faint}>{g.t}</text></g>; })}
        {st.map((s, i) => { const p = prog(f, 40 + i * 12, 14, 'soft'); const x = cx + s.r * Math.cos(s.a * Math.PI / 180), y = cy + s.r * Math.sin(s.a * Math.PI / 180); return <g key={i} opacity={p}>
          <path d={`M ${cx} ${cy} L ${x} ${cy} L ${x} ${y}`} pathLength={1} fill="none" stroke={s.c} strokeWidth={3} strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} />
          <circle cx={x} cy={y} r={22} fill={s.c} opacity={.25} filter="url(#peGlow)" /><circle cx={x} cy={y} r={10} fill="#0B1220" stroke={s.c} strokeWidth={3} /></g>; })}
        <circle cx={cx} cy={cy} r={14} fill={C.gold} /><circle cx={cx} cy={cy} r={30} fill={C.gold} opacity={.2} />
      </svg>
      {st.map((s, i) => { const p = prog(f, 46 + i * 12, 14, 'soft'); return <Abs key={i} x={660} y={140 + i * 130} style={{...rise(p, 12), width: 480}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}><div style={{width: 14, height: 14, borderRadius: 7, background: s.c}} /><Txt size={32}>{s.n}</Txt><Txt size={26} color={s.c} style={{marginLeft: 'auto'}}>{s.m}</Txt></div>
        <div style={{marginTop: 14, height: 10, borderRadius: 5, background: 'rgba(255,255,255,.08)'}}><div style={{width: `${[33, 22, 100][i] * p}%`, height: '100%', borderRadius: 5, background: s.c}} /></div>
      </Abs>; })}
    </Panel>
  </Stage>;
};

/* PE07 学区对口链 */
export const PeSchoolLink: React.FC = () => {
  const f = useCurrentFrame();
  const N = [{x: 160, t: '滨江二期', s: '小区', img: 'clean_complex.jpg'}, {x: 560, t: '实验小学', s: '对口 · 划片内', img: 'district.jpg'}, {x: 960, t: '第一中学', s: '对口 · 九年一贯', img: 'tower.jpg'}];
  return <Stage plan={PE07} bg="garden">
    <Panel plan={PE07} en="SCHOOL" cn="学区对口" tone="gold">
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}>
        {[0, 1].map((i) => <FlowLine key={i} pts={[[N[i].x + 110, 300], [N[i + 1].x - 110, 300]]} color={C.gold} draw={prog(f, 36 + i * 22, 18, 'soft')} width={4} comet={null} />)}
      </svg>
      {N.map((n, i) => { const p = prog(f, 14 + i * 22, 16, 'push'); return <div key={i} style={{position: 'absolute', left: n.x - 100, top: 190, width: 200, textAlign: 'center', ...rise(p, 20)}}>
        <Pic src={n.img} x={20} y={0} w={160} h={160} r={80} style={{position: 'relative', margin: '0 auto', border: `3px solid ${i ? C.gold : C.ice}`}} />
        <Txt size={32} style={{marginTop: 18}}>{n.t}</Txt><Txt size={24} color={i ? C.goldHi : C.mute}>{n.s}</Txt>
        {i > 0 && <div style={{marginTop: 12, display: 'flex', justifyContent: 'center'}}><Tick p={prog(f, 30 + i * 22, 14, 'soft')} size={40} color={C.teal} /></div>}
      </div>; })}
      <Abs x={60} y={540} style={{opacity: prog(f, 90, 14, 'soft')}}><Chip text="以教育局当年划片为准，签约前再核实" color={C.ice} size={24} /></Abs>
    </Panel>
  </Stage>;
};

/* PE11 商业配套：生活圈三层 */
export const PeCommercial: React.FC = () => {
  const f = useCurrentFrame();
  const L = [{m: '5 分钟', items: ['便利店', '菜场', '药店'], c: C.teal}, {m: '10 分钟', items: ['超市', '餐饮街'], c: C.gold}, {m: '15 分钟', items: ['购物中心', '影院'], c: C.ember}];
  return <Stage plan={PE11} bg="dusk">
    <Panel plan={PE11} en="LIFE CIRCLE" cn="15 分钟生活圈" tone="ember" color={C.emberHi}>
      {L.map((l, i) => { const p = prog(f, 18 + i * 20, 20, 'push'); return <div key={i} style={{position: 'absolute', left: 60, top: 130 + i * 150, width: 1080, height: 120, borderRadius: 18, background: `linear-gradient(90deg, ${l.c}22, transparent)`, border: `1px solid ${l.c}44`, ...rise(p, 16)}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 8, borderRadius: 4, background: l.c}} />
        <Txt size={24} color={C.mute} style={{position: 'absolute', left: 36, top: 18}}>步行</Txt>
        <Num v={l.m.split(' ')[0]} u="分钟" size={52} style={{position: 'absolute', left: 34, top: 44}} grad={i === 0 ? TEAL_TEXT : i === 1 ? GOLD_TEXT : undefined} />
        <div style={{position: 'absolute', left: 280, top: 36, display: 'flex', gap: 18}}>{l.items.map((t, j) => <div key={t} style={{opacity: prog(f, 30 + i * 20 + j * 6, 12, 'soft')}}><Chip text={t} color={l.c} size={28} /></div>)}</div>
      </div>; })}
    </Panel>
  </Stage>;
};

/* PE13 容积率 / 绿化率：地块俯视 + 楼栋长高 + 绿地铺开 */
export const PeDensityGreen: React.FC = () => {
  const f = useCurrentFrame(), g = prog(f, 20, 30, 'soft'), b = prog(f, 40, 30, 'push');
  const blds = [[120, 150], [300, 150], [120, 330], [300, 330], [210, 470]];
  return <Stage plan={PE13} bg="garden">
    <Panel plan={PE13} en="DENSITY" cn="容积率 · 绿化率" tone="teal" color={C.tealHi}>
      <div style={{position: 'absolute', left: 60, top: 110, width: 500, height: 480, borderRadius: 18, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.03)', overflow: 'hidden'}}>
        {Array.from({length: 14}, (_, i) => <div key={i} style={{position: 'absolute', left: (i * 97) % 440, top: (i * 151) % 420, width: 90, height: 70, borderRadius: 30, background: 'radial-gradient(circle, rgba(63,200,176,.55), rgba(63,200,176,0) 70%)', transform: `scale(${g})`}} />)}
        <svg width={500} height={480} style={{position: 'absolute', left: 0, top: 0}}>
          {blds.map(([x, y], i) => { const h = (70 + (i % 3) * 30) * b, w = 70, dpt = 36; return <g key={i} transform={`translate(${x} ${y + 40})`}>
            <ellipse cx={w / 2 + 10} cy={dpt / 2 + 6} rx={w * .8} ry={dpt * .7} fill="rgba(0,0,0,.35)" />
            <polygon points={`0,0 ${w},0 ${w},${-h} 0,${-h}`} fill="#7D8FAE" />
            <polygon points={`${w},0 ${w + dpt * .8},${-dpt * .5} ${w + dpt * .8},${-dpt * .5 - h} ${w},${-h}`} fill="#4E5E7C" />
            <polygon points={`0,${-h} ${w},${-h} ${w + dpt * .8},${-dpt * .5 - h} ${dpt * .8},${-dpt * .5 - h}`} fill="#D6E0F0" />
            {Array.from({length: Math.floor(h / 16)}, (_, k) => <line key={k} x1={6} x2={w - 6} y1={-10 - k * 16} y2={-10 - k * 16} stroke="rgba(255,236,200,.35)" strokeWidth={2} />)}
          </g>; })}
        </svg>
      </div>
      <Abs x={640} y={150} style={rise(b, 12)}><Txt size={28} color={C.mute}>容积率</Txt><Num v={(2.2 * b).toFixed(1)} size={110} /><Txt size={24} color={C.faint}>越低越不挤：≤ 2.5 舒适</Txt></Abs>
      <Abs x={640} y={380} style={rise(g, 12)}><Txt size={28} color={C.mute}>绿化率</Txt><Num v={`${Math.round(35 * g)}`} u="%" size={110} grad={TEAL_TEXT} /><Txt size={24} color={C.faint}>新小区一般 ≥ 30%</Txt></Abs>
    </Panel>
  </Stage>;
};

/* PE14 车位比 */
export const PeParkingRatio: React.FC = () => {
  const f = useCurrentFrame();
  return <Stage plan={PE14} bg="night">
    <Panel plan={PE14} en="PARKING" cn="车位比" tone="navy" color={C.ice}>
      {Array.from({length: 10}, (_, i) => { const p = prog(f, 14 + i * 3, 12, 'soft'), has = i < 8, q = prog(f, 44 + i * 4, 12, 'push'); return <div key={i} style={{position: 'absolute', left: 70 + i * 106, top: 140, width: 90, ...rise(p, 14)}}>
        <svg width={90} height={90}><path d="M45 12 L80 42 L80 82 L10 82 L10 42 Z" fill="none" stroke={has ? C.iceHi : C.wineHi} strokeWidth={4} strokeLinejoin="round" /><rect x={36} y={56} width={18} height={26} fill={has ? C.iceHi : C.wineHi} /></svg>
        <div style={{marginTop: 30, width: 90, height: 150, borderRadius: 8, border: `2px dashed ${has ? 'rgba(156,196,255,.5)' : 'rgba(224,122,142,.7)'}`, position: 'relative'}}>
          {has && <div style={{position: 'absolute', left: 14, right: 14, top: 18, height: 110, borderRadius: 14, background: 'linear-gradient(180deg,#9CC4FF,#3E5F92)', opacity: q, transform: `translateY(${(1 - q) * 60}px)`}} />}
          {!has && <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', opacity: prog(f, 84, 12, 'soft')}}><Tick p={prog(f, 86, 14, 'soft')} size={44} color={C.wineHi} cross /></div>}
        </div>
      </div>; })}
      <Abs x={70} y={520} style={{opacity: prog(f, 80, 14, 'soft')}}><Num v="1 : 0.8" size={70} /></Abs>
      <Abs x={400} y={540} style={{opacity: prog(f, 90, 14, 'soft')}}><Chip text="10 户只有 8 个车位，晚归抢位" color={C.wineHi} size={26} /></Abs>
    </Panel>
  </Stage>;
};

/* PE19 嫌恶设施：卫星底 + 风险源警示圈 */
// 风险源都在东南岸（与小区同岸），测距线不过河；点位在 plan/geo.ts
const HZ = [{x: HZ_PTS.road[0], y: HZ_PTS.road[1], t: '高架 · 250m', r: 70}, {x: HZ_PTS.waste[0], y: HZ_PTS.waste[1], t: '垃圾站 · 600m', r: 60}, {x: HZ_PTS.power[0], y: HZ_PTS.power[1], t: '高压线 · 800m', r: 60}];
export const PeNimby: React.FC = () => {
  const f = useCurrentFrame(), H = PE19_HOME;
  return <Stage plan={PE19} bg="void" hud={<><AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 48%, rgba(4,8,14,0) 40%, rgba(4,8,14,.7) 100%)'}} />
    <div style={{position: 'absolute', right: 70, top: 56, fontFamily: F.num, fontSize: 16, letterSpacing: 2, color: 'rgba(214,226,244,.38)'}}>IMAGERY · USGS NATIONAL MAP（公有领域）</div></>}>
    <MapBase dim={.08} />
    <MapSvg>
      <circle cx={H.x} cy={H.y} r={380 * prog(f, 30, 24, 'push')} fill="none" stroke={C.gold} strokeOpacity={.5} strokeWidth={2} strokeDasharray="10 10" />
      {HZ.map((h, i) => { const p = prog(f, 44 + i * 12, 14, 'soft'); return <g key={i}>
        <line x1={H.x} y1={H.y} x2={H.x + (h.x - H.x) * p} y2={H.y + (h.y - H.y) * p} stroke={i ? 'rgba(255,255,255,.35)' : C.wineHi} strokeWidth={2} strokeDasharray="6 8" />
        <circle cx={h.x} cy={h.y} r={h.r * p} fill={C.wine} fillOpacity={.22} stroke={C.wineHi} strokeWidth={2} />
        <Pulse x={h.x} y={h.y} color={C.wineHi} r={9} on={p} phase={i * 12} />
      </g>; })}
      <Pulse x={H.x} y={H.y} color={C.gold} r={13} on={1} />
    </MapSvg>
    {HZ.map((h, i) => <Label key={i} x={h.x + 26} y={h.y - 64} text={h.t} color={C.wineHi} size={22} p={prog(f, 54 + i * 12, 12, 'soft')} />)}
    <Label x={H.x + 30} y={H.y + 20} text="滨江二期" color={C.goldHi} size={22} p={prog(f, 20, 12, 'soft')} />
    <Label x={H.x - 420} y={H.y - 300} text="高架离小区不到 300 米：噪音和粉尘" color={C.wineHi} size={22} p={prog(f, 96, 14, 'soft')} />
  </Stage>;
};

/* PE23 通勤距离：两点 + 距离 + 时钟扫过 + 方式对比 */
export const PeCommuteDistance: React.FC = () => {
  const f = useCurrentFrame(), d = prog(f, 18, 30, 'push'), clk = prog(f, 40, 50, 'soft');
  const A = [110, 330], B = [560, 200];
  const modes = [{k: '地铁', v: 35, c: C.teal}, {k: '开车', v: 50, c: C.wineHi}, {k: '骑行', v: 60, c: C.gold}];
  return <Stage plan={PE23} bg="city">
    <Panel plan={PE23} en="COMMUTE" cn="通勤距离" tone="navy" color={C.ice}>
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}>
        {/* 示意小地图：河 + 桥，路线沿街走、从桥上过河（plan/geo.ts，plan:check 检查） */}
        <path d={'M ' + P23_RIVER.map((q) => q.join(' ')).join(' L ') + ' Z'} fill="rgba(60,140,200,.32)" stroke="rgba(140,200,240,.5)" strokeWidth={1.5} opacity={cl(prog(f, 4, 14, 'soft'))} />
        {P23_BRIDGES.map((b) => { const on = cl((d - .32) * 6); return <g key={b.id}>
          <line x1={b.a[0]} y1={b.a[1]} x2={b.b[0]} y2={b.b[1]} stroke="rgba(220,230,245,.35)" strokeWidth={14} strokeLinecap="round" opacity={cl(prog(f, 4, 14, 'soft'))} />
          <line x1={b.a[0]} y1={b.a[1]} x2={b.b[0]} y2={b.b[1]} stroke={C.goldHi} strokeOpacity={.5} strokeWidth={22} strokeLinecap="round" filter="url(#p23g)" opacity={on} />
          <line x1={b.a[0]} y1={b.a[1]} x2={b.b[0]} y2={b.b[1]} stroke="#FFF6E0" strokeWidth={2} strokeLinecap="round" opacity={on} /></g>; })}
        <defs><filter id="p23g" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="6" /></filter></defs>
        <path d={'M ' + P23_ROUTE.pts.map((q) => q.join(' ')).join(' L ')} pathLength={1} fill="none" stroke={C.iceHi} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - d} />
        <circle cx={A[0]} cy={A[1]} r={14} fill={C.gold} /><circle cx={B[0]} cy={B[1]} r={14} fill={C.iceHi} opacity={cl(d * 2)} />
        <g transform="translate(330 480)"><circle r={80} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth={14} />
          <circle r={80} fill="none" stroke={C.teal} strokeWidth={14} strokeDasharray={`${2 * Math.PI * 80 * (35 / 60) * clk} 999`} transform="rotate(-90)" strokeLinecap="round" />
          <line x1={0} y1={0} x2={60 * Math.sin(2 * Math.PI * (35 / 60) * clk)} y2={-60 * Math.cos(2 * Math.PI * (35 / 60) * clk)} stroke="#FFF" strokeOpacity={.8} strokeWidth={4} strokeLinecap="round" /></g>
      </svg>
      <Abs x={A[0] - 30} y={A[1] + 24}><Txt size={24} color={C.goldHi}>家</Txt></Abs>
      <Abs x={B[0] - 20} y={B[1] - 56} style={{opacity: d}}><Txt size={24} color={C.iceHi}>公司</Txt></Abs>
      <Abs x={400} y={262} style={{opacity: d}}><Num v={`${Math.round(12 * d)}`} u="公里" size={56} /></Abs>
      {modes.map((m, i) => { const p = prog(f, 50 + i * 10, 20, 'push'); return <Abs key={i} x={680} y={160 + i * 120} style={{display: 'flex', alignItems: 'center', gap: 18, opacity: cl(p * 3)}}>
        <Txt size={30} style={{width: 70}}>{m.k}</Txt><div style={{width: 320 * (m.v / 60) * p, height: 26, borderRadius: 13, background: m.c}} /><Txt size={30} font={F.num} color={m.c}>{`${m.v} 分钟`}</Txt></Abs>; })}
      <Abs x={680} y={530} style={{opacity: prog(f, 92, 14, 'soft')}}><Chip text="单程 45 分钟以内比较舒服" color={C.teal} size={26} /></Abs>
    </Panel>
  </Stage>;
};
export {WINE_TEXT};
