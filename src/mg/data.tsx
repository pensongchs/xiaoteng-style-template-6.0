import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, GradText, Kicker, Txt} from '../lib/ui';
import {track} from '../lib/motion';
import {C, F, GOLD_TEXT, ICE_TEXT} from '../theme';
import {Card, Chip, Pic, cl, prog, rise} from './kit';
import {RINGS} from '../plan/textfit';
import {CALC, MG17, MG18, MG19, MG20, MG21, MG22, MG23, MG24, RANK, TREND} from '../plan/mg';
import {GLINT} from '../plan/glint';

const TEAL_TEXT = 'linear-gradient(180deg,#E6FFF9 0%,#8EE6D5 50%,#2E9C89 100%)';
const EMBER_TEXT = 'linear-gradient(180deg,#FFF0E4 0%,#FFB27F 45%,#D86A2C 100%)';
const WINE_TEXT = 'linear-gradient(180deg,#FBE0E6 0%,#E07A8E 50%,#9C3550 100%)';

/* 17 图片+数字卡 */
export const MgImageNumber: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG17.opacity.card), n = Math.round(8 * prog(f, 18, 36, 'soft'));
  return <Stage plan={MG17} bg="garden">
    <Card x={510} y={330} w={900} h={420} tone="teal" style={rise(e)}>
      <Pic src="tower.jpg" x={22} y={22} w={420} h={376} r={20} />
      <Kicker en="BUILDING AGE" cn="楼龄" color={C.tealHi} style={{position: 'absolute', left: 482, top: 52}} />
      <div style={{position: 'absolute', left: 476, top: 100, display: 'flex', alignItems: 'baseline', gap: 10}}><GradText size={190} grad={TEAL_TEXT} style={{letterSpacing: -6}}>{n}</GradText><Txt size={52} color={C.tealHi}>年</Txt></div>
      <Txt size={30} color={C.mute} style={{position: 'absolute', left: 482, top: 320, ...rise(prog(f, 50, 14))}}>2018 年交付 · 维护良好</Txt>
    </Card>
  </Stage>;
};

/* 18 双房对比条 */
const ROWS = [{k: '单价（万/㎡）', a: 3.6, b: 2.9, max: 4, win: 'b'}, {k: '通勤（分钟）', a: 28, b: 52, max: 60, win: 'a'}, {k: '得房率', a: 78, b: 72, max: 100, win: 'a', pct: true}];
export const MgBarCompare: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG18.opacity.card);
  return <Stage plan={MG18} bg="city">
    <Card x={410} y={300} w={1100} h={480} tone="navy" style={rise(e)}>
      {[['A', '滨江二期', 'clean_complex.jpg', C.gold], ['B', '城北新苑', 'garden.jpg', C.ice]].map(([t, n, img, c], i) =>
        <div key={t} style={{position: 'absolute', left: 48 + i * 330, top: 36, display: 'flex', alignItems: 'center', gap: 14}}>
          <Pic src={img} x={0} y={0} w={56} h={56} r={28} style={{position: 'relative'}} />
          <Txt size={30} color={c}>{`${t} · ${n}`}</Txt></div>)}
      {ROWS.map((r, i) => {
        const p = prog(f, 26 + i * 14, 24, 'push');
        const W = 560;
        return <div key={r.k} style={{position: 'absolute', left: 48, top: 140 + i * 110, width: 1004}}>
          <Txt size={26} color={C.mute}>{r.k}</Txt>
          {(['a', 'b'] as const).map((s, j) => <div key={s} style={{position: 'absolute', left: 230, top: 2 + j * 38, display: 'flex', alignItems: 'center', gap: 14}}>
            <div style={{width: W * (r[s] / r.max) * p, height: 22, borderRadius: 11, background: s === 'a' ? `linear-gradient(90deg,#8C6A36,${C.goldHi})` : 'linear-gradient(90deg,#3E5F92,#9CC4FF)'}} />
            <Txt size={26} font={F.num} color={C.text} style={{opacity: p}}>{(r[s] * p).toFixed(r.k.startsWith('单价') ? 1 : 0)}{r.pct ? '%' : ''}</Txt>
            {r.win === s && <div style={{opacity: prog(f, 50 + i * 14, 12, 'soft')}}><Chip text="胜" color={C.teal} size={20} /></div>}
          </div>)}
        </div>;
      })}
    </Card>
  </Stage>;
};

