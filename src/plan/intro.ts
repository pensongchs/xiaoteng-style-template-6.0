/** 一镜到底片头：一台摄像机沿 Z 前飞穿过关键词/数字 → 急推落在质感标题 → 慢漂 → 穿过标题关键字（穿越=转场）无缝进正片。 */
import {camAt, camKeys, type Plan} from '../lib/motion.ts';
import {HOOK} from './script.ts';
export type Flyer = {t: string; x: number; y: number; d?: number; gold?: boolean};  // d 已废弃：深度由 flyerDepth 按掠过时间表算
/** hook = 片头字幕（文案第一句）；hookCard = v6.0.2 首屏钩子大字（从文案摘，见 script.ts HOOK，由编排器从本期 hook 填入） */
export type IntroSpec = {id: string; title: string; goldFrom: number; goldTo: number; en: string; hook: string; flyers: Flyer[]; hookCard?: string};
export const TITLE = {y: 500, size: 156, z: 3600};
/** 标题关键字（金色段）中心：穿越点 */
export const keyPoint = (s: IntroSpec) => {
  const n = [...s.title].length, w = n * TITLE.size, x0 = 960 - w / 2;
  return {x: x0 + ((s.goldFrom + s.goldTo) / 2) * TITLE.size, y: TITLE.y};
};
/** 开头节奏（v6.0.1，老板 t182u：开头几秒要更紧凑、动效要多，不然观众流失）。plan:check 第 15 项强制：
 *  - 片头时长 introMin–introMax 帧（3.2–4.0s，旧版 5s + 补足定格）；片头内禁止定格（hold），片头首组台词只放第一句；
 *  - 前 win 帧（5s）内画面变化点（hit：镜头启动 / 落定、飞字掠过、标题落字、扫光、金线、转场、组件动作）≥ minHits 个，
 *    第一个 ≤ firstHit 帧，相邻间隔 ≤ maxGap 帧（1.0s，目标 0.6–1.0s）；
 *  - 前 win 帧（5s）内开始的正片镜头每镜 ≤ earlyShotMax 帧（6s）；前 noHoldWin 帧（10s）内任何镜头不许定格（hold）。
 *  风格、色板、运镜语法（前飞 → 急推 → 慢漂 → 穿越）、转场逻辑都不变，只压缩时长、加密变化点。 */
export const OPEN = {win: 150, maxGap: 30, firstHit: 6, minHits: 7, merge: 3, introMin: 96, introMax: 120, introDef: 114, noHoldWin: 300, earlyShotMax: 180} as const;
/** 片头时间表（帧）：前飞 0→46、急推 46→66（标题落定）、慢漂、最后 diveLen 帧穿越。旧版：静止 8 帧、前飞 8→72、急推 72→96、标题 48 起每字 +4。
 *  v6.0.2：首屏钩子 0–44 帧（3 帧砸下、34 帧起飞过镜头），标题 40 帧起落字（每字 +2，钩子离开后才落定）。 */
