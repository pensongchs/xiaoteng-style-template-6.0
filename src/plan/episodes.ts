/** 口播期汇总（真实音频时间码编排）：Root 注册合成、plan-check 检查都从这里读。
 *  模板本身不带任何一期的台词、音频、素材和音效。每期做法：
 *  1. python3 tools/ep_subs.py work/ep/<期名>  → 生成 src/plan/ep/<期名>.subs.ts（含每句 kw 重点词）
 *  2. 写 src/plan/ep/<期名>.ts：export const EP_xxx = composeTimed('EP-<期名>', {...})
 *  3. 在下面 import 并加进 EPISODES，跑 npm run plan:check */
import type {TimedComposed} from './compose.ts';
export const EPISODES: TimedComposed[] = [];
