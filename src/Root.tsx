import React from 'react';
import {Composition} from 'remotion';
import {FPS, H, W} from './theme';
import {META, CATS} from './plan/mg';
import {META_PE} from './plan/pe';
import {STORY, type Shot} from './plan/reel';
import {ALL_PLANS, FILMS, STORY_BG} from './plan/compose';
import {INTROS} from './plan/intro';
import {EPISODES} from './plan/episodes';
import {epSfxSrc} from './plan/sfx';
import {epKey} from './plan/bgmap';
import {COMP} from './registry';
import {Chain, chainStarts} from './lib/Chain';

export const ALL_META = [...META, ...META_PE];
const byId = Object.fromEntries(ALL_PLANS.map((p) => [p.id, p]));
/** 类别合集：组件按编号串起，10 帧淡入衔接，左上角标编号+名字 */
export const CAT_LIST = [...CATS, '房产元素' as const];
export const CAT_SHOTS = CAT_LIST.map((cat) => {
  const ms = ALL_META.filter((m) => m.cat === cat);
  const shots: Shot[] = ms.map((m, i) => ({plan: byId[m.id], inTrans: i ? {kind: 'fade', len: 10} : undefined}));
  return {cat, shots, labels: ms.map((m) => `${String(m.no).padStart(2, '0')} ${m.name} · ${m.cn}`)};
});
const C = (id: string, comp: React.FC, d: number) => <Composition key={id} id={id} component={comp} durationInFrames={d} fps={FPS} width={W} height={H} />;
export const Root: React.FC = () => <>
  {ALL_PLANS.map((p) => C(p.id, COMP[p.id], p.duration))}
  {INTROS.map((p) => C(p.id, COMP[p.id], p.duration))}
  {CAT_SHOTS.map(({shots, labels}, i) => C(`Cat${i + 1}`, () => <Chain shots={shots} labels={labels} />, chainStarts(shots).total))}
  {C('Story', () => <Chain shots={STORY_BG} />, chainStarts(STORY_BG).total)}
  {FILMS.map((fm, i) => C(`Film${'AB'[i]}`, () => <Chain shots={fm.shots} />, chainStarts(fm.shots).total))}
  {EPISODES.map((ep) => C(ep.name.replace(/[^A-Za-z0-9-]/g, '').replace(/-+$/, '') || 'Ep', () => <Chain shots={ep.shots} subs={ep.subs} audio={ep.audio} sfx={ep.sfx.map((e) => ({frame: e.frame, gainDb: e.gainDb, skip: e.skip, src: epSfxSrc(epKey(ep.name), e.cat)}))} />, ep.filmTotal))}
</>;
