/** 一镜到底片头：一台摄像机沿 Z 前飞穿过关键词/数字 → 急推落在质感标题 → 慢漂 → 穿过标题关键字（穿越=转场）无缝进正片。 */
import type {Plan} from '../lib/motion.ts';
export type Flyer = {t: string; x: number; y: number; d: number; gold?: boolean};
export type IntroSpec = {id: string; title: string; goldFrom: number; goldTo: number; en: string; hook: string; flyers: Flyer[]};
export const TITLE = {y: 500, size: 156, z: 3600};
/** 标题关键字（金色段）中心：穿越点 */
export const keyPoint = (s: IntroSpec) => {
  const n = [...s.title].length, w = n * TITLE.size, x0 = 960 - w / 2;
  return {x: x0 + ((s.goldFrom + s.goldTo) / 2) * TITLE.size, y: TITLE.y};
};
const mkIntro = (s: IntroSpec): Plan => {
  const k = keyPoint(s);
  return {id: s.id, duration: 150,
    cam: [{f: 0, x: 960, y: 540, s: 1, z: 0}, {f: 8}, {f: 72, z: TITLE.z, e: 'pan', why: 'cross'}, {f: 96, x: 960, y: TITLE.y + 10, s: 1.12, e: 'push', why: 'emph'}, {f: 124, s: 1.14, e: 'drift'}, {f: 150, x: k.x, y: k.y, s: 5, e: 'dive', why: 'cross'}],
    focus: [{from: 96, to: 124, rect: {x: 960 - [...s.title].length * TITLE.size / 2 - 20, y: TITLE.y - 150, w: [...s.title].length * TITLE.size + 40, h: 300}, name: '标题'}],
    subs: [{from: 14, to: 150, text: s.hook}], opacity: {}};
};
export const INTRO_A_SPEC: IntroSpec = {id: 'INTRO-A-首付', title: '首付不够怎么办', goldFrom: 0, goldTo: 2, en: 'NOT ENOUGH FOR THE DOWN PAYMENT', hook: '首付差 30 万，这套房还能买吗？',
  flyers: [{t: '96 万', x: 600, y: 380, d: 400, gold: true}, {t: '首付三成', x: 1360, y: 700, d: 800}, {t: '公积金', x: 560, y: 740, d: 1200}, {t: '月供 9566', x: 1400, y: 330, d: 1600, gold: true}, {t: '30%', x: 980, y: 860, d: 2000}]};
export const INTRO_B_SPEC: IntroSpec = {id: 'INTRO-B-楼层', title: '选楼层避坑', goldFrom: 3, goldTo: 5, en: 'PICK THE RIGHT FLOOR', hook: '同一栋楼，差几层，价格差十几万',
  flyers: [{t: '16 层', x: 620, y: 360, d: 400, gold: true}, {t: '楼间距', x: 1340, y: 720, d: 800}, {t: '采光', x: 560, y: 760, d: 1200}, {t: '梯户比', x: 1400, y: 320, d: 1600}, {t: '6 层以下', x: 980, y: 860, d: 2000, gold: true}]};
export const INTRO_A = mkIntro(INTRO_A_SPEC), INTRO_B = mkIntro(INTRO_B_SPEC);
export const INTROS = [INTRO_A, INTRO_B];
