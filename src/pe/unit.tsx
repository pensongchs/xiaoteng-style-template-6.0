import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Txt, GradText} from '../lib/ui';
import {C, F} from '../theme';
import {Card, Chip, FlowLine, Pic, Tick, cl, pointAt, prog, rise, type Pt} from '../mg/kit';
import {FLOW, PE06, PE08, PE09, PE10, PE12, PE15, PE16, PE17, PE18, PE21} from '../plan/pe';
import {Abs, EMBER_TEXT, GOLD_TEXT, Num, Panel, TEAL_TEXT, WINE_TEXT} from './kit';
import {GLINT} from '../plan/glint';

const Hatch: React.FC<{id: string; c: string}> = ({id, c}) => <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="12" fill={c} opacity=".7" /></pattern>;

/* PE06 得房率 */
export const PeUsableArea: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 30, 30, 'push'), k = 1 - (1 - Math.sqrt(.78)) * p;
  const S = 420, x = 100, y = 120, ins = (S - S * k) / 2;
  return <Stage plan={PE06} bg="interior">
    <Panel plan={PE06} en="USABLE AREA" cn="得房率" tone="navy" color={C.ice}>
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}><defs><Hatch id="h6" c={C.wine} /></defs>
        <rect x={x} y={y} width={S} height={S} rx={8} fill="url(#h6)" opacity={cl(p * 2)} />
        <rect x={x} y={y} width={S} height={S} rx={8} fill="none" stroke={C.wineHi} strokeWidth={3} />
        <rect x={x + ins} y={y + ins} width={S * k} height={S * k} rx={6} fill="#1A2A44" stroke={C.iceHi} strokeWidth={3} />
      </svg>
      <Pic src="floorplan.png" x={x + ins + 6} y={y + ins + 6} w={S * k - 12} h={S * k - 12} r={4} fade={false} />
      <Abs x={640} y={130}><Txt size={28} color={C.mute}>建筑面积</Txt><Num v="100" u="㎡" size={70} /></Abs>
      <Abs x={640} y={270} style={rise(p, 12)}><Txt size={28} color={C.mute}>套内面积</Txt><Num v={`${Math.round(100 - 22 * p)}`} u="㎡" size={70} grad={TEAL_TEXT} /></Abs>
      <Abs x={640} y={410} style={rise(prog(f, 62, 14), 12)}><Txt size={28} color={C.mute}>得房率</Txt><Num v="78" u="%" size={90} grad={GOLD_TEXT} /></Abs>
      <Abs x={900} y={440} style={{opacity: prog(f, 74, 14, 'soft')}}><Chip text="公摊 22㎡" color={C.wineHi} size={26} /></Abs>
    </Panel>
  </Stage>;
};

