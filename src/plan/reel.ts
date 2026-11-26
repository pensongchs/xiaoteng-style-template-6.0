/** 串联样片「这套房值不值得买」：纯数据（plan-check 静态检查用）。
 *  每个衔接都有类型 + 焦点（上一镜里的世界坐标元素），下一镜从这个元素「长」出来：
 *  expand=从元素框展开铺满  cross=穿过焦点推进（穿越=转场）  gather=聚合到一点再从这点长出  pan=横移（并列） */
import type {Plan} from '../lib/motion.ts';
import {MG30, MG16, MG17, MG19, MG20, MG21, MG25, MG28, MG32, MG38, MG39, MG41, HOME, SPLIT, CALC, TREND, FLOOR, floorY} from './mg.ts';

export type TransKind = 'expand' | 'cross' | 'gather' | 'pan' | 'fade';
export type Trans = {kind: TransKind; len: number; at?: {x: number; y: number; w?: number; h?: number}};
/** trim：从这一镜的第 trim 帧开始用（衔接时关键元素已在画面里，不会接进一个空镜） */
/** dur：按音频时间码定的镜头长度（覆盖组件时长）；hold：在组件第 at 帧定格 len 帧（片头对齐首句用） */
export type Shot = {plan: Plan; inTrans?: Trans; trim?: number; comp?: string; props?: Record<string, unknown>; subs?: Plan['subs']; bg?: import('./bgmap.ts').Theme; bgSrc?: string; bgMatch?: import('./bgmap.ts').BgMatch; dur?: number; hold?: {at: number; len: number}; badge?: {n: number; of: number; cn: string};
  /** v6.0.3：move = 进场过渡的运镜预设（camfx.ts MOVES）；shotMove = 镜头内整镜运镜（SHOT_MOVES）；clear = 清晰航拍穿插窗（clear.ts） */
  move?: import('./camfx.ts').MoveId; shotMove?: import('./camfx.ts').ShotMoveId; clear?: import('./clear.ts').ClearWin};
/** 组件已经播完/定格时的单向慢推（运镜语法：静止后只允许单方向漂移）：每帧放大 DRIFT_RATE，背景视频照常播放 */
export const DRIFT_RATE = .00018;
export const shotLen = (s: Shot) => s.dur ?? s.plan.duration - (s.trim ?? 0);

export const MG33R: Plan = {id: 'MG33R-QuoteVerdict', duration: 150,
  cam: [{f: 0, x: 960, y: 540, s: .96}, {f: 22, s: 1, e: 'push', why: 'emph'}, {f: 150, s: 1.025, e: 'drift'}],
  focus: [{from: 22, to: 150, rect: {x: 360, y: 350, w: 1200, h: 380}, name: '结论卡'}],
  subs: [{from: 0, to: 150, text: '值得买，但月供要压到 35% 以内'}], opacity: {card: [{f: 0, v: 0}, {f: 12, v: 1, e: 'soft'}]}};

const TV = TREND.vals, last = TV.length - 1;
const trendHead = {x: TREND.x + 90 + last * ((TREND.w - 180) / last), y: TREND.y + TREND.h - 90 - ((TV[last] - 2.6) / 2) * (TREND.h - 200)};

/** 【示例】串联样片的字幕和数字都是示例数据 */
export const STORY: Shot[] = [
  {plan: MG38},
  {plan: MG25, trim: 10, inTrans: {kind: 'expand', len: 18, at: {x: 610, y: 292, w: 700, h: 76}}},          // 清单「地段」一行 → 展开成地图
  {plan: MG30, inTrans: {kind: 'cross', len: 16, at: HOME}},                                                 // 穿过小区节点 → 通勤路线（同样从小区起步）
  {plan: MG28, inTrans: {kind: 'gather', len: 18, at: HOME}},                                                // 路线收回小区 → 配套从小区长出
  {plan: MG32, trim: 12, inTrans: {kind: 'pan', len: 18}},                                                   // 地段 → 户型：并列横移
  {plan: MG17, trim: 20, inTrans: {kind: 'expand', len: 18, at: {x: 578, y: 268, w: 764, h: 524}}},          // 实景图展开 → 楼龄卡
  {plan: MG41, trim: 8, inTrans: {kind: 'cross', len: 16, at: {x: 742, y: 540}}},                            // 穿过楼的照片 → 楼层剖面
  {plan: MG21, trim: 4, inTrans: {kind: 'gather', len: 18, at: {x: FLOOR.x + FLOOR.w / 2, y: floorY(FLOOR.pick)}}}, // 聚到 16 层 → 走势从这点长出
  {plan: MG16, trim: 8, inTrans: {kind: 'cross', len: 16, at: trendHead}},                                   // 穿过走势末端光点 → 总价卡
  {plan: MG20, trim: 30, inTrans: {kind: 'expand', len: 18, at: {x: SPLIT.xs[1] - SPLIT.w / 2, y: SPLIT.cy - SPLIT.h / 2, w: SPLIT.w, h: SPLIT.h}}}, // 「贷款」卡展开 → 计算器
  {plan: MG19, trim: 28, inTrans: {kind: 'gather', len: 18, at: {x: CALC.rx, y: CALC.cy}}},                  // 聚到月供结果 → 仪表
  {plan: MG39, trim: 10, inTrans: {kind: 'pan', len: 18}},                                                   // 并列 → 天平
  {plan: MG33R, trim: 10, inTrans: {kind: 'gather', len: 18, at: {x: 960, y: 420}}},                         // 聚到天平支点 → 结论
];
export const storyFrames = (s: Shot[]) => s.reduce((n, x, i) => n + shotLen(x) - (i ? x.inTrans!.len : 0), 0);
