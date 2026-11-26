import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {C} from '../theme';
import {Chip, FlowLine, Label, MapBase, MapSvg, Pulse, Tick, cl, pointAt, prog, type Pt} from './kit';
import {DIST, HOME, MG25, MG26, MG27, MG28, MG29, MG30, OFFICE, SCHOOL} from '../plan/mg';
import {NODES, POI_PTS, R as ROUTE, STATIONS, SAT_BRIDGES} from '../plan/geo';
import {BridgeGlow} from './kit';
import {MapCoreGlow} from '../lib/glow';
import type {Plan} from '../lib/motion';

/** 地图镜头外框：四周压暗 + 右下角影像来源 */
const MapHud: React.FC = () => <>
  <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 48%, rgba(4,8,14,0) 40%, rgba(4,8,14,.7) 100%)', pointerEvents: 'none'}} />
  <div style={{position: 'absolute', right: 70, top: 56, fontFamily: 'Num, Arial', fontSize: 16, letterSpacing: 2, color: 'rgba(214,226,244,.38)'}}>IMAGERY · USGS NATIONAL MAP（公有领域）</div>
</>;
const MapStage: React.FC<{plan: Plan; dim?: number; children: React.ReactNode}> = ({plan, dim, children}) =>
  <Stage plan={plan} bg="void" hud={<MapHud />}><MapBase dim={dim} />{children}</Stage>;

const H: Pt = [HOME.x, HOME.y];
// 路线由 plan/geo.ts 的道路图节点生成：沿街走，过河只走桥（plan:check 第 9 项）
export const LINES: {pts: Pt[]; c: string; at: number; st: Pt[]; br: string[]}[] = [
  {pts: ROUTE.teal.pts, c: C.teal, at: 6, st: STATIONS.teal.map((n) => NODES[n]), br: ROUTE.teal.bridges},
  {pts: ROUTE.gold.pts, c: C.gold, at: 20, st: STATIONS.gold.map((n) => NODES[n]), br: ROUTE.gold.bridges},
  {pts: ROUTE.ice.pts, c: C.iceHi, at: 34, st: STATIONS.ice.map((n) => NODES[n]), br: ROUTE.ice.bridges},
];
/** 路线经过的桥：路线描到桥时桥面亮起一道细高光 */
const bridgeOn = (br: string[], pts: Pt[], drawn: number) => SAT_BRIDGES.filter((b) => br.includes(b.id)).map((b) => {
  const i = pts.findIndex((q) => (q[0] === b.a[0] && q[1] === b.a[1]) || (q[0] === b.b[0] && q[1] === b.b[1]));
  let L = 0; const tot = pts.slice(1).reduce((n, q, k) => n + Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]), 0);
  for (let k = 1; k <= i; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return {b, on: cl((drawn - L / tot) * 8)};
});

/* 25 地铁流光 */
export const MgMetroFlow: React.FC = () => {
  const f = useCurrentFrame();
  return <MapStage plan={MG25}>
    <MapSvg>
      {LINES.flatMap((l, i) => bridgeOn(l.br, l.pts, prog(f, l.at, 40, 'soft')).map(({b, on}) => <BridgeGlow key={`${i}${b.id}`} a={b.a} b={b.b} on={on} />))}
      {LINES.map((l, i) => { const d = prog(f, l.at, 40, 'soft'); return <FlowLine key={i} pts={l.pts} color={l.c} draw={d} width={6} comet={d < 1 ? d : ((f - l.at - 40) / 70) % 1} />; })}
      {LINES.flatMap((l, i) => l.st.map((p, j) => <Pulse key={`${i}${j}`} x={p[0]} y={p[1]} color={l.c} r={8} on={prog(f, l.at + 26 + j * 6, 12, 'soft')} phase={j * 9} />))}
      <Pulse x={H[0]} y={H[1]} color={C.gold} r={15} on={prog(f, 60, 14, 'soft')} period={50} />
    </MapSvg>
    <Label x={H[0] + 34} y={H[1] - 64} text="滨江二期 · 三线换乘" color={C.goldHi} p={prog(f, 78, 14, 'soft')} size={22} />
    <Label x={H[0] + 34} y={H[1] - 16} text="步行 6 分钟" color={C.teal} p={prog(f, 100, 14, 'soft')} size={22} />
  </MapStage>;
};

