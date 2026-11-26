import React from 'react';
import {LensFlare} from '../lib/glow';
import {useCurrentFrame} from 'remotion';
import {BRAND} from '../brand';
import {Stage} from '../lib/Stage';
import {En, GradText, Txt} from '../lib/ui';
import {track, type Plan} from '../lib/motion';
import {C, F, GOLD_TEXT} from '../theme';
import {Card, Chip, Pic, prog, rise} from './kit';
import {MG31, MG32, MG33} from '../plan/mg';
import {GLINT} from '../plan/glint';

/* 31 划掉与划重点 */
/** 内容参数：划掉的旧说法、高亮的新说法（只换文字） */
export const MgHighlightStrike: React.FC<{strike?: string; mark?: string}> = ({strike = '单价便宜', mark = '总价 + 月供'}) => {
  const f = useCurrentFrame();
  const a = prog(f, 4, 16, 'soft'), s = prog(f, 26, 16, 'pan'), b = prog(f, 46, 16, 'soft'), m = prog(f, 58, 18, 'pan');
  return <Stage plan={MG31} bg="void">
    <div style={{position: 'absolute', left: 0, width: 1920, top: 380, textAlign: 'center', ...rise(a)}}>
      <span style={{position: 'relative', display: 'inline-block', filter: `brightness(${1 - .45 * s})`}}>
        <Txt size={84} style={{fontFamily: F.head, fontWeight: 400, letterSpacing: 4}}>{strike}</Txt>
        <div style={{position: 'absolute', left: -10, top: '52%', height: 8, borderRadius: 4, width: `calc(${s * 100}% + 20px)`, opacity: s > 0 ? 1 : 0, background: C.wineHi, boxShadow: `0 0 16px ${C.wine}`}} />
      </span>
    </div>
    <div style={{position: 'absolute', left: 0, width: 1920, top: 560, textAlign: 'center', ...rise(b)}}>
      <span style={{position: 'relative', display: 'inline-block', padding: '0 16px'}}>
        <div style={{position: 'absolute', left: 0, bottom: 10, height: 38, width: `${m * 100}%`, borderRadius: 6, background: `linear-gradient(90deg, ${C.ember}cc, ${C.gold}aa)`}} />
        <span style={{position: 'relative'}}><GradText size={96} font={F.head} grad={GOLD_TEXT} style={{letterSpacing: 6}}>{mark}</GradText></span>
      </span>
    </div>
  </Stage>;
};

/* 32 标签环绕 */
const TAGS = [{t: '南北通透', x: 400, y: 300, c: C.gold}, {t: '16 层', x: 1340, y: 290, c: C.ice}, {t: '无遮挡', x: 1360, y: 720, c: C.teal}, {t: '89㎡ 三室', x: 380, y: 700, c: C.emberHi}];
export const MgTagPop: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG32.opacity.card);
  return <Stage plan={MG32} bg="interior">
    <Card x={560} y={250} w={800} h={560} tone="navy" style={rise(e)}><Pic src="interior_warm.jpg" x={18} y={18} w={764} h={524} r={20} /></Card>
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
      {TAGS.map((g, i) => { const p = prog(f, 24 + i * 12, 16, 'soft'); const ax = g.x < 960 ? 600 : 1320, ay = g.y < 540 ? 330 : 730; return <g key={i} opacity={p}>
        <line x1={ax} y1={ay} x2={ax + (g.x + (g.x < 960 ? 180 : 0) - ax) * p} y2={ay + (g.y + 28 - ay) * p} stroke={g.c} strokeWidth={2} />
        <circle cx={ax} cy={ay} r={7} fill={g.c} />
      </g>; })}
    </svg>
    {TAGS.map((g, i) => { const p = prog(f, 32 + i * 12, 16, 'push'); return <div key={i} style={{position: 'absolute', left: g.x, top: g.y, opacity: p, transform: `scale(${.7 + .3 * p})`, transformOrigin: g.x < 960 ? '100% 50%' : '0 50%'}}><Chip text={g.t} color={g.c} size={30} /></div>; })}
  </Stage>;
};

/* 33 黑金金句卡 */
/** 文案适配：cueAt[i] = 第 i 句金句随台词出现；chips = 编号要点（自动编 1/n…n/n）在 cueAt[words.length] 依次点亮。
 *  只放核心金句（提炼词，不复述字幕）+ 编号标签，不再加卡下说明行（会和字幕重复） */
export const MgQuoteCard: React.FC<{plan?: Plan; words?: string[]; cueAt?: number[]; chips?: string[]}> = ({plan = MG33, words = ['合适优先', '不追最好'], cueAt, chips}) => {
  const ct = cueAt?.[words.length] ?? 999;
  const f = useCurrentFrame(), e = track(f, plan.opacity.card), line = prog(f, 30, 30, 'soft');
  return <Stage plan={plan} bg="dusk">
    <Card x={360} y={350} w={1200} h={380} tone="gold" gold={line} glint={GLINT['MG33-QuoteCard'][0]} style={rise(e)}>
      <Txt size={160} font={F.head} color={C.gold} style={{position: 'absolute', left: 50, top: -10, opacity: .35}}>“</Txt>
      <div style={{position: 'absolute', left: 0, right: 0, top: 96, textAlign: 'center'}}>
        {words.map((w, i) => <div key={w} style={{display: 'inline-block', margin: '0 18px', ...rise(prog(f, cueAt?.[i] ?? 14 + i * 12, 18, 'soft'), 16)}}><GradText size={86} font={F.head} grad={i ? GOLD_TEXT : undefined} style={{letterSpacing: 4}}>{w}</GradText></div>)}
      </div>
      <div style={{position: 'absolute', left: 600 - 260 * line, width: 520 * line, top: 262, height: 2, background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)`}} />
      {BRAND.tagline && <En size={18} color={C.gold} style={{position: 'absolute', left: 0, right: 0, top: 290, textAlign: 'center', opacity: line}}>{BRAND.tagline}</En>}
      {/* v6.0.3：结论卡金线展开时一次极弱横向光斑（GLOW.flare） */}
      <LensFlare x={600} y={263} at={40} w={760} />
    </Card>
    {chips && <div style={{position: 'absolute', left: 0, right: 0, top: 790, display: 'flex', justifyContent: 'center', gap: 22}}>
      {chips.map((c, i) => { const p = prog(f, ct + i * 8, 14, 'soft'); return <div key={c} style={{display: 'flex', alignItems: 'baseline', gap: 10, padding: '10px 22px', borderRadius: 999, background: `rgba(226,194,133,${.06 + .1 * p})`, border: `1px solid rgba(226,194,133,${.2 + .5 * p})`, ...rise(p, 12)}}>
        <En size={20} color={C.goldHi}>{`${i + 1}/${chips.length}`}</En><Txt size={30}>{c}</Txt></div>; })}
    </div>}
  </Stage>;
};
