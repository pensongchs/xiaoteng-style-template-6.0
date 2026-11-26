/** 画面文字规范（t175u，plan:check 8d / 13 共用，组件也从这里取容器尺寸，保证检查和渲染一致）
 *  1 不复述字幕：MG 只放关键词 / 提炼。≥6 个汉字的文字块，和同时段字幕的重合字数比（按 ≥3 字的连续相同片段计）≤ 40%；≤5 字算关键词，不限。
 *  2 文字层级：单镜同时可见的文字层 ≤ 3（标题 / 副文 / 标签组；同一组标签、成对的「标题 + 条目」各算 1 层；英文装饰小字不算）。
 *  3 容器字号：环 / 圆内文字字高 ≤ 内径 30%，字宽 ≤ 内径 80%；卡片 / 胶囊里文字宽度 ≤ 容器宽 90%。
 *  4 装饰线：SVG 线段 strokeWidth ≥ 3 必须圆头（strokeLinecap="round"）；亮色（白 / 亮金 / 亮冰）且 ≥ 3 的线必须带透明度（≤ .9）。 */
export const DUP_MAX = .4, DUP_MIN_LEN = 6, DUP_SEG = 3, LAYERS_MAX = 3, RING_H = .3, RING_W = .8, BOX_W = .9;
/** 环形容器（组件直接引用）：R 半径，stroke 环宽，font 环内主字字号 */
export const RINGS = {
  'MG19-RingGauge': {R: 130, stroke: 26, font: 56, chars: 3},   // 文案字（如「安全线」）
  'MG19-RingGauge#num': {R: 130, stroke: 26, font: 60, chars: 3}, // 默认百分比「38%」
  'S4-DataCard': {R: 112, stroke: 18, font: 40, chars: 3},
  'MG23-DonutSplit': {R: 150, stroke: 48, font: 64, chars: 3},
} as const;
export const ringInner = (r: {R: number; stroke: number}) => 2 * r.R - r.stroke;
const han = (t: string) => [...t].filter((c) => /[\u4e00-\u9fff]/.test(c)).join('');
export const hanLen = (t: string) => han(t).length;
/** 文字块和字幕的重合比：块里被「≥3 字的连续相同片段」覆盖的汉字数 / 块汉字数 */
export const dupRatio = (block: string, sub: string) => {
  const b = han(block), s = han(sub); if (!b.length) return 0;
  const cov = new Array(b.length).fill(false);
  for (let i = 0; i < b.length; i++) for (let j = b.length; j - i >= DUP_SEG; j--) if (s.includes(b.slice(i, j))) { for (let k = i; k < j; k++) cov[k] = true; break; }
  return cov.filter(Boolean).length / b.length;
};
/** 只查句子级文字块（≥6 汉字）；块内按分隔符（空格 · ， 、 ： → / |）切段，≤4 字的段是关键词（如「滨江板块」「容积率」），不计入重合 */
export const KEYWORD_SEG = 4;
const sentencePart = (t: string) => t.split(/[\s·，、：:→/|,，。]+/).filter((x) => hanLen(x) > KEYWORD_SEG).join('|');
export const dupBlocks = (blocks: string[], subs: string[]) => blocks.filter((t) => hanLen(t) >= DUP_MIN_LEN).map((t) => {
  const sp = sentencePart(t), n = hanLen(t); const r = sp ? Math.max(0, ...subs.map((s) => dupRatio(sp.replace(/\|/g, ''), s) * hanLen(sp) / n)) : 0; return {t, r};
}).filter((x) => x.r > DUP_MAX);
/** 文字层数：顶层每个带文字的参数算 1 层；xxTitle 与 xxs 成对算 1 层；英文装饰（en / enFront）和时序参数不算 */
const NOT_LAYER = new Set(['keyWord', 'back', 'src', 'kind', 'dir', 'land', 'cueCats', 'en', 'enFront', 'cueAt', 'cues', 'warn', 'fill', 'bar', 'nums', 'chipTone', 'plan', 'num']);
const hasText = (v: unknown): boolean => typeof v === 'string' ? v.trim() !== '' : Array.isArray(v) ? v.some(hasText) : !!v && typeof v === 'object' && Object.values(v).some(hasText);
export const textLayers = (p: Record<string, unknown> = {}) => {
  const keys = Object.keys(p).filter((k) => !NOT_LAYER.has(k) && hasText(p[k]));
  return keys.filter((k) => !(k.endsWith('Title') && keys.includes(k.replace(/Title$/, 's')))).length;
};
/** 卡片 / 胶囊容器：组件 → [取文字, 字号, 容器宽] */
type Fit = {get: (p: any) => string[]; size: (t: string) => number; width: number; what: string};
export const BOX_FITS: Record<string, Fit[]> = {
  'S8-Timeline3D': [{get: (p) => p.steps ?? [], size: () => 60, width: 460 - 48, what: '站点卡'}],
  'S1-ThreeFactors': [{get: (p) => (p.words ?? []).map((w: string[]) => w[0]), size: () => 92, width: 400 - 64, what: '竖卡大字'}],
  'S5-FlipCompare': [{get: (p) => [p.front?.big, p.back?.big].filter(Boolean), size: (t) => s5BigSize(t), width: 860 - 380 - 40, what: '翻转卡大字'}],
  'MG38-Checklist': [{get: (p) => (p.items ?? []).map((r: string[]) => r[0] + r[1]), size: () => 34, width: 700 - 160, what: '清单行'}],
  'MG42-VsSplit': [{get: (p) => p.titles ?? [], size: () => 44, width: 680, what: 'VS 卡标题'}],
  'MG33-QuoteCard': [{get: (p) => [(p.words ?? []).join('')], size: () => 86, width: 1200 - 120, what: '金句卡'}],
  'MG19-RingGauge': [{get: (p) => [p.line2, p.chip].filter(Boolean), size: () => 34, width: 800 - 424 - 30, what: '仪表卡右栏'}],
};
/** S5 翻转卡大字字号：数字 ≤3 位 150；汉字 ≥3 个降到 120（组件同用） */
export const s5BigSize = (t: string) => (hanLen(t) >= 3 ? 120 : [...t].length > 3 ? 110 : 150);
export const textWidth = (t: string, size: number) => [...t].reduce((w, c) => w + (/[\u4e00-\u9fff]/.test(c) ? size : c === ' ' ? size * .3 : size * .55), 0);
