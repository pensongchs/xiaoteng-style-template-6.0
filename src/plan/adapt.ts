/** 文案适配登记表（t174u）：口播期用到的每个组件都要登记「不传适配参数时会不会露出模板示例数字」。
 *  plan:check 8c 用它查：① 组件不能露出示例数字（没登记的组件一律报错，先登记再用）；② 组件显示的每个数字都必须在本镜台词里出现（无数字文案不显示数字）。
 *  序号（1/4、STEP 01 这类编号）由组件自己生成，不算数据数字。 */
type P = Record<string, unknown> | undefined;
export const SHOWS_DEMO_NUMS: Record<string, (p: P) => boolean> = {
  'MG38-Checklist': (p) => !p?.items,
  'S8-Timeline3D': () => false,
  'MG31-HighlightStrike': () => false,
  'MG42-VsSplit': (p) => !p?.rows,
  'MG15-FoldOpen': () => false,
  'S5-FlipCompare': (p) => !p?.front || !p?.back,
  'MG40-DecisionTree': (p) => !p?.texts,
  'MG27-DistrictHighlight': (p) => !p?.hiLabel,
  'S10-Converge': (p) => p?.num !== null,
  'MG39-ProsConsScale': () => false,
  'S1-ThreeFactors': () => false,
  'PE22-RentSaleRatio': (p) => !p?.head,
  'MG19-RingGauge': (p) => !p?.center,
  'MG33-QuoteCard': () => false,
  'MG43-MediaToCard': () => false,
  'S3-FocusZoom': (p) => !p?.title,  // 规则 27：不传 title 时显示示例句  // 规则 26：只显示 word（本期原词），不传时显示占位「关键词」，无数字
};
/** 不显示在画面上的参数键（布局/时序），不参与数字检查 */
const SKIP = new Set(['back', 'src', 'kind', 'dir', 'land', 'cueCats', 'cueAt', 'cues', 'warn', 'fill', 'bar', 'nums', 'chipTone', 'plan']);
/** 收集组件会显示的文字（递归取字符串） */
export const shownTexts = (p: unknown, key = ''): string[] => {
  if (SKIP.has(key)) return [];
  if (typeof p === 'string') return [p];
  if (Array.isArray(p)) return p.flatMap((x) => (typeof x === 'number' ? [] : shownTexts(x)));
  if (p && typeof p === 'object') return Object.entries(p).flatMap(([k, v]) => shownTexts(v, k));
  return [];
};
const CN_NUM: Record<string, string> = {'零': '0', '一': '1', '二': '2', '两': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9', '十': '10'};
/** 数字 token（阿拉伯数字；台词里的中文数字也算出现过） */
export const numsIn = (t: string) => t.match(/\d+(?:[.,]\d+)*/g) ?? [];
export const numsSaid = (t: string) => new Set([...numsIn(t), ...[...t].map((c) => CN_NUM[c]).filter(Boolean)]);
