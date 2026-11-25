/** v6.0.2「从文案里取」的通用规则（任何房产文案都适用，模板里不写任何一期的具体内容）：
 *  ① 开头钩子 hook：首屏大字，从本期文案里摘最痛的一句片段 / 带单位的数字 / 问句；
 *  ② MG 标签：禁止占位词（因素一 / 要点一 / Item 1 / 选项A…），标签必须是从本段文案里来的 2–6 字短词；
 *  ③ 结尾软收尾卡 outro：预告 / 悬念 / 一句话回顾，从文案里取，严禁直接引导关注点赞（违规风险）。
 *  纯数据 + 纯函数：组件、编排器、plan-check 共用。 */
import {phraseTexts, readLen, subText} from './subkeys.ts';

const han = (t: string) => [...t].filter((c) => /[\u4e00-\u9fff]/.test(c));
const flat = (t: string) => subText(t).replace(/\s/g, '');

/* ---------------- ① 开头钩子 ---------------- */
/** 首屏钩子时间表（片头帧）：0 帧就在，slam 帧大字砸下（hit 音效峰值对齐这一帧），out 帧开始飞过镜头，out+outLen 帧完全离开，标题随后落字 */
export const HOOK = {slam: 3, out: 34, outLen: 10, minLen: 4, maxLen: 12, size: 132} as const;
export const hookEnd = () => HOOK.out + HOOK.outLen;
/** 优先级 1：冲突 / 损失 / 判断（最痛的点）。可扩充，但只放通用房产词，不放某一期的内容 */
export const HOOK_CONFLICT = ['误判', '踩坑', '避坑', '坑', '亏', '赔', '套牢', '被套', '陷阱', '风险', '后悔', '白花', '多花', '多还', '多付', '太贵', '贵了', '骗', '别', '不要', '千万', '警惕', '小心', '避开',
  '还差', '缺口', '超了', '超出', '吃力', '承压', '落后', '下跌', '跌了', '降价', '砸手里', '卖不掉', '难卖', '贬值', '缩水', '代价', '损失', '错过', '不够', '不值', '偏高', '过时', '挡光', '西晒', '噪音'];
const NUM_UNIT_RE = /\d[\d,.]*\s?(?:万|元|%|层|年|分钟|公里|㎡|平|米|小时|期|套|成|倍|个月|天)/;
const QUESTION_RE = /[吗呢]$|怎么|为什么|为何|多少|哪|能不能|要不要|值不值|该不该|[？?]/;
/** 钩子档位：1 冲突 / 损失 / 判断 > 2 带单位数字 > 3 问句 > 9 都不是（不能当钩子） */
export const hookTier = (t: string, raw = t) => HOOK_CONFLICT.some((w) => t.includes(w)) ? 1 : NUM_UNIT_RE.test(t) ? 2 : QUESTION_RE.test(raw) ? 3 : 9;
/** 和同屏字幕的重合：去空格后、≥3 字连续相同片段覆盖钩子的比例 */
export const dupWith = (a: string, b: string) => {
  const x = [...a.replace(/\s/g, '')], y = b.replace(/\s/g, ''); if (!x.length) return 0;
  const cov = new Array(x.length).fill(false);
  for (let i = 0; i < x.length; i++) for (let j = x.length; j - i >= 3; j--) if (y.includes(x.slice(i, j).join(''))) { for (let k = i; k < j; k++) cov[k] = true; break; }
  return cov.filter(Boolean).length / x.length;
};
export const HOOK_DUP_MAX = .4;
/** 候选：每句按标点切成短语（再试整句），长度 4–12（阅读字数），跳过首屏时同屏的字幕句 */
export const hookCandidates = (lines: string[], onScreen: number[]) => {
  const out: {text: string; line: number; tier: number}[] = [];
  lines.forEach((l, i) => {
    if (onScreen.includes(i)) return;
    const raw = l.split(/(?<=[，：？！；。,:;!?])/);
    const ph = phraseTexts(l).map((t, k) => ({t, r: raw[k] ?? t}));
    for (const {t, r} of [...ph, {t: subText(l), r: l}]) {
      const n = readLen(t); if (n < HOOK.minLen || n > HOOK.maxLen) continue;
      if (onScreen.some((k) => dupWith(t, lines[k]) > HOOK_DUP_MAX)) continue;
      if (!out.some((o) => o.text === t)) out.push({text: t, line: i, tier: hookTier(t, r)});
    }
  });
  return out.filter((o) => o.tier < 9).sort((a, b) => a.tier - b.tier || a.line - b.line);
};
/** 自动取钩子：最高档里最靠前的一条（AI 可以在同一档里换更痛的一条，但不能降档，除非写 hookWhy） */
export const pickHook = (lines: string[], onScreen: number[]) => hookCandidates(lines, onScreen)[0];

