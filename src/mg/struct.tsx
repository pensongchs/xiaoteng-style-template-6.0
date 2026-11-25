import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, GradText, Kicker, Txt} from '../lib/ui';
import {track} from '../lib/motion';
import {C, F, GOLD_TEXT} from '../theme';
import {Card, Chip, Pic, Tick, cl, prog, rise} from './kit';
import {FLOOR, MG38, MG39, MG40, MG41, MG42, TREE, floorY} from '../plan/mg';

/* 38 清单打勾 */
export const CHECK = ['地段', '户型', '楼层', '总价', '月供'];
export const CHECK_ROW = (i: number) => 330 + i * 104;
/** 内容参数（只换文字，版式与动效不变）：items = [名称, 右侧说明][]，kicker = 卡头中文 */
export const MgChecklist: React.FC<{items?: [string, string][]; kicker?: string; warn?: number; nums?: boolean}> = ({items, kicker = '五关清单', warn: warnI = 4, nums}) => {
  const rows: [string, string][] = items ?? CHECK.map((k, i) => [k, ['近地铁 6 分钟', '南北通透 89㎡', '16 / 28 层', '320 万', '占收入 38% ⚠'][i]]);
  const f = useCurrentFrame(), e = track(f, MG38.opacity.card);
  return <Stage plan={MG38} bg="dusk">
    <Card x={560} y={200} w={800} h={660} tone="navy" style={rise(e)}>
      <Kicker en="CHECKLIST" cn={kicker} color={C.gold} style={{position: 'absolute', left: 50, top: 44}} />
    </Card>
    {rows.map(([k, note], i) => { const p = prog(f, 20 + i * 8, 16, 'soft'), t = prog(f, 50 + i * 16, 16, 'soft'); const warn = i === warnI; return <div key={k} style={{position: 'absolute', left: 610, top: CHECK_ROW(i) - 38, width: 700, height: 76, display: 'flex', alignItems: 'center', gap: 24, padding: '0 24px', boxSizing: 'border-box', borderRadius: 16,
      background: `rgba(255,255,255,${.04 + .03 * t})`, border: `1px solid ${warn ? `rgba(240,138,75,${.6 * t})` : 'rgba(255,255,255,.08)'}`, ...rise(p, 16)}}>
      <Tick p={t} size={44} color={warn ? C.ember : C.teal} cross={false} />
      {nums && <En size={22} color={C.goldHi}>{`${i + 1}/${rows.length}`}</En>}
      <Txt size={38}>{k}</Txt>
      <div style={{marginLeft: 'auto', opacity: t}}><Txt size={26} color={warn ? C.emberHi : C.mute}>{note}</Txt></div>
    </div>; })}
  </Stage>;
};

/* 39 优缺点天平 */
const PROS = ['近地铁', '南北通透', '楼层好'], CONS = ['月供偏高', '物业一般'];
/** 内容参数：左右两侧标题和标签（只换文字） */
export const MgProsConsScale: React.FC<{pros?: string[]; cons?: string[]; proTitle?: string; conTitle?: string}> = ({pros: PROS_ = PROS, cons: CONS_ = CONS, proTitle = '优点', conTitle = '缺点'}) => {
  const f = useCurrentFrame();
  const n = (arr: string[], t0: number) => arr.map((_, i) => prog(f, t0 + i * 12, 16, 'soft')).reduce((a, b) => a + b, 0);
  const tilt = (n(PROS_, 16) * 1 - n(CONS_, 54) * 1.1) * -6; // 左边重 → 左低（约 5°）
  const cx = 960, cy = 420, arm = 400;
  const pan = (side: -1 | 1) => { const a = (tilt * Math.PI) / 180; return {x: cx + side * arm * Math.cos(a), y: cy + side * arm * Math.sin(a)}; };
  const L = pan(-1), R = pan(1);
  const Pan: React.FC<{p: {x: number; y: number}; items: string[]; t0: number; c: string; title: string}> = ({p, items, t0, c, title}) => <>
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}><path d={`M ${p.x} ${p.y} L ${p.x - 150} ${p.y + 120} M ${p.x} ${p.y} L ${p.x + 150} ${p.y + 120}`} stroke="rgba(255,255,255,.35)" strokeWidth={2} /></svg>
    <div style={{position: 'absolute', left: p.x - 180, top: p.y + 120, width: 360, height: 14, borderRadius: 7, background: `linear-gradient(90deg, ${c}55, ${c}, ${c}55)`, boxShadow: `0 0 18px ${c}66`}} />
    <div style={{position: 'absolute', left: p.x - 180, top: p.y + 140, width: 360, textAlign: 'center'}}><Txt size={32} color={c}>{title}</Txt></div>
    {items.map((t, i) => { const q = prog(f, t0 + i * 12, 16, 'push'); return <div key={t} style={{position: 'absolute', left: p.x - 178 + (i % 2) * 182, top: p.y + 50 - Math.floor(i / 2) * 64 - (1 - q) * 120, opacity: q}}><Chip text={t} color={c} size={27} /></div>; })}
  </>;
  return <Stage plan={MG39} bg="interior">
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
      <defs><linearGradient id="beam" x1="0" x2="1"><stop offset="0" stopColor={C.goldHi} /><stop offset="1" stopColor="#8C6A36" /></linearGradient></defs>
      <path d={`M ${cx} ${cy} L ${cx - 70} 820 L ${cx + 70} 820 Z`} fill="rgba(226,194,133,.12)" stroke={C.gold} strokeOpacity={.5} />
      <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke="url(#beam)" strokeWidth={8} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={14} fill={C.gold} />
    </svg>
    <Pan p={L} items={PROS_} t0={16} c={C.teal} title={proTitle} />
    <Pan p={R} items={CONS_} t0={54} c={C.wineHi} title={conTitle} />
  </Stage>;
};

