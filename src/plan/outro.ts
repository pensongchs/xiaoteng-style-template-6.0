/** v6.0.2 软收尾卡（署名句之后 2–3 秒）：一句从文案里来的预告 / 悬念 / 一句话回顾，同一套配色与运镜（落定后单向慢推）。
 *  严禁引导关注/点赞/收藏等（CTA_RE，plan:check 第 19 项）；不写任何城市名或个人元素（文字只能来自本期文案）。 */
import type {Plan} from '../lib/motion.ts';
import {OUTRO} from './script.ts';

export const OUTRO_ID = 'OUTRO-Card';
/** 卡片时间表（组件帧）：0–OUTRO.fade 帧从上一镜淡入；kicker 8 帧起、正文 14 帧起 12 帧浮现、金线 22 帧起展开；之后只慢推 */
export const OT = {kickAt: 8, textAt: 14, textLen: 12, ruleAt: 22, ruleLen: 16, size: 96} as const;
export const outroLen = (n?: number) => Math.max(OUTRO.min, Math.min(OUTRO.max, Math.round(n ?? OUTRO.def)));
export const mkOutro = (dur?: number): Plan => {
  const d = outroLen(dur);
  return {id: OUTRO_ID, duration: d,
    cam: [{f: 0, x: 960, y: 540, s: 1, z: 0}, {f: d, s: 1.035, e: 'drift'}],
    focus: [{from: OT.textAt, to: d, rect: {x: 360, y: 420, w: 1200, h: 220}, name: '收尾句'}],
    opacity: {kick: [{f: OT.kickAt, v: 0}, {f: OT.kickAt + 10, v: 1}], text: [{f: OT.textAt, v: 0}, {f: OT.textAt + OT.textLen, v: 1}]},
    hits: [{f: OT.textAt, what: '收尾句浮现'}, {f: OT.ruleAt, what: '金线展开'}],
    subs: []};
};
