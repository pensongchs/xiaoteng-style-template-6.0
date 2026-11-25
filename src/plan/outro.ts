/** v6.0.2 软收尾卡（署名句之后 2–3 秒）：一句从文案里来的预告 / 悬念 / 一句话回顾，同一套配色与运镜（落定后单向慢推）。
 *  严禁引导关注/点赞/收藏等（CTA_RE，plan:check 第 19 项）；不写任何城市名或个人元素（文字只能来自本期文案）。 */
import type {Plan} from '../lib/motion.ts';
import {OUTRO} from './script.ts';

export const OUTRO_ID = 'OUTRO-Card';
/** v6.0.2 收尾卡亮度（老板 t186u：原来偏暗，要和正片亮度 / 中间调一致，参照正片整体约 +20%，保持黑金蓝、不发白）：
 *  目标 = 收尾卡成片亮度 ≈ 正片成片亮度中位 × target（1.2）。成片亮度用素材实测亮度估算：
 *    背景估算 = 实测亮度 × 亮度倍数 × (1 − 标签压暗) × (1 − 罩层)；成片 ≈ 背景估算 × cover（正片的 MG / 字幕面板会再压暗画面，收尾卡只有一行字）。
 *  cover 是标定常数：v6.0.2 用一期口播的 16 张成片关键帧实测（正片 成片/背景估算 中位 .61，收尾卡 .78）；换了组件风格要重新标定。
 *  编排器在本期已下载的航拍里挑所需亮度倍数最接近 1 的一条，倍数限制在 liftRange（基准 lift 1.2 = 没有实测亮度时的默认 +20%）。
 *  plan:check 19b：估算的 收尾卡成片 / 正片成片中位 须在 match 区间；19c：罩层上限 .35、倍数上限 1.6。 */
export const OUTRO_LOOK = {lift: 1.2, liftRange: [.85, 1.5] as [number, number], veil: [.10, .30] as [number, number],
  target: 1.2, match: [1.0, 1.3] as [number, number], cover: {body: .61, outro: .78}} as const;
export const veilMean = () => (OUTRO_LOOK.veil[0] + OUTRO_LOOK.veil[1]) / 2;
/** 估算画面背景亮度（0–255）：素材实测亮度 × 亮度倍数 × (1 − 标签压暗) × (1 − 罩层) */
export const estLuma = (clip: number, dim: number, lift = 1, veil = 0) => clip * lift * (1 - dim) * (1 - veil);
/** 收尾卡成片亮度 / 正片成片亮度中位（bodyMed = 正片各段背景估算的中位） */
export const outroRatio = (clip: number, dim: number, lift: number, bodyMed: number) =>
  estLuma(clip, dim, lift, veilMean()) * OUTRO_LOOK.cover.outro / Math.max(1, bodyMed * OUTRO_LOOK.cover.body);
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