/* 40 决策树 */
type N = {x: number; y: number; t: string; c?: string; at: number};
/** 内容参数：6 个节点文字（根、二层是/否、三层是/否、结论）和 4 条边标签（只换文字） */
export const MgDecisionTree: React.FC<{texts?: string[]; edgeTexts?: string[]}> = ({texts = ['预算 ≥ 首付 96 万？', '月供 ≤ 收入 35%？', '先攒首付', '首付提到 35%', '直接买', '这套可以买'], edgeTexts = ['够', '不够', '超了', '没超']}) => {
  const f = useCurrentFrame();
  const nodes: N[] = [
    {...TREE.root, t: texts[0], at: 4},
    {...TREE.l2, t: texts[1], at: 34, c: C.teal}, {...TREE.l2n, t: texts[2], at: 34, c: C.faint},
    {...TREE.l3, t: texts[3], at: 70, c: C.emberHi}, {...TREE.l3n, t: texts[4], at: 70, c: C.faint},
    {...TREE.leaf, t: texts[5], at: 100, c: C.gold},
  ];
  const edges: [number, number, string, boolean][] = [[0, 1, edgeTexts[0], true], [0, 2, edgeTexts[1], false], [1, 3, edgeTexts[2], true], [1, 4, edgeTexts[3], false], [3, 5, '', true]];
  return <Stage plan={MG40} bg="night">
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
      {edges.filter(([, b]) => nodes[b].t).map(([a, b, , on], i) => { const A = nodes[a], B = nodes[b], p = prog(f, B.at - 14, 16, 'soft'); return <g key={i}>
        <path d={`M ${A.x} ${A.y + 40} C ${A.x} ${(A.y + B.y) / 2}, ${B.x} ${(A.y + B.y) / 2}, ${B.x} ${B.y - 40}`} pathLength={1} fill="none" stroke={on ? C.gold : 'rgba(255,255,255,.25)'} strokeWidth={on ? 4 : 2} strokeDasharray="1 1" strokeDashoffset={1 - p} />
      </g>; })}
    </svg>
    {edges.map(([a, b, t, on], i) => t && nodes[b].t && <div key={i} style={{position: 'absolute', left: (nodes[a].x + nodes[b].x) / 2 + 10, top: (nodes[a].y + nodes[b].y) / 2 - 16, opacity: prog(f, nodes[b].at - 6, 12, 'soft')}}><Txt size={22} color={on ? C.goldHi : C.faint}>{t}</Txt></div>)}
    {nodes.map((n, i) => { if (!n.t) return null; const p = prog(f, n.at, 16, 'push'); const leaf = i === 5; return <div key={i} style={{position: 'absolute', left: n.x, top: n.y, transform: `translate(-50%,-50%) scale(${.8 + .2 * p})`, opacity: p}}>
      {leaf ? <div style={{padding: '18px 40px', borderRadius: 20, background: 'linear-gradient(158deg, rgba(52,46,36,.95), rgba(14,13,11,.98))', border: `1.5px solid ${C.gold}`, boxShadow: `0 0 30px rgba(226,194,133,.3)`}}><GradText size={50} font={F.head} grad={GOLD_TEXT}>{n.t}</GradText></div>
        : <Chip text={n.t} color={n.c ?? C.ice} size={30} dot={i !== 0} />}
    </div>; })}
  </Stage>;
};