/* 26 通勤等时圈：有机形状，外到内依次铺开 */
const blob = (r: number, seed: number) => Array.from({length: 48}, (_, i) => {
  const a = (i / 48) * Math.PI * 2, k = 1 + .16 * Math.sin(a * 3 + seed) + .08 * Math.sin(a * 5 + seed * 2);
  return `${i ? 'L' : 'M'} ${H[0] + Math.cos(a) * r * k * 1.15} ${H[1] + Math.sin(a) * r * k * .9}`;
}).join(' ') + ' Z';
export const MgIsochrone: React.FC = () => {
  const f = useCurrentFrame();
  const R = [{r: 420, c: C.wine, t: '45 分钟', at: 40}, {r: 270, c: C.ember, t: '30 分钟', at: 52}, {r: 130, c: C.teal, t: '15 分钟', at: 64}];
  return <MapStage plan={MG26}>
    <MapSvg>
      {R.map((z, i) => { const p = prog(f, z.at, 26, 'push'); return <g key={i} transform={`translate(${H[0]} ${H[1]}) scale(${.4 + .6 * p}) translate(${-H[0]} ${-H[1]})`} opacity={p}>
        <path d={blob(z.r, i * 1.7)} fill={z.c} fillOpacity={.16} stroke={z.c} strokeWidth={3} strokeOpacity={.9} />
        <path d={blob(z.r, i * 1.7)} fill="none" stroke={z.c} strokeWidth={14} strokeOpacity={.25} filter="url(#mgGlow)" />
      </g>; })}
      <Pulse x={H[0]} y={H[1]} color={C.gold} r={13} on={1} />
    </MapSvg>
    {R.map((z, i) => <Label key={i} x={H[0] + z.r * 1.05 - 40} y={H[1] - 24 - z.r * .2} text={z.t} color={z.c} p={prog(f, z.at + 18, 12, 'soft')} size={24} />)}
  </MapStage>;
};

/* 27 板块高亮 */
const AREAS: {n: string; pts: Pt[]}[] = [
  {n: '城北', pts: [[560, 120], [980, 100], [1010, 250], [900, 380], [640, 330]]},
  {n: '滨江', pts: [[1240, 330], [1480, 300], [1560, 640], [1260, 760], [1080, 610]]},
  {n: '高新', pts: [[1500, 120], [1860, 160], [1840, 480], [1520, 420]]},
];
/** 内容参数：锁定板块的标签（只换文字） */
export const MgDistrictHighlight: React.FC<{hiLabel?: string; names?: string[]; sub?: string; cueAt?: number[]}> = ({hiLabel = '滨江板块 · 均价 3.6 万', names, sub, cueAt}) => {
  const f = useCurrentFrame(), hi = prog(f, 36, 22, 'soft');
  const ctr = (p: Pt[]) => p.reduce((a, b) => [a[0] + b[0] / p.length, a[1] + b[1] / p.length], [0, 0]);
  return <MapStage plan={MG27}>
    <MapSvg>
      {AREAS.map((a, i) => { const isH = a.n === '滨江', p = prog(f, 4 + i * 8, 18, 'soft'); const d = 'M ' + a.pts.map((q) => q.join(' ')).join(' L ') + ' Z';
        return <g key={a.n} opacity={p * (isH ? 1 : 1 - .55 * hi)}>
          <path d={d} fill={isH ? C.gold : C.ice} fillOpacity={isH ? .1 + .14 * hi : .08} stroke={isH ? C.gold : C.ice} strokeWidth={isH ? 3 + 2 * hi : 2} strokeDasharray={isH ? undefined : '10 8'} strokeLinejoin="round" />
          {isH && <path d={d} pathLength={1} fill="none" stroke={C.goldHi} strokeWidth={16} strokeOpacity={.35 * hi} filter="url(#mgGlow)" />}
          {isH && <path d={d} pathLength={1} fill="none" stroke="#FFF" strokeWidth={3} strokeDasharray=".06 .94" strokeDashoffset={-(f / 90)} opacity={hi} />}
        </g>; })}
      {/* v6.0.3 核心区域光效：锁定后呼吸光晕 + 落点光圈 + 区域扫光 + 描边流光 */}
      {AREAS.filter((a) => a.n === '滨江').map((a) => <MapCoreGlow key="core" id="mg27core" pts={a.pts} at={36} on={hi} />)}
    </MapSvg>
    {AREAS.map((a, i) => { const [x, y] = ctr(a.pts); const isH = a.n === '滨江'; return <Label key={a.n} x={x} y={y - 24} anchor="c" text={isH ? hiLabel : names?.[i] ?? a.n} color={isH ? C.goldHi : C.ice} size={isH ? 22 : 24} p={prog(f, 10 + i * 8, 14, 'soft') * (isH ? 1 : 1 - .5 * hi)} />; })}
    {sub && AREAS.filter((a) => a.n === '滨江').map((a) => { const [x, y] = ctr(a.pts); return <Label key="sub" x={x} y={y + 22} anchor="c" text={sub} color={C.text} size={22} p={prog(f, cueAt?.[0] ?? 80, 14, 'soft')} />; })}
  </MapStage>;
};

