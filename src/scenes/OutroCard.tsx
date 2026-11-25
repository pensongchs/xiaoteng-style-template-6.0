import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, Metal} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {mkOutro, OT, OUTRO_LOOK} from '../plan/outro';
import {OUTRO_EN, type OutroKind} from '../plan/script';
import {hanLen} from '../plan/textfit';
import {C} from '../theme';

/** v6.0.2 软收尾卡：小号英文 kicker + 金属大字一句（预告/悬念/回顾，文字来自本期文案）+ 金线，压暗渐变，落定后只慢推。没有任何引导关注的元素。 */
export const OutroCard: React.FC<{kind?: OutroKind; text?: string; dur?: number; lift?: number}> = ({kind = 'recap', text = '先算月供再出手', dur, lift = OUTRO_LOOK.lift}) => {
  const f = useCurrentFrame(), plan = mkOutro(dur);
  const k = track(f, plan.opacity.kick), t = track(f, plan.opacity.text), rule = prog(f, OT.ruleAt, OT.ruleLen, 'push');
  const size = Math.min(OT.size, Math.floor(1500 / Math.max(1, hanLen(text) + ((text.match(/[\x00-\x7F]/g) ?? []).length * .55))));
  const [v0, v1] = OUTRO_LOOK.veil;
  return <Stage plan={plan} bg="night" bgLift={lift} hud={<>
    <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 60% at 50% 50%, rgba(6,10,18,${v0}), rgba(6,10,18,${v1}) 78%)`}} />
    <AbsoluteFill style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26}}>
      <div style={{opacity: k, display: 'flex', alignItems: 'center', gap: 14}}>
        <div style={{width: 6, height: 6, borderRadius: 3, background: C.gold, boxShadow: `0 0 10px ${C.gold}`}} />
        <En size={18} color={C.gold} spacing={7}>{OUTRO_EN[kind]}</En>
      </div>
      <div style={{opacity: t, transform: `translateY(${(1 - t) * 18}px)`}}><Metal size={size}>{text}</Metal></div>
      <div style={{width: 520 * rule, height: 2, background: 'linear-gradient(90deg, rgba(226,194,133,0), #E2C285 22%, #FFF2D0 50%, #E2C285 78%, rgba(226,194,133,0))'}} />
    </AbsoluteFill>
  </>}>{null}</Stage>;
};