/* PE08 物业评分 */
export const PePropertyMgmt: React.FC = () => {
  const f = useCurrentFrame(), st = 4.5 * prog(f, 18, 30, 'soft');
  const sv = ['24 小时安保', '每日保洁', '园林养护', '报修 30 分钟响应'];
  return <Stage plan={PE08} bg="garden">
    <Panel plan={PE08} en="PROPERTY" cn="物业" tone="gold">
      <Pic src="clean_complex.jpg" x={48} y={110} w={460} h={300} r={18} />
      <Abs x={48} y={430} style={{display: 'flex', gap: 8}}>{Array.from({length: 5}, (_, i) => { const fill = cl(st - i); return <svg key={i} width={56} height={56} viewBox="0 0 24 24"><defs><linearGradient id={`st${i}`}><stop offset={fill} stopColor={C.gold} /><stop offset={fill} stopColor="rgba(255,255,255,.12)" /></linearGradient></defs><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z" fill={`url(#st${i})`} /></svg>; })}</Abs>
      <Abs x={48} y={500}><Num v="2.8" u="元/㎡/月" size={64} grad={GOLD_TEXT} /></Abs>
      {sv.map((s, i) => { const p = prog(f, 40 + i * 10, 14, 'soft'); return <Abs key={s} x={600} y={130 + i * 110} style={{display: 'flex', alignItems: 'center', gap: 18, ...rise(p, 12)}}><Tick p={prog(f, 44 + i * 10, 14, 'soft')} size={46} color={C.teal} /><Txt size={34}>{s}</Txt></Abs>; })}
    </Panel>
  </Stage>;
};

/* PE09 楼间距日照：剖面 + 冬至光线 + 被挡楼层 */
export const PeBuildingSpacing: React.FC = () => {
  const f = useCurrentFrame(), ray = prog(f, 30, 30, 'soft'), sh = prog(f, 60, 20, 'soft');
  const g = 560, fH = 420 / 14, hit = g - 6 * fH;
  const sun: Pt = [40, 180 - 260 * (hit - 180) / 340], end: Pt = [640, hit];
  const [rx, ry] = pointAt([sun, [300, 180], end], ray);
  return <Stage plan={PE09} bg="dusk">
    <Panel plan={PE09} en="SPACING · SUNLIGHT" cn="间距 · 日照" tone="ember" color={C.emberHi}>
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}><defs><Hatch id="h9" c={C.wine} /><filter id="sg"><feGaussianBlur stdDeviation="8" /></filter></defs>
        <line x1={40} x2={1160} y1={g} y2={g} stroke="rgba(255,255,255,.25)" strokeWidth={2} />
        <rect x={120} y={180} width={180} height={g - 180} fill="#2A3346" stroke="rgba(255,255,255,.2)" />
        <rect x={640} y={g - 420} width={180} height={420} fill="#33405A" stroke="rgba(255,255,255,.25)" />
        {Array.from({length: 13}, (_, i) => <line key={i} x1={640} x2={820} y1={g - (i + 1) * fH} y2={g - (i + 1) * fH} stroke="rgba(255,255,255,.12)" />)}
        <polygon points={`300,180 640,${hit} 640,${g} 300,${g}`} fill="rgba(4,8,16,.45)" opacity={sh} />
        <rect x={640} y={hit} width={180} height={g - hit} fill="url(#h9)" opacity={sh} />
        <circle cx={sun[0]} cy={sun[1]} r={26} fill={C.emberHi} /><circle cx={sun[0]} cy={sun[1]} r={60} fill={C.ember} opacity={.3} filter="url(#sg)" />
        <line x1={sun[0]} y1={sun[1]} x2={rx} y2={ry} stroke={C.goldHi} strokeOpacity={.8} strokeWidth={4} strokeLinecap="round" />
        <line x1={sun[0]} y1={sun[1]} x2={rx} y2={ry} stroke={C.gold} strokeWidth={16} strokeOpacity={.3} strokeLinecap="round" filter="url(#sg)" />
        <g opacity={prog(f, 20, 14, 'soft')}><line x1={306} x2={634} y1={g + 30} y2={g + 30} stroke={C.iceHi} strokeWidth={2} /><path d={`M306 ${g + 30} l12 -7 v14 z M634 ${g + 30} l-12 -7 v14 z`} fill={C.iceHi} /></g>
      </svg>
      <Abs x={400} y={g + 40} style={{opacity: prog(f, 20, 14, 'soft')}}><Txt size={24} color={C.iceHi}>间距 ÷ 前楼高 = 0.9</Txt></Abs>
      <Abs x={136} y={190}><Txt size={22} color={C.faint}>前排 18 层</Txt></Abs>
      <Abs x={850} y={hit - 4} style={{opacity: sh}}><Chip text="1–6 层：冬至日照 < 2 小时" color={C.wineHi} size={24} /></Abs>
      <Abs x={850} y={160} style={{opacity: prog(f, 90, 14, 'soft')}}><Txt size={26} color={C.mute}>选 7 层以上，或间距比 ≥ 1.2</Txt></Abs>
    </Panel>
  </Stage>;
};

/* PE10 采光通风：南向光束 + 南北穿堂风 */
export const PeSunWind: React.FC = () => {
  const f = useCurrentFrame(), s = prog(f, 20, 60, 'pan'), w = prog(f, 40, 20, 'soft');
  const sx = 120 + s * 480;
  return <Stage plan={PE10} bg="interior">
    <Panel plan={PE10} en="LIGHT · AIR" cn="采光通风" tone="gold">
      <Pic src="floorplan.png" x={80} y={110} w={560} h={400} r={10} fade={false} />
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}><defs><linearGradient id="beam10" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={C.goldHi} stopOpacity=".55" /><stop offset="1" stopColor={C.goldHi} stopOpacity="0" /></linearGradient></defs>
        <polygon points={`${sx - 40},560 ${sx + 40},560 ${sx + 120 - s * 160},300 ${sx - 120 - s * 160 + 80},300`} fill="url(#beam10)" opacity={cl(s * 4) * (1 - cl((s - .9) * 10)) + (s >= .9 ? 1 : 0) * .99} />
        <circle cx={sx} cy={585} r={18} fill={C.emberHi} /><circle cx={sx} cy={585} r={34} fill={C.ember} opacity={.3} />
        <text x={86} y={598} fontFamily={F.cn} fontSize={22} fill={C.faint}>南</text><text x={86} y={102} fontFamily={F.cn} fontSize={22} fill={C.faint}>北</text>
        {[220, 360, 500].map((x, i) => <FlowLine key={i} pts={[[x, 540], [x + 20, 420], [x - 10, 260], [x + 10, 120]]} color={C.teal} draw={prog(f, 40 + i * 6, 20, 'soft')} width={3} comet={null} />)}
      </svg>
      <Abs x={720} y={150} style={rise(prog(f, 30, 14), 12)}><Txt size={28} color={C.mute}>南向日照</Txt><Num v="≥ 3" u="小时" size={80} grad={GOLD_TEXT} /></Abs>
      <Abs x={720} y={340} style={rise(w, 12)}><Txt size={28} color={C.mute}>通风</Txt><Txt size={56} color={C.tealHi} style={{fontFamily: F.head, fontWeight: 400}}>南北穿堂风</Txt></Abs>
      <Abs x={720} y={470} style={{opacity: prog(f, 80, 14, 'soft')}}><Chip text="客厅、主卧朝南最好" color={C.gold} size={26} /></Abs>
    </Panel>
  </Stage>;
};

/* PE12 景观视野：楼层升高，遮挡下沉露出江景 */
export const PeViewScape: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 50, 34, 'push'), fl = Math.round(6 + 10 * p);
  return <Stage plan={PE12} bg="dusk">
    <Panel plan={PE12} en="VIEW" cn="景观视野" tone="navy" color={C.ice}>
      <div style={{position: 'absolute', left: 60, top: 110, width: 720, height: 470, borderRadius: 16, overflow: 'hidden', border: '6px solid #1B2436'}}>
        <Pic src="waterfront_dusk.jpg" x={0} y={0} w={708} h={458} r={0} />
        <div style={{position: 'absolute', left: 60, right: 60, top: 470 * p - 10, height: 520, background: 'linear-gradient(180deg,#3A4458,#1E2636)', borderRadius: 6,
          backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,220,160,.18) 0 18px, transparent 18px 46px), repeating-linear-gradient(180deg, transparent 0 26px, rgba(10,14,22,.8) 26px 40px)'}} />
        <div style={{position: 'absolute', left: '50%', top: 0, bottom: 0, width: 6, background: '#1B2436'}} />
      </div>
      <Abs x={840} y={140}><Txt size={28} color={C.mute}>楼层</Txt><Num v={`${fl}`} u="层" size={130} grad={p > .5 ? GOLD_TEXT : undefined} /></Abs>
      <div style={{position: 'absolute', left: 1100, top: 130, width: 10, height: 430, borderRadius: 5, background: 'rgba(255,255,255,.08)'}}><div style={{position: 'absolute', bottom: 0, width: 10, height: `${(fl / 28) * 100}%`, borderRadius: 5, background: C.gold}} /></div>
      <Abs x={840} y={360} style={{opacity: 1 - prog(f, 46, 12, 'soft')}}><Chip text="视线被挡" color={C.wineHi} size={26} /></Abs>
      <Abs x={840} y={360} style={{opacity: prog(f, 84, 12, 'soft')}}><Chip text="一线江景" color={C.teal} size={26} /></Abs>
    </Panel>
  </Stage>;
};

