import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Txt} from '../lib/ui';
import {C, F} from '../theme';
import {Chip, Pic, Tick, prog, rise} from '../mg/kit';
import {PE01, PE02, PE03, PE04, PE20, PE22} from '../plan/pe';
import {Abs, EMBER_TEXT, GOLD_TEXT, Num, Panel, TEAL_TEXT, WINE_TEXT, fmt} from './kit';

/* PE01 首付资金柱：柱子 = 首付目标 96 万；已有 66 万从底部升起，顶部缺口斜纹 */
export const PeDownPayment: React.FC = () => {
  const f = useCurrentFrame();
  const H = 440, top = 110, x = 560, w = 200, y0 = top + H, hHave = H * (66 / 96);
  const tgt = prog(f, 18, 20, 'push'), have = prog(f, 40, 26, 'push'), gap = prog(f, 72, 16, 'soft');
  return <Stage plan={PE01} bg="dusk">
    <Panel plan={PE01} en="DOWN PAYMENT" cn="首付够不够" tone="gold">
      <Pic src="downpayment.jpg" x={48} y={110} w={420} h={300} r={18} />
      <Abs x={52} y={436}><Txt size={28} color={C.mute}>总价 × 30%</Txt><Num v="320" u="万" size={72} grad={GOLD_TEXT} /></Abs>
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}>
        <defs><pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="12" fill={C.wine} opacity=".75" /></pattern>
          <linearGradient id="haveG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#B85A24" /><stop offset="1" stopColor={C.emberHi} /></linearGradient></defs>
        <rect x={x} y={top} width={w} height={H} rx={14} fill="rgba(255,255,255,.04)" stroke={C.gold} strokeOpacity={.25 + .5 * tgt} />
        <rect x={x + 8} y={y0 - 8 - (hHave - 8) * have} width={w - 16} height={(hHave - 8) * have} rx={8} fill="url(#haveG)" />
        <rect x={x + 8} y={top + 8} width={w - 16} height={(H - hHave - 8) * gap} rx={6} fill="url(#hatch)" opacity={gap} />
        <line x1={x - 24} x2={x + w + 24} y1={top} y2={top} stroke={C.goldHi} strokeWidth={3} strokeDasharray="10 8" strokeLinecap="round" opacity={.75 * tgt} />
      </svg>
      <Abs x={x + w + 44} y={top - 18} style={rise(tgt, 10)}><Txt size={26} color={C.goldHi}>首付目标</Txt><Num v="96" u="万" size={60} grad={GOLD_TEXT} /></Abs>
      <Abs x={x + w + 44} y={top + (H - hHave) / 2 + 40} style={{opacity: gap}}><Chip text="还差 30 万" color={C.wineHi} size={30} /></Abs>
      <Abs x={x + w + 44} y={y0 - hHave / 2} style={rise(have, 10)}><Txt size={26} color={C.mute}>手里已有</Txt><Num v={`${Math.round(66 * have)}`} u="万" size={60} grad={EMBER_TEXT} /></Abs>
    </Panel>
  </Stage>;
};