/* 19 环形仪表（警戒区酒红） */
/** 文案适配：center 给了就不显示百分比——环只表达「在安全线内 / 越线」（fill 是相对位置，不显示数值）；line1/line2 换右侧文字，chip 在 cueAt[0] 随台词出现 */
type RingText = {center?: string; fill?: number; line1?: string; line2?: string; chip?: string; chipTone?: 'teal' | 'wine'; cueAt?: number[]};
export const MgRingGauge: React.FC<RingText> = ({center, fill = .38, line1, line2 = '月供 ÷ 家庭收入', chip = '超出 35% 安全线', chipTone = 'wine', cueAt}) => {
  const f = useCurrentFrame(), e = track(f, MG19.opacity.card), p = prog(f, 20, 44, 'soft');
  const {R, stroke: SW} = RINGS['MG19-RingGauge'], L = 2 * Math.PI * R, v = fill * p, c0 = cueAt?.[0] ?? 62;
  return <Stage plan={MG19} bg="interior">
    <Card x={560} y={320} w={800} h={440} tone="ember" style={rise(e)}>
      <svg width={360} height={360} style={{position: 'absolute', left: 30, top: 40}}>
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.emberHi} /><stop offset="1" stopColor={C.wine} /></linearGradient></defs>
        <g transform="translate(180 180) rotate(-90)">
          <circle r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={SW} />
          <circle r={R} fill="none" stroke={C.wine} strokeOpacity={.35} strokeWidth={SW} strokeDasharray={`${L * .65} ${L}`} strokeDashoffset={-L * .35} />
          <circle r={R} fill="none" stroke="url(#rg)" strokeWidth={SW} strokeLinecap="round" strokeDasharray={`${L * v} ${L}`} />
          {/* 安全线：环带内的细刻度 + 柔和端点，不出环 */}
          <g transform={`rotate(${.35 * 360})`}><line x1={R - SW / 2 + 4} x2={R + SW / 2 - 4} y1={0} y2={0} stroke={C.goldHi} strokeOpacity={.75} strokeWidth={2.5} strokeLinecap="round" /></g>
        </g>
        <foreignObject x={0} y={center ? 140 : 132} width={360} height={110}><div style={{textAlign: 'center'}}><GradText size={center ? RINGS['MG19-RingGauge'].font : RINGS['MG19-RingGauge#num'].font} grad={center ? GOLD_TEXT : EMBER_TEXT}>{center ?? `${Math.round(38 * p)}%`}</GradText></div></foreignObject>
      </svg>
      <Pic src="mortgage.jpg" x={420} y={36} w={340} h={170} r={16} />
      {line1 && <Txt size={26} color={C.mute} style={{position: 'absolute', left: 424, top: 222}}>{line1}</Txt>}
      <Txt size={34} style={{position: 'absolute', left: 424, top: line1 ? 258 : 236}}>{line2}</Txt>
      <div style={{position: 'absolute', left: 424, top: line1 ? 320 : 300, ...rise(prog(f, c0, 14))}}><Chip text={chip} color={chipTone === 'teal' ? C.tealHi : C.wineHi} size={26} /></div>
    </Card>
  </Stage>;
};