/* PE15 楼龄产权 */
export const PeAgeTenure: React.FC = () => {
  const f = useCurrentFrame(), a = prog(f, 20, 24, 'push'), b = prog(f, 44, 30, 'push'), W = 1040;
  return <Stage plan={PE15} bg="city">
    <Panel plan={PE15} en="TENURE" cn="楼龄 · 产权" tone="teal" color={C.tealHi}>
      <div style={{position: 'absolute', left: 80, top: 250, width: W, height: 64, borderRadius: 32, background: 'rgba(255,255,255,.06)', overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 0, width: W * (8 / 70) * a, height: '100%', background: `linear-gradient(90deg,#B85A24,${C.emberHi})`}} />
        <div style={{position: 'absolute', left: W * (8 / 70), width: W * (62 / 70) * b, height: '100%', background: 'linear-gradient(90deg,#2E9C89,#8EE6D5)', opacity: .85}} />
      </div>
      {[[0, '2018 交付'], [8, '2026 今天'], [70, '2088 到期']].map(([y, t], i) => <Abs key={i} x={80 + W * ((y as number) / 70) - (i === 2 ? 120 : 0)} y={330} style={{opacity: prog(f, 20 + i * 14, 12, 'soft')}}><Txt size={24} color={C.mute}>{t as string}</Txt></Abs>)}
      <Abs x={80} y={400} style={rise(a, 12)}><Txt size={26} color={C.mute}>楼龄</Txt><Num v="8" u="年" size={84} grad={EMBER_TEXT} /></Abs>
      <Abs x={420} y={400} style={rise(b, 12)}><Txt size={26} color={C.mute}>剩余产权</Txt><Num v={`${Math.round(62 * b)}`} u="年" size={84} grad={TEAL_TEXT} /></Abs>
      <Abs x={780} y={440} style={{opacity: prog(f, 84, 14, 'soft')}}><Chip text="楼龄 ≤ 15 年，贷款更好批" color={C.ice} size={24} /></Abs>
      <Abs x={80} y={150}><Txt size={30} color={C.mute}>住宅产权</Txt><Num v="70" u="年" size={60} /></Abs>
    </Panel>
  </Stage>;
};