/* PE02 贷款本息：本金 + 利息堆叠条，下方 360 期刻度逐月点亮 */
export const PeLoanInterest: React.FC = () => {
  const f = useCurrentFrame(), a = prog(f, 18, 24, 'push'), b = prog(f, 40, 24, 'push'), t = prog(f, 30, 80, 'linear');
  const W = 1000, pr = 224 / 344.4;
  return <Stage plan={PE02} bg="city">
    <Panel plan={PE02} en="LOAN" cn="贷款本息" tone="navy" color={C.ice}>
      <div style={{position: 'absolute', left: 100, top: 150, width: W * pr * a, height: 90, borderRadius: '16px 0 0 16px', background: 'linear-gradient(180deg,#5B83C4,#2E4E86)'}} />
      <div style={{position: 'absolute', left: 100 + W * pr, top: 150, width: W * (1 - pr) * b, height: 90, borderRadius: '0 16px 16px 0', background: `linear-gradient(180deg,${C.emberHi},#B85A24)`}} />
      <Abs x={100} y={262} style={rise(a, 12)}><Txt size={26} color={C.mute}>本金</Txt><Num v="224" u="万" size={64} /></Abs>
      <Abs x={100 + W * pr + 20} y={262} style={rise(b, 12)}><Txt size={26} color={C.mute}>利息（3.1%）</Txt><Num v={`${Math.round(120 * b)}`} u="万" size={64} grad={EMBER_TEXT} /></Abs>
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}>
        {Array.from({length: 120}, (_, i) => { const on = i / 120 < t; return <rect key={i} x={100 + i * (W / 120)} y={470} width={W / 120 - 3} height={i % 12 === 11 ? 52 : 34} rx={2} fill={on ? (i % 12 === 11 ? C.goldHi : C.ice) : 'rgba(255,255,255,.1)'} opacity={on ? .9 : 1} />; })}
      </svg>
      <Abs x={100} y={540}><Txt size={24} color={C.faint}>每格 = 3 期</Txt></Abs>
      <Abs x={880} y={540}><Txt size={28} color={C.iceHi}>{`第 ${Math.round(360 * t)} / 360 期`}</Txt></Abs>
    </Panel>
  </Stage>;
};

/* PE03 月供日历：12 格逐月点亮，下方累计 */
export const PeMonthlyCalendar: React.FC = () => {
  const f = useCurrentFrame(), lit = (i: number) => prog(f, 22 + i * 5, 10, 'soft');
  const n = Array.from({length: 12}, (_, i) => lit(i)).reduce((a, b) => a + b, 0);
  return <Stage plan={PE03} bg="interior">
    <Panel plan={PE03} en="MONTHLY" cn="月供 · 一年" tone="ember" color={C.emberHi}>
      {Array.from({length: 12}, (_, i) => { const p = lit(i), cx = 60 + (i % 6) * 182, cy = 110 + Math.floor(i / 6) * 170; return <div key={i} style={{position: 'absolute', left: cx, top: cy, width: 166, height: 150, borderRadius: 16,
        background: `rgba(240,138,75,${.06 + .16 * p})`, border: `1px solid rgba(255,178,127,${.15 + .5 * p})`}}>
        <Txt size={24} color={C.mute} style={{position: 'absolute', left: 16, top: 12}}>{`${i + 1} 月`}</Txt>
        <Txt size={34} font={F.num} color={C.emberHi} style={{position: 'absolute', left: 16, top: 70, opacity: p}}>9,566</Txt>
      </div>; })}
      <Abs x={60} y={470}><Txt size={28} color={C.mute}>一年累计</Txt></Abs>
      <Abs x={60} y={506}><Num v={(9566 * n / 1e4).toFixed(1)} u="万" size={80} grad={EMBER_TEXT} /></Abs>
      <Abs x={700} y={520} style={{opacity: prog(f, 90, 14, 'soft')}}><Chip text="≈ 家庭月收入 2.5 万的 38%" color={C.wineHi} size={26} /></Abs>
    </Panel>
  </Stage>;
};

