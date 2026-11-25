/** 每个组件的默认背景主题：按组件中文名 + 用途 + 字幕文本走 BG_RULES。地图镜头（卫星/路网底）不换背景。 */
import {bgFor, type Theme} from './bgmap.ts';
import {MG_PLANS, META} from './mg.ts';
import {PE_PLANS, META_PE} from './pe.ts';
import {PLANS} from './plans.ts';
import {INTROS} from './intro.ts';
const MAP_IDS = new Set(['MG36-IrisReveal', 'PE19-Nimby', 'S2-WordToMap']);
const metaText = Object.fromEntries([...META, ...META_PE].map((m) => [m.id, `${m.cn} ${m.use}`]));
const metaCat = Object.fromEntries([...META, ...META_PE].map((m) => [m.id, m.cat]));
export const COMP_BG: Record<string, Theme> = {};
for (const p of [...PLANS, ...MG_PLANS, ...PE_PLANS, ...INTROS]) {
  if (MAP_IDS.has(p.id) || metaCat[p.id] === '地图' || p.id.startsWith('S2')) continue;
  const t = bgFor(`${(p.subs ?? []).map((s) => s.text).join(' ')} ${metaText[p.id] ?? ''}`);
  if (t) COMP_BG[p.id] = t;
}