/* PE16 户型动线：交叉动线 vs 顺畅动线 */
const BAD: Pt[] = [[380, 560], [380, 360], [180, 220], [560, 220], [300, 460]];
const GOOD: Pt[] = [[380, 560], [500, 470], [560, 340], [470, 250]];
export const PeFlowPath: React.FC = () => {
  const f = useCurrentFrame(), bad = prog(f, 18, 40, 'soft'), dim = prog(f, 66, 14, 'soft'), good = prog(f, 76, 40, 'soft');
  return <Stage plan={PE16} bg="interior">
    <Panel plan={PE16} en="CIRCULATION" cn="户型动线" tone="gold">
      <Pic src="floorplan.png" x={60} y={100} w={640} h={500} r={10} fade={false} />
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}} overflow="visible">
        <defs><filter id="mgGlow"><feGaussianBlur stdDeviation="6" /></filter><radialGradient id="halo-E2C285"><stop offset="0" stopColor={C.gold} stopOpacity=".55" /><stop offset="1" stopColor={C.gold} stopOpacity="0" /></radialGradient></defs>
        <g opacity={1 - .75 * dim}><FlowLine pts={BAD} color={C.wineHi} draw={bad} width={5} comet={null} flow={false} /></g>
        <FlowLine pts={GOOD} color={C.gold} draw={good} width={6} comet={good < 1 ? good : null} />
      </svg>
      <Abs x={760} y={150} style={{opacity: bad * (1 - .5 * dim)}}><div style={{display: 'flex', alignItems: 'center', gap: 12}}><Tick p={bad} size={40} color={C.wineHi} cross /><Txt size={32} color={C.wineHi}>动线交叉</Txt></div><Txt size={24} color={C.mute} style={{marginTop: 8, marginLeft: 52}}>动线绕客厅</Txt></Abs>
      <Abs x={760} y={330} style={{opacity: good}}><div style={{display: 'flex', alignItems: 'center', gap: 12}}><Tick p={good} size={40} color={C.teal} /><Txt size={32} color={C.tealHi}>一条线</Txt></div><Txt size={24} color={C.mute} style={{marginTop: 8, marginLeft: 52}}>入户 → 厨房 → 餐厅</Txt></Abs>
    </Panel>
  </Stage>;
};