/* PE04 利率表盘：指针 3.6 → 3.1，月供滚动 */
export const PeRateDial: React.FC = () => {
  const f = useCurrentFrame(), p = prog(f, 40, 30, 'push');
  const rate = 3.6 - .5 * p, pay = 10184 - 618 * p;
  const ang = (r: number) => -180 + ((r - 2) / 3) * 180, cx = 320, cy = 430, Rr = 230;
  const pt = (a: number, r = Rr) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  return <Stage plan={PE04} bg="night">
    <Panel plan={PE04} en="INTEREST RATE" cn="利率 → 月供" tone="gold">
      <svg width={1200} height={640} style={{position: 'absolute', left: 0, top: 0}}>
        <path d={`M ${pt(-180)[0]} ${pt(-180)[1]} A ${Rr} ${Rr} 0 0 1 ${pt(0)[0]} ${pt(0)[1]}`} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={26} />
        <path d={`M ${pt(-180)[0]} ${pt(-180)[1]} A ${Rr} ${Rr} 0 0 1 ${pt(ang(rate))[0]} ${pt(ang(rate))[1]}`} fill="none" stroke={C.gold} strokeWidth={26} />
        {[2, 2.5, 3, 3.5, 4, 4.5, 5].map((r) => { const [x1, y1] = pt(ang(r), Rr + 22), [x2, y2] = pt(ang(r), Rr + 40), [tx, ty] = pt(ang(r), Rr + 70); return <g key={r}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.faint} strokeWidth={2} /><text x={tx} y={ty + 8} textAnchor="middle" fontFamily={F.num} fontSize={22} fill={C.faint}>{r}</text></g>; })}
        <line x1={cx} y1={cy} x2={pt(ang(rate), Rr - 30)[0]} y2={pt(ang(rate), Rr - 30)[1]} stroke={C.goldHi} strokeOpacity={.85} strokeWidth={6} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={16} fill={C.gold} />
      </svg>
      <Abs x={220} y={460}><Num v={`${rate.toFixed(2)}`} u="%" size={70} grad={GOLD_TEXT} /></Abs>
      <Abs x={700} y={150}><Txt size={28} color={C.mute}>224 万 · 30 年 · 月供</Txt></Abs>
      <Abs x={700} y={196}><Num v={fmt(pay)} u="元" size={110} /></Abs>
      <Abs x={700} y={350} style={{opacity: prog(f, 72, 14, 'soft')}}><Chip text="每月少还 618 元" color={C.teal} size={32} /></Abs>
      <Abs x={700} y={430} style={{opacity: prog(f, 84, 14, 'soft')}}><Txt size={26} color={C.mute}>30 年合计少还约 22 万</Txt></Abs>
    </Panel>
  </Stage>;
};

/* PE20 单价 vs 总价 */
const UvRow: React.FC<{f: number; y: number; t: string; u: string; a: string; tot: string; win: boolean; t0: number; img: string}> = ({f, y, t, u, a, tot, win, t0, img}) => {
  const p = (k: number) => prog(f, t0 + k * 8, 14, 'soft');
  return <>
    <Pic src={img} x={48} y={y} w={180} h={130} r={14} />
    <Abs x={256} y={y + 4}><Txt size={30} color={win ? C.tealHi : C.wineHi}>{t}</Txt></Abs>
    <Abs x={256} y={y + 54} style={{display: 'flex', alignItems: 'baseline', gap: 18}}>
      <div style={rise(p(0), 10)}><Num v={u} u="万/㎡" size={52} /></div><Txt size={44} color={C.faint} style={{opacity: p(1)}}>×</Txt>
      <div style={rise(p(1), 10)}><Num v={a} u="㎡" size={52} /></div><Txt size={44} color={C.faint} style={{opacity: p(2)}}>=</Txt>
      <div style={rise(p(2), 10)}><Num v={tot} u="万" size={68} grad={win ? TEAL_TEXT : WINE_TEXT} /></div>
    </Abs>
  </>;
};
export const PeUnitVsTotal: React.FC = () => {
  const f = useCurrentFrame();
  return <Stage plan={PE20} bg="city">
    <Panel plan={PE20} en="UNIT VS TOTAL" cn="单价 vs 总价" tone="navy">
      <UvRow f={f} y={120} t="A · 单价低" u="3.0" a="110" tot="330" win={false} t0={18} img="garden.jpg" />
      <UvRow f={f} y={330} t="B · 单价高" u="3.6" a="89" tot="320" win t0={44} img="clean_complex.jpg" />
      <Abs x={256} y={540} style={{opacity: prog(f, 76, 14, 'soft')}}><Chip text="看总价和月供，不只看单价" color={C.gold} size={28} /></Abs>
    </Panel>
  </Stage>;
};

/* PE22 租售比
 * 文案适配变体（head 给了就走）：无数字的「A 远低于 B」对比——两条相对长度条（只表达高低，不标数值），cueAt[0] 时结论随台词出现 */