/* 41 楼层剖面 */
export const MgFloorSection: React.FC = () => {
  const f = useCurrentFrame(), sel = prog(f, 44, 18, 'soft');
  const fh = FLOOR.h / FLOOR.n;
  const zone = (k: number) => (k <= 6 ? 0 : k <= 20 ? 1 : 2);
  const zc = [C.wine, C.gold, C.ice];
  return <Stage plan={MG41} bg="city">
    <Pic src="tower.jpg" x={FLOOR.x - 340} y={FLOOR.y} w={300} h={FLOOR.h} r={18} style={{opacity: .5 * prog(f, 0, 14, 'soft')}} />
    {Array.from({length: FLOOR.n}, (_, i) => { const k = i + 1, p = prog(f, 2 + i * 1.1, 10, 'soft'), isP = k === FLOOR.pick; return <div key={k} style={{position: 'absolute', left: FLOOR.x, top: floorY(k) - fh / 2 + 2, width: FLOOR.w, height: fh - 4, borderRadius: 4,
      background: isP ? `rgba(226,194,133,${.25 + .6 * sel})` : `${zc[zone(k)]}${p > 0 ? '33' : '00'}`, border: `1px solid ${isP ? C.goldHi : 'rgba(255,255,255,.08)'}`, opacity: p * (isP ? 1 : 1 - .45 * sel), boxShadow: isP ? `0 0 ${24 * sel}px rgba(226,194,133,.6)` : undefined}} />; })}
    {[['高区 21–30', 25, '视野好 · 价高', C.iceHi], ['中区 7–20', 13, '采光足 · 价稳', C.goldHi], ['低区 1–6', 3, '遮挡多 · 价低', C.wineHi]].map(([t, k, d, c], i) => <div key={i} style={{position: 'absolute', left: FLOOR.x + FLOOR.w + 40, top: floorY(k as number) - 26, display: 'flex', gap: 16, alignItems: 'center', opacity: prog(f, 18 + i * 6, 12, 'soft') * (1 - .5 * sel)}}>
      <Txt size={28} color={c as string}>{t as string}</Txt><Txt size={24} color={C.mute}>{d as string}</Txt></div>)}
    <div style={{position: 'absolute', left: FLOOR.x + FLOOR.w + 30, top: floorY(FLOOR.pick) - 34, opacity: sel, transform: `translateX(${(1 - sel) * -20}px)`}}><Chip text="16 层 · 最平衡" color={C.goldHi} size={28} /></div>
  </Stage>;
};

/* 42 左右 VS */
const VS = [['单价', '3.6 万', '2.9 万'], ['税费', '约 1 万', '约 10 万'], ['入住', '2 年后', '马上']];
/** 内容参数：左右标题和三行对比（只换文字） */
export const MgVsSplit: React.FC<{titles?: [string, string]; rows?: string[][]}> = ({titles = ['新房', '二手房'], rows = VS}) => {
  const f = useCurrentFrame();
  const side = (s: 0 | 1) => { const p = prog(f, 6, 26, 'push'); return <Card x={s ? 990 : 180} y={200} w={750} h={640} tone={s ? 'teal' : 'gold'} style={{opacity: p, transform: `translateX(${(s ? 1 : -1) * (1 - p) * 120}px)`}}>
    <Pic src={s ? 'yard.jpg' : 'new_vs_used.jpg'} x={20} y={20} w={710} h={220} r={18} />
    <Txt size={52} style={{position: 'absolute', left: 40, top: 262, fontFamily: F.head, fontWeight: 400}}>{titles[s]}</Txt>
    {rows.map((r, i) => { const q = prog(f, 40 + i * 16, 16, 'soft'); return <div key={i} style={{position: 'absolute', left: 40, right: 40, top: 370 + i * 80, display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,.08)', paddingTop: 16, ...rise(q, 12)}}>
      <Txt size={30} color={C.mute}>{r[0]}</Txt><Txt size={36} color={s ? C.tealHi : C.goldHi}>{r[s + 1]}</Txt></div>; })}
  </Card>; };
  const v = prog(f, 26, 18, 'push');
  return <Stage plan={MG42} bg="night">
    {side(0)}{side(1)}
    <div style={{position: 'absolute', left: 960 - 56, top: 520 - 56, width: 112, height: 112, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(10,15,26,.92)', border: `2px solid ${C.gold}`, boxShadow: '0 0 30px rgba(226,194,133,.35)', opacity: v, transform: `scale(${.6 + .4 * v})`}}>
      <En size={40} color={C.goldHi}>VS</En></div>
  </Stage>;
};
export {cl};
