/** v6.0.3 自动选位（老板 t192u：「把这个组件融入到模板里面去，做好规划，让它在适合的位置使用」）。纯数据 / 纯函数：编排器、plan:check、plan:neg、tools/plan_kwcards.mjs 共用。
 *
 * 一、关键词卡（MG43，规则 26）落在哪：按文案自动挑——句子里出现「具体可视的事物 / 地点 / 设施名词」（KW_NOUNS 通用触发词表 + 名词判定 isVisualNoun），
 *    词 ≤6 字且逐字在句中；频率：相邻两张卡间隔 ≥ AUTO.kw.gapSec 秒，全片最多 AUTO.kw.max 张（按时长 1 张 / 40–60s），不在片头前 AUTO.introSec 秒；
 *    不与清晰航拍窗 / 地图 / 结论卡同镜或相邻；不与标题放大同镜；进出两个衔接的运镜预设不同（pickMoves 之后复核）。
 *    素材每期现找：选中的词写进 kwcard_plan.json 草案（tools/plan_kwcards.mjs），找到并审核通过（kwMedia）才真正换组件；找不到 → 自动降级回原组件，不硬上。
 * 二、标题放大（S3-FocusZoom，规则 27）落在哪：小节开头（第一 / 第二 / 首先 / 其次 / 最后……）或结论引出（说到底 / 总之 / 所以……）的那一句，
 *    整句（去标点）≤ AUTO.title.maxChars 字作标题，重点词取这句的 kw（≤6 字、在句中）；最多 AUTO.title.max 处；同样避开清晰窗 / 地图 / 结论卡同镜或相邻、不在片头前 10 秒。
 * 三、样例词只放 DEMO_KEYWORDS（文档和单元测试用），选位只认通用词表，不认任何一期的词。 */