/* 20 月供计算器：算式拼合 → 结果卡翻起 */
export const MgMortgageCalc: React.FC = () => {
  const f = useCurrentFrame();
  const tiles = [['贷款', '224', '万'], ['年限', '30', '年'], ['利率', '3.1', '%']];
  const fl = prog(f, CALC.flip, 20, 'pan'), dimO = 1 - .5 * prog(f, 80, 16, 'soft');
  const n = Math.round(9566 * prog(f, CALC.flip + 14, 36, 'soft'));
  return <Stage plan={MG20} bg="dusk">
    {tiles.map(([k, v, u], i) => { const p = prog(f, 6 + i * 9, 20, 'push'); return <React.Fragment key={k}>
      <Card x={CALC.xs[i] - CALC.w / 2} y={CALC.cy - CALC.h / 2} w={CALC.w} h={CALC.h} tone="navy" style={{...rise(p, 60), filter: `brightness(${dimO})`}}>
        <Txt size={28} color={C.mute} style={{position: 'absolute', left: 28, top: 30}}>{k}</Txt>
        <div style={{position: 'absolute', left: 26, top: 84, display: 'flex', alignItems: 'baseline', gap: 6}}><GradText size={80}>{v}</GradText><Txt size={30} color={C.ice}>{u}</Txt></div>
      </Card>
      <Txt size={56} font={F.num} color={C.faint} style={{position: 'absolute', left: CALC.xs[i] + CALC.w / 2 + 22, top: CALC.cy - 36, opacity: p}}>{i < 2 ? '×' : '='}</Txt>
    </React.Fragment>; })}
    <div style={{position: 'absolute', left: CALC.rx - CALC.rw / 2, top: CALC.cy - CALC.h / 2, width: CALC.rw, height: CALC.h, perspective: 1200, opacity: prog(f, 30, 10, 'soft')}}>
      <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateX(${180 * fl}deg)`}}>
        <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden'}}><Card x={0} y={0} w={CALC.rw} h={CALC.h} tone="deep"><div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center'}}><GradText size={96} font={F.head}>?</GradText></div></Card></div>
        <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateX(180deg)'}}><Card x={0} y={0} w={CALC.rw} h={CALC.h} tone="gold" gold={1} glint={GLINT['MG20-MortgageCalc'][0]}>
          <Pic src="mortgage.jpg" x={0} y={0} w={CALC.rw} h={CALC.h} r={0} style={{opacity: .28}} fade={false} />
          <Txt size={28} color={C.gold} style={{position: 'absolute', left: 28, top: 28}}>月供</Txt>
          <div style={{position: 'absolute', left: 26, top: 80, display: 'flex', alignItems: 'baseline', gap: 6}}><GradText size={78} grad={GOLD_TEXT}>{n.toLocaleString('en-US')}</GradText><Txt size={26} color={C.gold}>元</Txt></div>
        </Card></div>
      </div>
    </div>
  </Stage>;
};

/* 21 价格走势：光点拖尾，镜头跟随 */
export const MgPriceTrend: React.FC = () => {
  const f = useCurrentFrame();
  const {x, y, w, h, vals} = TREND;
  const p = prog(f, TREND.draw[0], TREND.draw[1] - TREND.draw[0], 'linear');
  const px = (i: number) => x + 90 + i * ((w - 180) / (vals.length - 1)), py = (v: number) => y + h - 90 - ((v - 2.6) / 2) * (h - 200);
  const pts = vals.map((v, i) => [px(i), py(v)] as [number, number]);
  const k = p * (vals.length - 1), i0 = Math.floor(k), fr = k - i0;
  const head: [number, number] = i0 >= vals.length - 1 ? pts[pts.length - 1] : [pts[i0][0] + (pts[i0 + 1][0] - pts[i0][0]) * fr, pts[i0][1] + (pts[i0 + 1][1] - pts[i0][1]) * fr];
  const shown = [...pts.slice(0, i0 + 1), head];
  const d = 'M ' + shown.map((q) => q.join(' ')).join(' L ');
  return <Stage plan={MG21} bg="night">
    <Card x={x} y={y} w={w} h={h} tone="ember" style={rise(prog(f, 0, 10, 'soft'))}>
      <Kicker en="PRICE TREND" cn="滨江板块均价 · 万/㎡" color={C.emberHi} style={{position: 'absolute', left: 44, top: 40}} />
      <Pic src="waterfront_dusk.jpg" x={w - 260} y={28} w={220} h={110} r={14} />
    </Card>
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
      <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.ember} stopOpacity=".35" /><stop offset="1" stopColor={C.ember} stopOpacity="0" /></linearGradient>
        <filter id="tg"><feGaussianBlur stdDeviation="6" /></filter></defs>
      {vals.map((_, i) => <text key={i} x={px(i)} y={y + h - 40} textAnchor="middle" fontFamily={F.en} fontWeight={700} fontSize={22} fill="rgba(255,255,255,.4)">{2019 + i}</text>)}
      <path d={`${d} L ${head[0]} ${y + h - 80} L ${pts[0][0]} ${y + h - 80} Z`} fill="url(#ar)" />
      <path d={d} fill="none" stroke={C.ember} strokeWidth={14} strokeOpacity={.35} filter="url(#tg)" />
      <path d={d} fill="none" stroke={C.emberHi} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      {shown.slice(0, -1).map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={7} fill="#1A1210" stroke={C.emberHi} strokeWidth={3} />)}
      <circle cx={head[0]} cy={head[1]} r={34} fill={C.ember} opacity={.25} /><circle cx={head[0]} cy={head[1]} r={11} fill="#FFFFFF" />
    </svg>
    <div style={{position: 'absolute', left: px(3) - 70, top: py(4.4) - 78, opacity: prog(f, 42, 12, 'soft')}}><Chip text="峰值 4.4" color={C.emberHi} size={24} /></div>
    <div style={{position: 'absolute', left: px(7) - 150, top: py(3.4) + 30, opacity: prog(f, 84, 12, 'soft')}}><Chip text="较峰值 -23%" color={C.teal} size={28} /></div>
  </Stage>;
};

/* 22 税费拆分条 */
const TAX = [{k: '契税', v: 4.8, c: C.ember}, {k: '个税', v: 3.2, c: C.wine}, {k: '中介费', v: 2.2, c: C.gold}];
export const MgTaxBreakdown: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG22.opacity.card);
  const tot = TAX.reduce((n, t) => n + t.v, 0), BW = 1100;
  let acc = 0;
  return <Stage plan={MG22} bg="city">
    <Card x={360} y={310} w={1200} h={460} tone="wine" style={rise(e)}>
      <Pic src="hidden_costs.jpg" x={0} y={0} w={1200} h={150} r={0} style={{opacity: .55}} />
      <Kicker en="TAXES & FEES" cn="二手房 320 万" color={C.wineHi} style={{position: 'absolute', left: 50, top: 56}} />
      <div style={{position: 'absolute', right: 50, top: 40, display: 'flex', alignItems: 'baseline', gap: 6, opacity: prog(f, 70, 12, 'soft')}}><Txt size={30} color={C.mute}>合计 ≈</Txt><GradText size={68} grad={WINE_TEXT}>{(tot * prog(f, 70, 30, 'soft')).toFixed(1)}</GradText><Txt size={30} color={C.wineHi}>万</Txt></div>
      {TAX.map((t, i) => { const p = prog(f, 24 + i * 14, 20, 'push'); const left = 50 + (acc / tot) * BW; const ww = (t.v / tot) * BW; acc += t.v; return <React.Fragment key={t.k}>
        <div style={{position: 'absolute', left, top: 220, width: ww * p, height: 44, borderRadius: i === 0 ? '22px 0 0 22px' : i === TAX.length - 1 ? '0 22px 22px 0' : 0, background: `linear-gradient(180deg, ${t.c}, ${t.c}aa)`}} />
        <div style={{position: 'absolute', left: left + 6, top: 290, ...rise(p, 12)}}><Txt size={28} color={C.mute}>{t.k}</Txt><Txt size={40} font={F.num} color={C.text}>{t.v}<span style={{fontSize: 24, fontFamily: F.cn}}> 万</span></Txt></div>
      </React.Fragment>; })}
    </Card>
  </Stage>;
};

/* 23 构成环 */
const SEG = [{k: '首付', v: .3, a: '96 万', c: C.gold}, {k: '商贷', v: .5, a: '160 万', c: C.ice}, {k: '公积金', v: .2, a: '64 万', c: C.teal}];
export const MgDonutSplit: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG23.opacity.card);
  const R = 150, L = 2 * Math.PI * R;
  let acc = 0;
  return <Stage plan={MG23} bg="garden">
    <Card x={440} y={290} w={1040} h={500} tone="navy" style={rise(e)}>
      <svg width={420} height={420} style={{position: 'absolute', left: 40, top: 40}}><g transform="translate(210 210) rotate(-90)">
        <circle r={R} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={48} />
        {SEG.map((s, i) => { const p = prog(f, 18 + i * 14, 20, 'push'); const off = acc; acc += s.v; return <circle key={s.k} r={R} fill="none" stroke={s.c} strokeWidth={48} strokeDasharray={`${Math.max(0, L * s.v * p - 4)} ${L}`} strokeDashoffset={-L * off} />; })}
      </g></svg>
      <div style={{position: 'absolute', left: 40, top: 205, width: 420, textAlign: 'center'}}><GradText size={RINGS['MG23-DonutSplit'].font} grad={GOLD_TEXT}>320</GradText><Txt size={24} color={C.mute}>总价 · 万</Txt></div>
      <Pic src="downpayment.jpg" x={520} y={40} w={470} h={150} r={16} />
      {SEG.map((s, i) => <div key={s.k} style={{position: 'absolute', left: 524, top: 222 + i * 80, display: 'flex', alignItems: 'center', gap: 18, width: 460, ...rise(prog(f, 26 + i * 14, 14), 12)}}>
        <div style={{width: 18, height: 18, borderRadius: 5, background: s.c}} /><Txt size={30}>{s.k}</Txt>
        <Txt size={30} font={F.num} color={C.mute} style={{marginLeft: 'auto'}}>{`${Math.round(s.v * 100)}%`}</Txt><Txt size={32} color={s.c}>{s.a}</Txt></div>)}
    </Card>
  </Stage>;
};

/* 24 板块排行 */
const RK = [['滨湖', 4.1, 'waterfront_dusk.jpg'], ['高新', 3.8, 'district.jpg'], ['滨江', 3.6, 'clean_complex.jpg'], ['城北', 2.9, 'garden.jpg'], ['南湖', 2.7, 'yard.jpg']] as const;
export const MgRankList: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG24.opacity.card), hi = prog(f, 70, 16, 'soft');
  return <Stage plan={MG24} bg="night">
    <Card x={RANK.x} y={RANK.y} w={RANK.w} h={RANK.h} tone="gold" style={rise(e)}>
      <Kicker en="TOP 5" cn="板块均价 · 万/㎡" color={C.gold} style={{position: 'absolute', left: 44, top: 44}} />
    </Card>
    {RK.map(([n, v, img], i) => { const p = prog(f, 14 + i * 7, 18, 'push'); const y = RANK.row0 + i * RANK.rowH; const isH = i === RANK.hi; return <div key={n} style={{position: 'absolute', left: RANK.x + 40, top: y - 32, width: RANK.w - 80, height: 64, display: 'flex', alignItems: 'center', gap: 18, ...rise(p, 20),
      borderRadius: 16, background: isH ? `rgba(226,194,133,${.14 * hi})` : 'transparent', border: isH ? `1.5px solid rgba(226,194,133,${hi})` : '1.5px solid transparent', padding: '0 16px', boxSizing: 'border-box', filter: !isH ? `brightness(${1 - .35 * hi})` : undefined}}>
      <Txt size={28} font={F.num} color={isH ? C.gold : C.faint} style={{width: 34}}>{i + 1}</Txt>
      <Pic src={img} x={0} y={0} w={48} h={48} r={24} style={{position: 'relative'}} />
      <Txt size={32} style={{width: 90}}>{n}</Txt>
      <div style={{flex: 1, height: 16, borderRadius: 8, background: 'rgba(255,255,255,.06)'}}><div style={{width: `${(v / 4.4) * 100 * p}%`, height: '100%', borderRadius: 8, background: isH ? `linear-gradient(90deg,#8C6A36,${C.goldHi})` : 'linear-gradient(90deg,#3E5F92,#9CC4FF)'}} /></div>
      <Txt size={30} font={F.num} color={isH ? C.goldHi : C.text} style={{width: 70, textAlign: 'right'}}>{v.toFixed(1)}</Txt>
    </div>; })}
  </Stage>;
};