export const IT = {fly: 46, push: 20, diveLen: 22, titleAt: 40, titleStep: 2, titleLen: 18, glowAt: 40, sweepAt: 56, sweepLen: 24, ruleAt: 60, ruleLen: 18, enAt: 66, enLen: 12, glintLen: 18} as const;
/** 慢漂中段再扫一次光（加密变化点，不新增元素类型） */
export const glintAt = (dur: number) => Math.max(IT.sweepAt + IT.sweepLen + 2, Math.round((IT.fly + IT.push + dur - IT.diveLen) / 2) - 4);
/** 飞字「掠过镜头」的判定：摄像机 z 超过飞字深度 + PASS_Z（飞字冲过镜头并完全淡出） */
export const PASS_Z = 1350;  // = Intro.tsx depth() 完全淡出的距离：掠过即消失，标题落定时画面上不残留飞字
/** 飞字掠过时间：第一个 PASS[0] 帧、最后一个 PASS[1] 帧，中间均分（5 个飞字 ≈ 每 0.25s 一个）。飞字深度 d 由时间表反算，spec 里的 d 不再生效 */
export const PASS = [12, 42] as const;
const FLY_T = camKeys([{f: 0, x: 960, y: 540, s: 1, z: 0}, {f: IT.fly, z: TITLE.z, e: 'pan', why: 'cross'}]);
export const passFrame = (i: number, n: number) => Math.round(PASS[0] + (n > 1 ? i * (PASS[1] - PASS[0]) / (n - 1) : 0));
export const flyerDepth = (i: number, n: number) => camAt(passFrame(i, n), FLY_T).z - PASS_Z;
export const mkIntro = (s: IntroSpec, dur: number = OPEN.introDef): Plan => {
  const k = keyPoint(s), land = IT.fly + IT.push, d = Math.max(OPEN.introMin, Math.min(OPEN.introMax, Math.round(dur)));
  const plan: Plan = {id: s.id, duration: d,
    cam: [{f: 0, x: 960, y: 540, s: 1, z: 0}, {f: IT.fly, z: TITLE.z, e: 'pan', why: 'cross'}, {f: land, x: 960, y: TITLE.y + 10, s: 1.12, e: 'push', why: 'emph'}, {f: d - IT.diveLen, s: 1.14, e: 'drift'}, {f: d, x: k.x, y: k.y, s: 5, e: 'dive', why: 'cross'}],
    focus: [{from: land, to: d - IT.diveLen, rect: {x: 960 - [...s.title].length * TITLE.size / 2 - 20, y: TITLE.y - 150, w: [...s.title].length * TITLE.size + 40, h: 300}, name: '标题'}],
    subs: [{from: 0, to: d, text: s.hook}], opacity: {}};
  plan.hits = introHits(s, plan);
  return plan;
};
/** 片头画面变化点（组件帧）：由同一张时间表算出，Intro.tsx 也用这张表，检查和画面不会对不上 */
export const introHits = (s: IntroSpec, p: Plan) => {
  const T = camKeys(p.cam), land = IT.fly + IT.push, out: {f: number; what: string}[] = [{f: 0, what: '前飞启动'}];
  s.flyers.forEach((y, i) => { const d = flyerDepth(i, s.flyers.length); let f = 0; while (f < IT.fly && camAt(f, T).z < d + PASS_Z) f++; if (f < IT.fly) out.push({f, what: `飞字「${y.t}」掠过`}); });
  if (s.hookCard) out.push({f: HOOK.slam, what: `钩子「${s.hookCard}」砸下`}, {f: HOOK.out, what: '钩子飞过镜头'});
  out.push({f: IT.titleAt, what: '标题落字'}, {f: IT.fly, what: '急推'}, {f: IT.sweepAt, what: '标题扫光'}, {f: land, what: '标题落定 + 金线'},
    {f: glintAt(p.duration), what: '二次扫光'}, {f: p.duration - IT.diveLen, what: '穿越启动'});
  return out.sort((a, b) => a.f - b.f);
};
export const INTRO_A_SPEC: IntroSpec = {id: 'INTRO-A-首付', title: '首付不够怎么办', goldFrom: 0, goldTo: 2, en: 'NOT ENOUGH FOR THE DOWN PAYMENT', hook: '首付差 30 万，这套房还能买吗？',
  flyers: [{t: '96 万', x: 600, y: 380, d: 400, gold: true}, {t: '首付三成', x: 1360, y: 700, d: 800}, {t: '公积金', x: 560, y: 740, d: 1200}, {t: '月供 9566', x: 1400, y: 330, d: 1600, gold: true}, {t: '30%', x: 980, y: 860, d: 2000}]};
export const INTRO_B_SPEC: IntroSpec = {id: 'INTRO-B-楼层', title: '选楼层避坑', goldFrom: 3, goldTo: 5, en: 'PICK THE RIGHT FLOOR', hook: '同一栋楼，差几层，价格差十几万',
  flyers: [{t: '16 层', x: 620, y: 360, d: 400, gold: true}, {t: '楼间距', x: 1340, y: 720, d: 800}, {t: '采光', x: 560, y: 760, d: 1200}, {t: '梯户比', x: 1400, y: 320, d: 1600}, {t: '6 层以下', x: 980, y: 860, d: 2000, gold: true}]};
export const INTRO_A = mkIntro(INTRO_A_SPEC), INTRO_B = mkIntro(INTRO_B_SPEC);
export const INTROS = [INTRO_A, INTRO_B];