/* ---------------- ② MG 标签 ---------------- */
/** 占位标签（组件默认数据、示例、本期参数里都不允许） */
export const PLACEHOLDER_RE = [
  /因素\s*[一二三四五六七八九十\d]/, /要点\s*[一二三四五六七八九十\d]/, /第\s*[一二三四五六七八九十\d]+\s*[点项条个]/, /[项条点][一二三四五六七八九十]$/, /选项\s*[A-Za-z\d一二三]/, /方案\s*[A-Za-z\d一二三]$/,
  /标签\s*[一二三\d]/, /标题\s*[一二三\d]/, /示例文字|占位|待填|TODO|^XXX$|^xxx$/, /\bItem\s*\d/i, /\bOption\s*[A-Z\d]\b/i, /\bFactor\s+(?:One|Two|Three|Four|Five|\d)\b/i, /\bPoint\s*\d/i, /\bLabel\s*\d/i, /\bStep\s*[A-Z]\b/i,
];
/** 只判「标签形态」的短文字（≤10 字）：整句台词里的「第三个…」是口播，不是占位标签 */
export const isPlaceholder = (t: string) => { const x = t.trim(); return [...x].length <= 10 && PLACEHOLDER_RE.some((r) => r.test(x)); };
/** 标签 = 画面上的短词：按空格 / · / 、 切开后每段 2–6 个汉字 */
export const LABEL = {min: 2, max: 6, derive: .6} as const;
export const labelTokens = (t: string) => t.split(/[\s·・、/|]+/).map((x) => han(x).join('')).filter(Boolean);
/** 「从文案来的」：标签里 ≥60% 的字出现在本段文案里，或标签（或其中的词）登记在本期近义词表 syn（键 = 画面词，值 = 文案原词，原词必须在本段文案里） */
export const derived = (token: string, scope: string, syn: Record<string, string> = {}) => {
  const s = new Set(han(scope)), cs = han(token); if (!cs.length) return true;
  if (cs.filter((c) => s.has(c)).length / cs.length >= LABEL.derive) return true;
  return Object.entries(syn).some(([k, v]) => token.includes(k) && flat(scope).includes(v));
};

/* ---------------- ③ 结尾软收尾卡 ---------------- */
/** 直接引导关注 / 互动 / 导流的词（违规风险），收尾卡、钩子、MG 文字、口号里一律禁止 */
export const CTA_RE = /关注|点赞|收藏|转发|分享给|三连|一键三连|点个|记得点|记得关|私信|加微|加V|加v|微信|vx|VX|评论区|留言|订阅|主页|粉丝|双击|小黄车|下单|扫码|进群|加群|链接|关注我|\bfollow\b|\blike\b|\bsubscribe\b/i;
export const OUTRO = {min: 60, max: 90, def: 75, minLen: 4, maxLen: 16, kinds: ['teaser', 'suspense', 'recap'] as const, fade: 15} as const;
export type OutroKind = typeof OUTRO.kinds[number];
export type Outro = {kind: OutroKind; text: string; why?: string};
export const OUTRO_EN: Record<OutroKind, string> = {teaser: 'NEXT', suspense: 'ONE MORE THING', recap: 'IN ONE LINE'};
/** 收尾署名句（我是… / 下期见），不当收尾卡内容 */
export const SIGNOFF_RE = /我是|下期见|下次见|再见|拜拜/;
/** 自动取收尾句（回顾）：从后往前找第一句不是署名的台词，取它最后一个 4–16 字、没有引导词的短语（太短就用整句）；
 *  文案里明说了下期话题（下期 / 下一期 + 话题）时，AI 可改成 teaser，但文字仍须从文案里来 */
export const pickOutro = (lines: string[]): Outro | undefined => {
  const ok = (t: string) => readLen(t) >= OUTRO.minLen && readLen(t) <= OUTRO.maxLen && !CTA_RE.test(t) && !SIGNOFF_RE.test(t);
  for (let i = lines.length - 1; i >= 0; i--) {
    if (SIGNOFF_RE.test(lines[i])) continue;
    const c = [...phraseTexts(lines[i]).filter(ok)].pop() ?? (ok(subText(lines[i])) ? subText(lines[i]) : undefined);
    if (c) return {kind: 'recap', text: c};
  }
  return undefined;
};