type RentVs = {head: [string, string, string]; bars: [string, number, 'teal' | 'ember'][]; verdict: string; en?: string; cn?: string; cueAt?: number[]};
const PeRentVs: React.FC<RentVs> = ({head, bars, verdict, en = 'RENT VS COST', cn = '租金回报 vs 持有成本', cueAt}) => {
  const f = useCurrentFrame(), a = prog(f, 20, 16, 'soft'), b = prog(f, 40, 16, 'soft'), c = prog(f, 60, 24, 'push'), v0 = cueAt?.[0] ?? 90;
  return <Stage plan={PE22} bg="interior">
    <Panel plan={PE22} en={en} cn={cn} tone="teal" color={C.tealHi}>
      <Abs x={60} y={140} style={{display: 'flex', alignItems: 'baseline', gap: 26}}>
        <div style={rise(a, 10)}><Txt size={64} font={F.head} color={C.tealHi}>{head[0]}</Txt></div>
        <Txt size={40} color={C.faint} style={{opacity: b}}>{head[1]}</Txt>
        <div style={rise(b, 10)}><Txt size={64} font={F.head} color={C.emberHi}>{head[2]}</Txt></div>
      </Abs>
      {bars.map(([k, v, tone], i) => <Abs key={i} x={60} y={330 + i * 90} style={{display: 'flex', alignItems: 'center', gap: 20}}>
        <Txt size={28} color={C.mute} style={{width: 150}}>{k}</Txt>
        <div style={{width: 820 * v * c, height: 30, borderRadius: 15, background: tone === 'teal' ? C.teal : C.ember}} /></Abs>)}
      <Abs x={60} y={540} style={{opacity: prog(f, v0, 14, 'soft')}}><div style={{display: 'flex', alignItems: 'center', gap: 10}}><Tick p={prog(f, v0 + 2, 14, 'soft')} size={36} color={C.wineHi} cross /><Txt size={32} color={C.wineHi}>{verdict}</Txt></div></Abs>
    </Panel>
  </Stage>;
};
export const PeRentSaleRatio: React.FC<Partial<RentVs>> = (p) => {
  if (p.head && p.bars && p.verdict) return <PeRentVs {...(p as RentVs)} />;
  const f = useCurrentFrame(), a = prog(f, 20, 16, 'soft'), b = prog(f, 40, 16, 'soft'), c = prog(f, 60, 24, 'push');
  return <Stage plan={PE22} bg="interior">
    <Panel plan={PE22} en="RENT / PRICE" cn="租售比" tone="teal" color={C.tealHi}>
      <Abs x={60} y={130} style={{display: 'flex', alignItems: 'baseline', gap: 22}}>
        <div style={rise(a, 10)}><Txt size={24} color={C.mute}>月租</Txt><Num v="4,500" u="元" size={60} /></div>
        <Txt size={44} color={C.faint} style={{opacity: a}}>×12 ÷</Txt>
        <div style={rise(b, 10)}><Txt size={24} color={C.mute}>总价</Txt><Num v="320" u="万" size={60} /></div>
        <Txt size={44} color={C.faint} style={{opacity: b}}>=</Txt>
        <div style={rise(c, 10)}><Txt size={24} color={C.mute}>年回报</Txt><Num v={(1.69 * c).toFixed(1)} u="%" size={80} grad={TEAL_TEXT} /></div>
      </Abs>
      {([['租金回报', 1.7, C.teal], ['房贷利率', 3.1, C.ember]] as const).map(([k, v, col], i) => <Abs key={i} x={60} y={350 + i * 90} style={{display: 'flex', alignItems: 'center', gap: 20}}>
        <Txt size={28} color={C.mute} style={{width: 130}}>{k}</Txt>
        <div style={{width: 800 * (v / 3.5) * c, height: 30, borderRadius: 15, background: col}} />
        <Txt size={32} font={F.num} color={C.text} style={{opacity: c}}>{`${v}%`}</Txt></Abs>)}
      <Abs x={60} y={540} style={{opacity: prog(f, 90, 14, 'soft')}}><div style={{display: 'flex', alignItems: 'center', gap: 10}}><Tick p={prog(f, 92, 14, 'soft')} size={36} color={C.wineHi} cross /><Txt size={28} color={C.wineHi}>只靠租金覆盖不了月供</Txt></div></Abs>
    </Panel>
  </Stage>;
};