/* 28 配套点亮 */
const POI = [{n: '学校', p: POI_PTS.school, r: ROUTE.poiSchool, c: C.teal}, {n: '医院', p: POI_PTS.hosp, r: ROUTE.poiHosp, c: C.wineHi}, {n: '商场', p: POI_PTS.mall, r: ROUTE.poiMall, c: C.ember}, {n: '公园', p: POI_PTS.park, r: ROUTE.poiPark, c: C.tealHi}].map((q) => ({...q, x: q.p[0], y: q.p[1]}));
export const MgPOIPop: React.FC = () => {
  const f = useCurrentFrame();
  return <MapStage plan={MG28}>
    <MapSvg>
      <circle cx={H[0]} cy={H[1]} r={330 * prog(f, 30, 30, 'push')} fill={C.gold} fillOpacity={.05} stroke={C.gold} strokeOpacity={.55} strokeWidth={2} strokeDasharray="10 10" />
      {POI.map((p, i) => { const t = 50 + i * 14; return <g key={p.n}>
        <FlowLine pts={p.r.pts} color={p.c} draw={prog(f, t, 14, 'soft')} width={3} comet={null} />
        <Pulse x={p.x} y={p.y} color={p.c} r={10} on={prog(f, t + 10, 12, 'soft')} phase={i * 10} />
      </g>; })}
      <Pulse x={H[0]} y={H[1]} color={C.gold} r={14} on={1} />
      <MapCoreGlow id="mg28core" pts={Array.from({length: 16}, (_, k) => [H[0] + 70 * Math.cos(k * Math.PI / 8), H[1] + 70 * Math.sin(k * Math.PI / 8)] as Pt)} at={30} on={prog(f, 30, 20, 'soft')} />
    </MapSvg>
    <Label x={H[0] + 330 * .72} y={H[1] + 330 * .72} text="2 km" color={C.gold} size={20} p={prog(f, 50, 12, 'soft')} />
    {POI.map((p, i) => <Label key={p.n} x={p.x + 24} y={p.y - 56} text={p.n} color={p.c} size={24} p={prog(f, 62 + i * 14, 12, 'soft')} />)}
  </MapStage>;
};