/* PE17 梯户比：核心筒俯视，两部电梯运行 + 四户户门 */
export const PeElevatorRatio: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 16, 20, 'push');
  const floorA = Math.round(1 + 15 * (.5 - .5 * Math.cos(f / 30))), floorB = Math.round(28 - 20 * prog(f, 30, 90, 'pan'));
  const doors = [[90, 140, 'A'], [90, 400, 'B'], [530, 140, 'C'], [530, 400, 'D']] as const;
  return <Stage plan={PE17} bg="night">
    <Panel plan={PE17} en="ELEVATOR / UNITS" cn="梯户比" tone="navy" color={C.ice}>
      <div style={{position: 'absolute', left: 230, top: 120, width: 260, height: 440, borderRadius: 14, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(255,255,255,.03)', opacity: p}}>
        {[floorA, floorB].map((fl, i) => <div key={i} style={{position: 'absolute', left: 26 + i * 112, top: 40, width: 96, height: 140, borderRadius: 10, background: 'linear-gradient(180deg,#2C3E60,#18243A)', border: `2px solid ${C.ice}`}}>
          <Txt size={40} font={F.num} color={C.iceHi} style={{textAlign: 'center', marginTop: 20}}>{fl}</Txt><Txt size={20} color={C.mute} style={{textAlign: 'center'}}>{`电梯 ${i + 1}`}</Txt></div>)}
        <Txt size={22} color={C.faint} style={{position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center'}}>候梯厅</Txt>
      </div>
      {doors.map(([x, y, t], i) => { const q = prog(f, 30 + i * 8, 14, 'soft'); return <div key={t} style={{position: 'absolute', left: x, top: y, width: 120, height: 120, borderRadius: 14, background: 'rgba(226,194,133,.1)', border: `1.5px solid ${C.gold}`, display: 'grid', placeItems: 'center', ...rise(q, 12)}}><Txt size={44} font={F.num} color={C.goldHi}>{t}</Txt></div>; })}
      <Abs x={740} y={150} style={rise(prog(f, 50, 14), 12)}><GradText size={96} font={F.head} grad={GOLD_TEXT}>两梯四户</GradText></Abs>
      <Abs x={740} y={300} style={rise(prog(f, 64, 14), 12)}><Txt size={28} color={C.mute}>早高峰等梯</Txt><Num v="< 2" u="分钟" size={70} /></Abs>
      <Abs x={740} y={470} style={{opacity: prog(f, 84, 14, 'soft')}}><Chip text="一梯六户以上要留意" color={C.wineHi} size={24} /></Abs>
    </Panel>
  </Stage>;
};

/* PE18 朝向：罗盘指向正南 + 排序 */
export const PeOrientation: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 24, 30, 'push'), cx = 330, cy = 350, R = 210;
  const rot = 90 * (1 - p);
  const rank = [['南', 100], ['东南', 85], ['东', 70], ['西南', 60], ['西', 45], ['北', 30]] as const;
  return <Stage plan={PE18} bg="garden">
    <Panel plan={PE18} en="ORIENTATION" cn="朝向" tone="gold">
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}>
        <circle cx={cx} cy={cy} r={R} fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.16)" strokeWidth={2} />
        {Array.from({length: 36}, (_, i) => { const a = i * 10 * Math.PI / 180; return <line key={i} x1={cx + Math.sin(a) * (R - 6)} y1={cy - Math.cos(a) * (R - 6)} x2={cx + Math.sin(a) * (R - (i % 9 === 0 ? 30 : 16))} y2={cy - Math.cos(a) * (R - (i % 9 === 0 ? 30 : 16))} stroke={C.faint} strokeWidth={i % 9 === 0 ? 3 : 1} />; })}
        <path d={`M ${cx} ${cy} L ${cx - Math.sin(Math.PI / 8) * R} ${cy + Math.cos(Math.PI / 8) * R} A ${R} ${R} 0 0 0 ${cx + Math.sin(Math.PI / 8) * R} ${cy + Math.cos(Math.PI / 8) * R} Z`} fill={C.gold} opacity={.22 * p} />
        {[['北', 0, -1], ['南', 0, 1], ['东', 1, 0], ['西', -1, 0]].map(([t, dx, dy]) => <text key={t as string} x={cx + (dx as number) * (R + 34)} y={cy + (dy as number) * (R + 34) + 10} textAnchor="middle" fontFamily={F.cn} fontWeight={700} fontSize={28} fill={t === '南' ? C.goldHi : C.mute}>{t as string}</text>)}
        <g transform={`rotate(${rot} ${cx} ${cy})`}>
          <rect x={cx - 60} y={cy - 50} width={120} height={100} rx={10} fill="#22304A" stroke={C.iceHi} strokeWidth={2} />
          <rect x={cx - 40} y={cy + 44} width={80} height={10} rx={3} fill={C.goldHi} />
          <path d={`M ${cx} ${cy + 60} L ${cx - 14} ${cy + 90} L ${cx + 14} ${cy + 90} Z`} fill={C.goldHi} />
        </g>
      </svg>
      {rank.map(([t, v], i) => { const q = prog(f, 40 + i * 7, 18, 'push'); return <Abs key={t} x={700} y={110 + i * 76} style={{display: 'flex', alignItems: 'center', gap: 18, opacity: cl(q * 3)}}>
        <Txt size={32} color={i === 0 ? C.goldHi : C.text} style={{width: 80}}>{t}</Txt>
        <div style={{width: 340 * (v / 100) * q, height: 22, borderRadius: 11, background: i === 0 ? `linear-gradient(90deg,#8C6A36,${C.goldHi})` : 'linear-gradient(90deg,#3E5F92,#9CC4FF)'}} /></Abs>; })}
    </Panel>
  </Stage>;
};

