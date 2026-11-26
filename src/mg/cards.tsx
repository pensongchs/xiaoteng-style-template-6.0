import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, Glass, GradText, Kicker, Txt} from '../lib/ui';
import {track} from '../lib/motion';
import {C, F, GOLD_TEXT, ICE_TEXT, type Tone} from '../theme';
import {Card, Chip, Pic, cl, prog, rise} from './kit';
import {DRAWER, FLIP_SEQ, FOLD, FS, MG12, MG13, MG14, MG15, MG16, SPLIT, STACK} from '../plan/mg';
import {GLINT} from '../plan/glint';

/* 12 按序翻牌：顺序 / 方向来自 FLIP_SEQ（plan:check 检查） */
const FS_BACK = [
  {img: 'district.jpg', v: '近地铁', tone: 'teal' as Tone},
  {img: 'floorplan.png', v: '南北通透', tone: 'navy' as Tone},
  {img: 'downpayment.jpg', v: '320 万', tone: 'gold' as Tone},
  {img: 'mortgage.jpg', v: '9566/月', tone: 'ember' as Tone},
];
export const MgFlipSequence: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG12.opacity.cards);
  return <Stage plan={MG12} bg="dusk">
    {FS.xs.map((x, i) => {
      const st = FLIP_SEQ.steps.find((s) => s.card === i)!;
      const p = prog(f, st.at, st.dur, 'pan');
      const done = prog(f, st.at + st.dur, 10, 'soft');
      const face: React.CSSProperties = {position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden'};
      const b = FS_BACK[i];
      return <div key={i} style={{position: 'absolute', left: x - FS.w / 2, top: FS.cy - FS.h / 2, width: FS.w, height: FS.h, perspective: 1400, ...rise(cl(e * 1.6 - i * .2), 40)}}>
        <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotate${FLIP_SEQ.axis}(${FLIP_SEQ.dir * 180 * p}deg) scale(${1 + .06 * Math.sin(Math.PI * p)})`}}>
          <div style={face}><Glass w={FS.w} h={FS.h} tone="deep">
            <En size={18} color="rgba(156,196,255,.7)" style={{position: 'absolute', left: 28, top: 30}}>{`STEP 0${i + 1}`}</En>
            <Txt size={76} style={{position: 'absolute', left: 26, top: 70, letterSpacing: 4}}>{FLIP_SEQ.cards[i]}</Txt>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, textAlign: 'center'}}><GradText size={120} font={F.head}>?</GradText></div>
          </Glass></div>
          <div style={{...face, transform: `rotate${FLIP_SEQ.axis}(180deg)`}}><Glass w={FS.w} h={FS.h} tone={b.tone} gold={done} glint={GLINT['MG12-FlipSequence'][FLIP_SEQ.steps.indexOf(st)]}>
            <Pic src={b.img} x={20} y={20} w={FS.w - 40} h={210} r={16} />
            <Txt size={30} color={C.mute} style={{position: 'absolute', left: 26, top: 252}}>{FLIP_SEQ.cards[i]}</Txt>
            <Txt size={50} style={{position: 'absolute', left: 24, top: 296}}>{b.v}</Txt>
          </Glass></div>
        </div>
      </div>;
    })}
  </Stage>;
};

/* 13 堆叠摊牌 */
const LIST = [
  {img: 'clean_complex.jpg', name: '滨江二期 · 89㎡', p: '320 万', tone: 'gold' as Tone},
  {img: 'garden.jpg', name: '城北新苑 · 95㎡', p: '298 万', tone: 'navy' as Tone},
  {img: 'yard.jpg', name: '南湖花园 · 86㎡', p: '305 万', tone: 'teal' as Tone},
  {img: 'main_road.jpg', name: '中山路 · 92㎡', p: '315 万', tone: 'wine' as Tone},
];
export const MgCardStack: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG13.opacity.stack);
  return <Stage plan={MG13} bg="city">
    {LIST.map((d, i) => {
      const p = prog(f, STACK.deal[i], STACK.dur, 'push');
      const sx = 960 + (i - 1.5) * 6, sy = STACK.cy - i * 6, rot = (i - 1.5) * 4;
      const x = sx + (STACK.slots[i] - sx) * p, y = sy + (STACK.cy - sy) * p;
      return <div key={i} style={{position: 'absolute', left: x - STACK.w / 2, top: y - STACK.h / 2, zIndex: 10 - i + (p > 0 ? 20 : 0), opacity: e,
        transform: `rotate(${rot * (1 - p)}deg) translateY(${-30 * Math.sin(Math.PI * p)}px)`}}>
        <Glass w={STACK.w} h={STACK.h} tone={d.tone} r={22} gold={i === 0 ? prog(f, 100, 14, 'soft') : 0} glint={GLINT['MG13-CardStack'][0]}>
          <Pic src={d.img} x={16} y={16} w={STACK.w - 32} h={150} r={14} />
          <Txt size={24} color={C.mute} style={{position: 'absolute', left: 20, top: 180}}>{d.name}</Txt>
          <div style={{position: 'absolute', right: 20, top: 172}}><GradText size={44} grad={i === 0 ? GOLD_TEXT : ICE_TEXT}>{d.p}</GradText></div>
        </Glass>
      </div>;
    })}
  </Stage>;
};

/* 14 抽屉详情 */
export const MgDrawer: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG14.opacity.card);
  const d = prog(f, DRAWER.at, DRAWER.dur, 'push');
  const rows = [['朝向', '南北通透'], ['楼龄', '8 年'], ['物业费', '2.8 元/㎡']];
  return <Stage plan={MG14} bg="interior">
    <div style={{position: 'absolute', left: DRAWER.x + 30, top: DRAWER.y + DRAWER.h - 20, width: DRAWER.w - 60, height: DRAWER.dh, overflow: 'hidden', opacity: e}}>
      <div style={{transform: `translateY(${(d - 1) * DRAWER.dh}px)`}}>
        <Glass w={DRAWER.w - 60} h={DRAWER.dh} tone="navy" r={22}>
          {rows.map(([k, v], i) => { const rp = prog(f, DRAWER.at + 12 + i * 8, 14, 'soft'); return <div key={k} style={{position: 'absolute', left: 36, right: 36, top: 44 + i * 58, display: 'flex', justifyContent: 'space-between', ...rise(rp, 12)}}>
            <Txt size={28} color={C.mute}>{k}</Txt><Txt size={30} color={C.goldHi}>{v}</Txt></div>; })}
        </Glass>
      </div>
    </div>
    <Card x={DRAWER.x} y={DRAWER.y} w={DRAWER.w} h={DRAWER.h} tone="gold" gold={.7} glint={GLINT['MG14-Drawer'][0]} style={rise(e)}>
      <Pic src="clean_complex.jpg" x={20} y={20} w={320} h={DRAWER.h - 40} r={18} />
      <Kicker en="LISTING" cn="房源" color={C.gold} style={{position: 'absolute', left: 376, top: 44}} />
      <Txt size={48} style={{position: 'absolute', left: 374, top: 92}}>滨江二期 · 3 室</Txt>
      <div style={{position: 'absolute', left: 374, top: 176, display: 'flex', alignItems: 'baseline', gap: 10}}><GradText size={64} grad={GOLD_TEXT}>320</GradText><Txt size={28} color={C.gold}>万 · 89㎡</Txt></div>
    </Card>
  </Stage>;
};

/* 15 折页展开 */
/** 内容参数：封面三行、底页和翻开页的标题与两枚标签（只换文字） */
type FoldPage = {title: string; a: string; b: string};
export const MgFoldOpen: React.FC<{cover?: [string, string, string]; en?: string; base?: FoldPage; flip?: FoldPage}> = ({cover = ['新房', '还是', '二手'], en = 'NEW OR RESALE', base = {title: '二手房', a: '现房现配套', b: '税费高、房龄老'}, flip = {title: '新房', a: '新小区、户型新', b: '期房有交付风险'}}) => {
  const f = useCurrentFrame(), e = track(f, MG15.opacity.card);
  const p = prog(f, FOLD.at, FOLD.dur, 'pan');
  const {x, y, w, h} = FOLD;
  const face: React.CSSProperties = {position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden'};
  const Page: React.FC<{title: string; img: string; a: string; b: string; tone: Tone; c: string}> = ({title, img, a, b, tone, c}) => <Glass w={w} h={h} tone={tone} r={26}>
    <Pic src={img} x={24} y={24} w={w - 48} h={250} r={16} />
    <Txt size={56} style={{position: 'absolute', left: 30, top: 300}}>{title}</Txt>
    <div style={{position: 'absolute', left: 30, top: 392, display: 'flex', flexDirection: 'column', gap: 14}}><Chip text={a} color={c} size={26} /><Chip text={b} color={C.wineHi} size={26} /></div>
  </Glass>;
  return <Stage plan={MG15} bg="dusk">
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: e}}><Page title={base.title} img="yard.jpg" a={base.a} b={base.b} tone="teal" c={C.tealHi} /></div>
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, perspective: 2200, opacity: e}}>
      <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: '0 50%', transform: `rotateY(${-180 * p}deg)`}}>
        <div style={face}><Glass w={w} h={h} tone="wine" r={26}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22}}>
            <En size={20} color={C.wineHi}>{en}</En>
            <Txt size={84} style={{fontFamily: F.head, fontWeight: 400}}>{cover[0]}</Txt><Txt size={40} color={C.mute}>{cover[1]}</Txt><Txt size={84} style={{fontFamily: F.head, fontWeight: 400}}>{cover[2]}</Txt>
          </div>
        </Glass></div>
        <div style={{...face, transform: 'rotateY(180deg)'}}><Page title={flip.title} img="new_vs_used.jpg" a={flip.a} b={flip.b} tone="gold" c={C.goldHi} /></div>
      </div>
    </div>
  </Stage>;
};

/* 16 一拆三 */
const PARTS = [
  {k: '首付', v: '96', img: 'downpayment.jpg', tone: 'ember' as Tone, c: C.emberHi},
  {k: '贷款', v: '224', img: 'mortgage.jpg', tone: 'navy' as Tone, c: C.iceHi},
  {k: '税费', v: '9.6', img: 'hidden_costs.jpg', tone: 'wine' as Tone, c: C.wineHi},
];
export const MgCardSplit: React.FC = () => {
  const f = useCurrentFrame(), e = track(f, MG16.opacity.card);
  const p = prog(f, SPLIT.at, SPLIT.dur, 'push');
  return <Stage plan={MG16} bg="night">
    {p < 1 && <Card x={700} y={370} w={520} h={340} tone="gold" gold={1} glint={GLINT['MG16-CardSplit'][0]} style={{opacity: e * (1 - p), transform: `scale(${1 - .2 * p})`}}>
      <Pic src="downpayment.jpg" x={20} y={20} w={480} h={170} r={16} />
      <Txt size={30} color={C.mute} style={{position: 'absolute', left: 30, top: 214}}>总价</Txt>
      <div style={{position: 'absolute', left: 28, top: 250, display: 'flex', alignItems: 'baseline', gap: 8}}><GradText size={72} grad={GOLD_TEXT}>320</GradText><Txt size={32} color={C.gold}>万</Txt></div>
    </Card>}
    {PARTS.map((d, i) => {
      const x = 960 + (SPLIT.xs[i] - 960) * p;
      return <Card key={i} x={x - SPLIT.w / 2} y={SPLIT.cy - SPLIT.h / 2} w={SPLIT.w} h={SPLIT.h} tone={d.tone} style={{opacity: p, transform: `scale(${.7 + .3 * p})`, zIndex: i === 1 ? 2 : 1}}>
        <Pic src={d.img} x={16} y={16} w={SPLIT.w - 32} h={120} r={14} />
        <Txt size={28} color={C.mute} style={{position: 'absolute', left: 24, top: 160}}>{d.k}</Txt>
        <div style={{position: 'absolute', right: 24, top: 150, display: 'flex', alignItems: 'baseline', gap: 6}}><GradText size={64} grad={i === 0 ? 'linear-gradient(180deg,#FFE3CF,#F08A4B)' : i === 2 ? 'linear-gradient(180deg,#F6C6D0,#B5475F)' : ICE_TEXT}>{d.v}</GradText><Txt size={26} color={d.c}>万</Txt></div>
      </Card>;
    })}
  </Stage>;
};
