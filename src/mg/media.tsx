/** MG43-MediaToCard（v6.0.3 规则 26）：全屏视频 / 图片边播边缩成关键词卡（collapse，默认），或反向从卡片放大成全屏（expand）。
 *  时间 / 版式 / 缓动全部来自 plan/kwcard.ts；关键词整词一次出现，卡里不加任何解释文字。 */
import React from 'react';
import {Img, Loop, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Glass, GradText} from '../lib/ui';
import {SweepGlint, useGlintK} from '../lib/glow';
import {C, F, GOLD_TEXT} from '../theme';
import {MG43} from '../plan/mg';
import {KWCARD, cardBox, cardOp, kindOf, kwK, mediaBox, wordOp, type KwDir} from '../plan/kwcard';
import type {Plan} from '../lib/motion';

const Media: React.FC<{src: string; kind: 'video' | 'image'; f: number}> = ({src, kind, f}) => kind === 'video'
  ? <Loop durationInFrames={360}><OffthreadVideo src={staticFile(src)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} /></Loop>
  : <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + f * .0006})`, transformOrigin: '58% 50%'}} />;

export const MgMediaToCard: React.FC<{plan?: Plan; word?: string; src?: string; kind?: 'video' | 'image'; dir?: KwDir; land?: number}> = ({plan = MG43, word = '关键词', src = 'art/bg_city.jpg', kind, dir = 'collapse', land = 84}) => {
  const f = useCurrentFrame(), k = kwK(f, land, dir), m = mediaBox(word, k), c = cardBox(word), co = cardOp(k), wo = wordOp(f, land, dir);
  const settle = 1 + .02 * Math.max(0, Math.min(1, (f - land) / 120)) * (dir === 'collapse' ? 1 : 0);
  const shade = .35 * k;
  // 关键词卡是单张主卡（GLINT_TIER major）：落定时扫光一次（Chain 的可见窗口内，镜头短就提前 / 压缩）
  const gk = useGlintK(dir === 'collapse' ? land : -1);  // 缩小过程中画面略压暗，和卡片底融在一起
  return <Stage plan={plan} bg="night">
    <div style={{position: 'absolute', inset: 0, transform: `scale(${settle})`, transformOrigin: `${c.x + c.w / 2}px ${c.y + c.h / 2}px`}}>
      {/* 卡片底 + 描边：随收缩进度渐显（玻璃卡、黑金蓝） */}
      <div style={{position: 'absolute', left: c.x, top: c.y, opacity: co, transform: `scale(${.94 + .06 * co})`, transformOrigin: 'center'}}>
        <Glass w={c.w} h={c.h} r={KWCARD.r} tone="navy">
          <div aria-hidden style={{position: 'absolute', left: KWCARD.pad + KWCARD.thumb.w + KWCARD.gap / 2 - 1, top: 70, bottom: 70, width: 2, background: `linear-gradient(180deg, transparent, ${C.gold}, transparent)`, opacity: .7}} />
          {gk >= 0 && <SweepGlint r={KWCARD.r} k={gk} on={co} color="goldHi" />}
          <div style={{position: 'absolute', inset: 0, borderRadius: KWCARD.r, border: `1.5px solid ${C.gold}`, opacity: .55 * co}} />
        </Glass>
      </div>
      {/* 画面：一直在播（视频）/ 缓推（图片），圆角随进度出现 */}
      <div style={{position: 'absolute', left: m.x, top: m.y, width: m.w, height: m.h, borderRadius: m.r, overflow: 'hidden', boxShadow: k > .05 ? `0 ${18 * k}px ${40 * k}px rgba(2,6,14,${.5 * k})` : undefined}}>
        <Media src={src} kind={kind ?? kindOf(src)} f={f} />
        <div style={{position: 'absolute', inset: 0, background: `rgba(6,10,18,${shade})`}} />
        <div style={{position: 'absolute', inset: 0, borderRadius: m.r, border: `1px solid rgba(226,194,133,${.5 * co})`}} />
      </div>
      {/* 关键词：整词一次出现（不逐字），香槟金渐变字 */}
      <div style={{position: 'absolute', left: c.x + KWCARD.pad + KWCARD.thumb.w + KWCARD.gap, top: c.y, height: c.h, display: 'flex', alignItems: 'center', opacity: wo, transform: `translateY(${(1 - wo) * 10}px)`}}>
        <GradText size={KWCARD.size} grad={GOLD_TEXT} font={F.head} style={{letterSpacing: 4, filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.5))'}}>{word}</GradText>
      </div>
    </div>
  </Stage>;
};