/* PE21 交易流程：六站，光点逐站推进，镜头并列平移 */
const STEPS = [['看房', '1–4 周'], ['签约', '1 天'], ['网签', '1–3 天'], ['贷款审批', '2–4 周'], ['过户', '1 天'], ['交房', '约定日']];
export const PeTransactionFlow: React.FC = () => {
  const f = useCurrentFrame(), {x0, dx, y, at, step} = FLOW;
  const t = cl((f - at) / (step * 5));
  const tok = x0 + t * dx * 5;
  return <Stage plan={PE21} bg="city">
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
      <line x1={x0} x2={x0 + dx * 5} y1={y} y2={y} stroke="rgba(255,255,255,.15)" strokeWidth={4} strokeLinecap="round" />
      <line x1={x0} x2={tok} y1={y} y2={y} stroke={C.gold} strokeWidth={4} strokeLinecap="round" />
      <line x1={x0} x2={tok} y1={y} y2={y} stroke={C.gold} strokeWidth={16} strokeOpacity={.25} strokeLinecap="round" />
      <circle cx={tok} cy={y} r={12} fill="#FFF" /><circle cx={tok} cy={y} r={30} fill={C.gold} opacity={.3} />
    </svg>
    {STEPS.map(([n, d], i) => { const lit = prog(f, at + i * step - 4, 12, 'soft'), x = x0 + i * dx; return <React.Fragment key={n}>
      <div style={{position: 'absolute', left: x - 20, top: y - 20, width: 40, height: 40, borderRadius: 20, background: lit > .5 ? C.gold : '#1A2436', border: `2px solid ${C.gold}`, display: 'grid', placeItems: 'center'}}><Txt size={20} font={F.num} color={lit > .5 ? '#1A1408' : C.gold}>{i + 1}</Txt></div>
      <Card x={x - 110} y={y - 230} w={220} h={160} tone={i === 5 ? 'gold' : 'navy'} r={18} gold={i === 5 ? lit : 0} glint={GLINT['PE21-TransactionFlow'][0]} style={{opacity: .35 + .65 * lit, transform: `translateY(${(1 - lit) * 16}px)`}}>
        <Txt size={34} style={{position: 'absolute', left: 22, top: 28}}>{n}</Txt><Txt size={24} color={C.mute} style={{position: 'absolute', left: 22, top: 92}}>{d}</Txt>
      </Card>
    </React.Fragment>; })}
    <div style={{position: 'absolute', left: x0 + dx * 3 - 120, top: y + 50, opacity: prog(f, at + step * 3 + 10, 12, 'soft')}}><Chip text="贷款审批最久，提前准备流水" color={C.emberHi} size={24} /></div>
  </Stage>;
};
export {WINE_TEXT};