/* 29 学区范围 */
const ZONE: Pt[] = [[1120, 470], [1340, 420], [1350, 560], [1240, 700], [1080, 660]];
export const MgSchoolZone: React.FC = () => {
  const f = useCurrentFrame(), z = prog(f, 8, 24, 'soft');
  const d = 'M ' + ZONE.map((q) => q.join(' ')).join(' L ') + ' Z';
  return <MapStage plan={MG29}>
    <MapSvg>
      <path d={d} fill={C.teal} fillOpacity={.16 * z} stroke={C.teal} strokeWidth={3} strokeDasharray="14 10" strokeDashoffset={-f * .6} opacity={z} />
      <path d={d} fill="none" stroke={C.teal} strokeWidth={14} strokeOpacity={.22 * z} filter="url(#mgGlow)" />
      <MapCoreGlow id="mg29core" pts={ZONE} at={32} on={prog(f, 32, 18, 'soft')} />
      <line x1={SCHOOL.B.x} y1={SCHOOL.B.y} x2={SCHOOL.x} y2={SCHOOL.y} stroke="#FFF" strokeOpacity={.5 * prog(f, 74, 14, 'soft')} strokeWidth={2} strokeDasharray="6 8" />
      <Pulse x={SCHOOL.x} y={SCHOOL.y} color={C.goldHi} r={13} on={prog(f, 14, 14, 'soft')} />
      <Pulse x={SCHOOL.A.x} y={SCHOOL.A.y} color={C.teal} r={10} on={prog(f, 30, 12, 'soft')} />
      <Pulse x={SCHOOL.B.x} y={SCHOOL.B.y} color={C.wineHi} r={10} on={prog(f, 40, 12, 'soft')} />
    </MapSvg>
    <Label x={SCHOOL.x - 60} y={SCHOOL.y - 70} text="重点小学" color={C.goldHi} size={22} p={prog(f, 18, 12, 'soft')} />
    <div style={{position: 'absolute', left: SCHOOL.A.x - 40, top: SCHOOL.A.y + 22, display: 'flex', alignItems: 'center', gap: 8, opacity: prog(f, 48, 10, 'soft')}}><Tick p={prog(f, 50, 14, 'soft')} size={36} color={C.teal} /><Chip text="A 在划片内" color={C.teal} size={20} dot={false} /></div>
    <div style={{position: 'absolute', left: SCHOOL.B.x - 40, top: SCHOOL.B.y + 22, display: 'flex', alignItems: 'center', gap: 8, opacity: prog(f, 76, 10, 'soft')}}><Tick p={prog(f, 78, 14, 'soft')} size={36} color={C.wineHi} cross /><Chip text="B 近 · 划片外" color={C.wineHi} size={20} dot={false} /></div>
  </MapStage>;
};

/* 30 路线对比：同时出发，地铁先到 */
const CAR: Pt[] = ROUTE.car.pts, METRO: Pt[] = ROUTE.metro.pts;
export const MgRouteCompare: React.FC = () => {
  const f = useCurrentFrame();
  const m = prog(f, 40, 50, 'pan'), c = prog(f, 40, 95, 'pan');
  const tag = (pts: Pt[], t: number): Pt => pointAt(pts, cl(t));
  const [mx, my] = tag(METRO, m), [cx, cy] = tag(CAR, c);
  return <MapStage plan={MG30}>
    <MapSvg>
      {[...bridgeOn(ROUTE.car.bridges, CAR, c), ...bridgeOn(ROUTE.metro.bridges, METRO, m)].map(({b, on}) => <BridgeGlow key={b.id} a={b.a} b={b.b} on={on} />)}
      <FlowLine pts={CAR} color={C.wineHi} draw={c} width={5} comet={c < 1 ? c : null} flow={false} />
      <FlowLine pts={METRO} color={C.teal} draw={m} width={6} comet={m < 1 ? m : null} />
      <Pulse x={H[0]} y={H[1]} color={C.gold} r={13} on={1} />
      <Pulse x={OFFICE.x} y={OFFICE.y} color={C.iceHi} r={12} on={prog(f, 20, 14, 'soft')} />
    </MapSvg>
    <Label x={OFFICE.x - 150} y={OFFICE.y - 74} text="公司" color={C.iceHi} size={24} p={prog(f, 24, 12, 'soft')} />
    <div style={{position: 'absolute', left: mx + 20, top: my - 70, opacity: prog(f, 44, 10, 'soft')}}><Chip text={`地铁 ${Math.round(28 * m)} 分钟`} color={C.teal} size={22} /></div>
    <div style={{position: 'absolute', left: cx + 20, top: cy + 14, opacity: prog(f, 44, 10, 'soft')}}><Chip text={`开车 ${Math.round(52 * c)} 分钟`} color={C.wineHi} size={22} /></div>
  </MapStage>;
};