/** 通用触发词表：可视的具体事物 / 地点 / 设施（类别 → 权重 → 词）。长词优先；扩充时只加通用名词，不加某一期的句子 */
export const KW_NOUNS: {cat: string; w: number; words: string[]}[] = [
  {cat: '交通设施', w: 3, words: ['地铁站', '地铁', '轻轨', '高铁站', '高铁', '公交站', '机场', '高架', '码头', '火车站', '立交']},
  {cat: '教育医疗', w: 3, words: ['学校', '学区', '幼儿园', '小学', '中学', '大学', '医院', '三甲医院']},
  {cat: '商业配套', w: 3, words: ['商场', '商圈', '超市', '菜市场', '综合体', '步行街', '写字楼']},
  {cat: '城市区域', w: 3, words: ['核心板块', '核心区', '新城', '新区', '远郊', '郊区', '商务区', 'CBD', '老城区', '城中村', '开发区', '产业园', '滨江', '江景', '湖景']},
  {cat: '自然景观', w: 2, words: ['公园', '绿地', '湿地', '江边', '湖边', '海边', '山景']},
  {cat: '房屋类型', w: 2, words: ['二手房', '新房', '老破小', '现房', '期房', '别墅', '洋房', '公寓', '学区房', '小区', '楼盘', '样板间', '毛坯房', '精装房']},
  {cat: '建筑部件', w: 1, words: ['电梯', '阳台', '车位', '车库', '楼栋', '飘窗', '露台', '花园']},
];
/** 样例词（只给文档 / 单元测试；选位不读这张表） */
export const DEMO_KEYWORDS = ['地铁', '学校', '核心板块', '商场', '公园', '二手房'];
/** 抽象词黑名单：即使带「房 / 区」也不是可视名词 */
export const ABSTRACT_RE = /政策|行情|规则|判断|风险|周期|价差|价格|竞争力|预期|标尺|安全线|利率|负债|备用金|胆量|眼光|库存|抛压|折扣|成本|回报/;
export const OPENER_RE = /^(第[一二三四五六七八九十]+|首先|其次|再次|最后|另外)[，,、：: ]/;
export const CONCLUDE_RE = /^(说到底|总之|总的来说|所以|归根结底|一句话)[，,、：: ]?/;
export const AUTO = {
  introSec: 10,
  kw: {gapSec: 40, perSec: 50, max: 3, min: 1},
  title: {max: 2, maxChars: 14, keyMax: 6},
};
const plain = (t: string) => t.replace(/[\s，。、！？；：“”‘’（）《》,.!?;:"'()]/g, '');
const NOUN_LIST = KW_NOUNS.flatMap((c) => c.words.map((w) => ({w, cat: c.cat, wt: c.w}))).sort((a, b) => b.w.length - a.w.length);
/** 名词判定：在通用词表里、≤6 字、不含抽象词 */
export const isVisualNoun = (w: string) => [...w].length <= 6 && !ABSTRACT_RE.test(w) && NOUN_LIST.some((n) => n.w === w);
/** 句中出现的可视名词（长词优先，不重叠） */
export const nounsIn = (text: string) => {
  const t = plain(text), out: {w: string; cat: string; wt: number; at: number}[] = [], used: boolean[] = [];
  for (const n of NOUN_LIST) { let i = t.indexOf(n.w); while (i >= 0) { const span = [...Array(n.w.length).keys()].map((k) => i + k);
    if (!span.some((k) => used[k])) { span.forEach((k) => (used[k] = true)); out.push({...n, at: i}); } i = t.indexOf(n.w, i + 1); } }
  return out.filter((n) => isVisualNoun(n.w)).sort((a, b) => a.at - b.at);
};
/** 标题候选：小节开头 / 结论引出句，整句去标点 ≤ maxChars，重点词 = 这句 kw 里第一个在句中的 ≤6 字词 */
export const titleOf = (line: {text: string; kw?: string[]}) => {
  if (!OPENER_RE.test(line.text) && !CONCLUDE_RE.test(line.text)) return null;
  const title = line.text.replace(/[，,、：:；;。！？!?]/g, ' ').replace(/\s+/g, ' ').trim(), n = [...plain(title)].length;
  if (n > AUTO.title.maxChars || n < 4) return null;
  const key = (line.kw ?? []).find((k) => [...k].length <= AUTO.title.keyMax && plain(title).includes(k));
  return key ? {title, key, kind: OPENER_RE.test(line.text) ? 'opener' as const : 'conclude' as const} : null;
};
export type AutoPick = {kind: 'kw' | 'title'; shot: number; line: number; text: string; word: string; status: 'applied' | 'fallback' | 'skipped'; why: string; score?: number};
export type AutoIn = {lines: {from: number; to: number; text: string; kw?: string[]}[]; groups: number[][]; st: number[]; total: number;
  /** 不能用的镜：地图 / 结论卡 / 片尾（这些镜本身和左右各一镜都不放） */ block: number[]; /** 清晰航拍窗所在镜 */ clear: number[]; kwMedia?: Record<string, {src: string}>};
/** 自动选位：先标题放大（只认小节开头 / 结论引出句，位置最少）再关键词卡（不与标题放大同镜）；返回每个候选的结果（applied / fallback 降级 / skipped 原因） */
export const planAuto = (a: AutoIn) => {
  const n = a.groups.length, near = new Set<number>(), picks: AutoPick[] = [], usedShot = new Set<number>();
  for (const b of [...a.block, ...a.clear]) for (const d of [-1, 0, 1]) near.add(b + d);
  const early = (i: number) => a.st[i] < AUTO.introSec * 30;
  // 1 标题放大
  let nt = 0;
  for (let i = 1; i < n; i++) { const k = a.groups[i][0], t = titleOf(a.lines[k]); if (!t) continue;
    const why = early(i) ? `在片头前 ${AUTO.introSec}s` : near.has(i) ? '与清晰航拍窗 / 地图 / 结论卡同镜或相邻' : nt >= AUTO.title.max ? `全片已有 ${AUTO.title.max} 处` : '';
    if (!why) { nt++; usedShot.add(i); }
    picks.push({kind: 'title', shot: i, line: k, text: a.lines[k].text, word: t.key, status: why ? 'skipped' : 'applied', why: why || `${t.kind === 'opener' ? '小节开头' : '结论引出'}：标题「${t.title}」`}); }
  // 2 关键词卡
  const cands: AutoPick[] = [];
  for (let i = 1; i < n; i++) for (const k of a.groups[i]) for (const nn of nounsIn(a.lines[k].text)) {
    const why = early(i) ? `在片头前 ${AUTO.introSec}s` : near.has(i) ? '与清晰航拍窗 / 地图 / 结论卡同镜或相邻' : usedShot.has(i) ? '这一镜已放标题放大' : '';
    cands.push({kind: 'kw', shot: i, line: k, text: a.lines[k].text, word: nn.w, status: why ? 'skipped' : 'applied', why, score: nn.wt + ([...nn.w].length >= 3 ? 1 : 0) + (a.lines[k].kw?.includes(nn.w) ? 1 : 0) - (k !== a.groups[i][0] ? .5 : 0)});
  }
  const maxKw = Math.max(AUTO.kw.min, Math.min(AUTO.kw.max, Math.round(a.total / 30 / AUTO.kw.perSec)));
  const taken: AutoPick[] = [], kwShot = new Set<number>();
  for (const c of cands.filter((c) => c.status === 'applied').sort((x, y) => (y.score ?? 0) - (x.score ?? 0) || x.shot - y.shot)) {
    if (kwShot.has(c.shot)) { picks.push({...c, status: 'skipped', why: '同镜已有更合适的词'}); continue; }
    const f = a.lines[c.line].from;
    if (taken.some((t) => Math.abs(a.lines[t.line].from - f) < AUTO.kw.gapSec * 30)) { picks.push({...c, status: 'skipped', why: `离上一张关键词卡 < ${AUTO.kw.gapSec}s`}); continue; }
    if (taken.length >= maxKw) { picks.push({...c, status: 'skipped', why: `全片已有 ${maxKw} 张`}); continue; }
    if (!a.kwMedia?.[c.word]) { picks.push({...c, status: 'fallback', why: '还没有过审素材（kwcards.json）→ 降级回原组件'}); continue; }
    taken.push(c); kwShot.add(c.shot); picks.push({...c, why: `素材 ${a.kwMedia[c.word].src}`});
  }
  picks.push(...cands.filter((c) => c.status === 'skipped'));
  return picks;
};
