/** 字幕规则（v6.0.1）：纯数据 + 纯函数，字幕组件、编排器、plan-check 共用。
 *  ① 整句直出：SUB_REVEAL = 'line'，每句在起点帧整行一次性出现，不按字 / 短语 / 台词节奏逐个出现（老板 t182u）。
 *  ② 每句都有重点词：每句 1–2 个 kw（字幕数据 kw 字段），金色渐变 + 下划光，和原来的数字高亮同一套样式（老板 t182u）。
 *  ③ 无标点：段内标点换成空格，句末标点去掉（v3.1）。 */

/** 字幕出现方式：只能是 'line'（整句直出）。plan:check 第 14 项检查这个值和 Subs 组件源码。 */
export const SUB_REVEAL = 'line' as const;

/** 重点词规则（plan:check 第 14 项强制） */
export const KW_RULE = {
  min: 1,          // 每句至少 1 个
  max: 2,          // 每句最多 2 个；显示 ≤8 字的短句只标 1 个
  shortLine: 8,
  minLen: 2,       // 单个重点词 2–6 字（纯数字 / 数字+单位可以 ≥2 位，如「年份 + 年」）
  maxLen: 6,
  maxRatio: .4,
  shortMin: 3,     // 很短的句子：40% 不足 3 字时，允许 1 个 ≤3 字（阅读字数）的重点词    // 重点词总字数 ≤ 本句显示字数（去空格）× 40%；字数按阅读量算：一串数字算 1.5 字（同字幕读速口径），如「320 万」= 2.5
};

/** 选词优先级（AI 每期按这个顺序选，不得自由发挥）：
 *  1 判断词 / 结论词（这句话的态度：误判、落后、承压、主力、价差、偏高、安全线…）
 *  2 核心名词（这句话讲的对象：新房、二手房、板块、租金、首付、月供…）
 *  3 带单位的数字（示例：某年份 + 年、30 万、38%）——有数字且是本句重点时优先于名词
 *  4 关键动词（示例：算清、对比、降价…）
 *  不标：虚词、代词、连接词（但是、所以、如果、这个、我们）、整句、和画面 MG 大标题完全相同的词以外的修饰语。 */
export const KW_PRIORITY = ['判断词 / 结论词', '核心名词', '带单位的数字', '关键动词'] as const;

/** 词典：只给 autoKw（建议器）用；最终以字幕数据里的 kw 为准 */
export const JUDGE_WORDS = ['误判', '落后', '承压', '主力', '价差', '偏高', '偏低', '安全线', '避坑', '值得买', '不值', '风险', '关键', '核心', '重点', '机会', '陷阱', '分化', '回暖', '下跌', '上涨',
  '降价', '涨价', '便宜', '划算', '踩坑', '底线', '上限', '红线', '标尺', '普涨', '过时', '备用金', '稳妥', '理性', '清醒', '谨慎',
  '最合适', '可以买', '最平衡', '更重', '优点', '缺点', '亮点', '差别', '照不到', '少还', '还差', '全覆盖', '打开', '能买'];
export const KEYWORDS = ['首付', '月供', '贷款', '利率', '公积金', '组合贷', '得房率', '套内', '公摊', '楼间距', '采光', '通风', '南北通透', '景观', '视野', '梯户比',
  '嫌恶设施', '高架', '垃圾站', '高压线', '学区', '对口', '划片', '地铁', '通勤', '容积率', '绿化率', '车位比', '产权', '动线', '朝向', '总价', '单价', '租售比', '物业',
  '中高区', '无遮挡', '楼层', '交易流程', '日照', '新房', '二手房', '板块', '租金', '房价', '政策', '库存', '现房', '期房', '楼龄', '层高', '隔音', '房东', '成交',
  '抛压', '产业', '人口', '负债', '持有成本', '租金回报', '周期', '小区', '配套', '户型', '公司', '实景', '价格', '生活圈', '临街', '税费',
  '学校', '医院', '商场', '交通', '预算', '签约', '同价位', '信息', '楼盘', '开发商', '库存房', '尾盘', '新盘', '二手', '学区房', '地段'];
/** 示例数据（仅内置样片 A/B / 组件演示文案用，不代表任何一期口播；新一期不要往这里加本期原句） */
export const DEMO_KEYWORDS = ['一线江景', '圆心', '买房六步', '天平', '十几万', '同一栋楼', '两公里', '六关', '四套', '翻开'];
export const VERB_WORDS = ['算清', '看清', '降价', '打折', '清仓', '消化', '对比', '先看', '先算', '避开'];
const NUM = '\\d[\\d,.:]*\\s*(?:万|元|%|层|年|分钟|公里|㎡|米|小时|期)?';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export type Seg = {t: string; key: boolean};
/** 字幕标点规则（v3.1）：段内标点换成空格，句末标点直接去掉。数字里的小数点 / 千分位（3.6、9,566）不算标点；比例冒号算标点，文案里改写成文字。 */
const PUNCT_RE = /[，。：？！；、·…—–“”"‘’「」『』《》〈〉（）()【】［］\[\]／\/~～|:;!?]|(?<!\d)[.,]|[.,](?!\d)/g;
export const cleanPunct = (t: string) => t.replace(PUNCT_RE, ' ').replace(/\s+/g, ' ').trim();
/** 按逗号 / 冒号 / 问号切成短语（只决定段间空格，不决定出现时间），去标点 */
export const phraseTexts = (text: string) => text.split(/(?<=[，：？！；。])|(?<=[,:;!?])(?!\d)/).map(cleanPunct).filter(Boolean);
/** 实际显示的整行文字（段间一个空格） */
export const subText = (text: string) => phraseTexts(text).join(' ');
/** 阅读字数：去空格，一串数字（含小数点 / 千分位 / %）算 1.5 字 */
export const readLen = (t: string) => { const nums = t.match(/\d[\d,.%]*/g) ?? []; return [...t.replace(/\d[\d,.%]*/g, '').replace(/\s/g, '')].length + nums.length * 1.5; };
/** 显示字数（去空格，按阅读字数） */
export const dispLen = (text: string) => readLen(subText(text));
/** 本句重点词字数上限 */
export const kwBudget = (n: number) => Math.max(n * KW_RULE.maxRatio, KW_RULE.shortMin);
/** 数字 + 单位之间允许一个空格（字幕原样显示「320 万」） */
const NUM_UNIT = /^\d[\d,.%]*\s?(?:万|元|%|层|年|分钟|公里|㎡|米|小时|期|套|成|天|个月)?$/;
/** 显示文本里不允许出现的标点（数字内部的 . , : 除外；% 是单位不算） */
export const hasPunct = (t: string) => /[\p{P}]/u.test(t.replace(/(?<=\d)[.,](?=\d)/g, '').replace(/%/g, ''));

/** 重点词建议器（tools/sub_kw.mjs 用来给 AI 出初稿；AI 必须逐句核对后写进 kw）：按优先级取 1–2 个、不重叠、守 40% */
export const autoKw = (text: string): string[] => {
  const ph = phraseTexts(text), n = dispLen(text), out: {t: string; at: number}[] = [];
  const lim = n <= KW_RULE.shortLine ? 1 : KW_RULE.max;
  const tiers = [JUDGE_WORDS, null, [...KEYWORDS, ...DEMO_KEYWORDS], VERB_WORDS];
  const taken = (p: number, a: number, b: number) => out.some((o) => o.at >= 0 && Math.floor(o.at / 1000) === p && !(b <= o.at % 1000 || a >= o.at % 1000 + [...o.t].length));
  const used = () => out.reduce((s, o) => s + readLen(o.t), 0);
  for (const tier of tiers) {
    const re = tier ? new RegExp([...tier].sort((a, b) => b.length - a.length).map(esc).join('|'), 'g') : new RegExp(NUM, 'g');
    ph.forEach((p, pi) => { for (const m of p.matchAll(re)) {
      const t = m[0].trim(), a = [...p.slice(0, m.index)].length, l = readLen(t);
      if (out.length >= lim || (l < KW_RULE.minLen && tier) || (l > KW_RULE.maxLen && tier) || out.some((o) => o.t === t) || taken(pi, a, a + l) || used() + l > kwBudget(n) || out.some((o) => o.t.includes(t) || t.includes(o.t))) continue;
      out.push({t, at: pi * 1000 + a});
    } });
  }
  return out.sort((a, b) => a.at - b.at).map((o) => o.t);
};

/** 一句的重点词：字幕数据里的 kw 优先；没有 kw 的（只限组件示例分镜）用建议器兜底 */
export const kwOf = (line: {text: string; kw?: string[]}) => line.kw ?? autoKw(line.text);

/** 切成短语 → 每个短语再按重点词切成普通段 / 重点段（长词优先、同一处只标一次） */
export const lineSegs = (text: string, kw: string[]): Seg[][] => {
  const ks = [...new Set(kw)].filter(Boolean).sort((a, b) => [...b].length - [...a].length);
  const re = ks.length ? new RegExp(`(${ks.map(esc).join('|')})`) : null, done = new Set<string>();
  return phraseTexts(text).map((p) => {
    if (!re) return [{t: p, key: false}];
    const segs: Seg[] = [];
    for (const t of p.split(re).filter(Boolean)) { const key = ks.includes(t) && !done.has(t); if (key) done.add(t); segs.push({t, key}); }
    return segs;
  });
};

/** 重点词检查：返回问题列表（空 = 合格） */
export const kwProblems = (text: string, kw: string[] | undefined): string[] => {
  const errs: string[] = [];
  if (!kw || kw.length < KW_RULE.min) return ['没有重点词（kw 为空）'];
  const n = dispLen(text), ph = phraseTexts(text), lim = n <= KW_RULE.shortLine ? 1 : KW_RULE.max;
  if (kw.length > lim) errs.push(`重点词 ${kw.length} 个（>${lim}${n <= KW_RULE.shortLine ? '，≤8 字短句只标 1 个' : ''}）`);
  let tot = 0;
  for (const k of kw) {
    const l = readLen(k); tot += l;
    if ((/\s/.test(k) && !NUM_UNIT.test(k)) || hasPunct(k)) errs.push(`重点词「${k}」带空格或标点`);
    if (!ph.some((p) => p.includes(k))) errs.push(`重点词「${k}」没在本句显示文字里出现（不能跨空格）`);
    if (l < KW_RULE.minLen && !NUM_UNIT.test(k)) errs.push(`重点词「${k}」只有 ${l} 字（<${KW_RULE.minLen}）`);
    if (l > KW_RULE.maxLen && !NUM_UNIT.test(k)) errs.push(`重点词「${k}」${l} 字（>${KW_RULE.maxLen}，标重点不是标整句）`);
  }
  for (const a of kw) for (const b of kw) if (a !== b && a.includes(b)) errs.push(`重点词「${b}」包含在「${a}」里，重复`);
  if (tot > kwBudget(n)) errs.push(`重点词共 ${tot} 字，超过本句 ${n} 字的 ${KW_RULE.maxRatio * 100}%（短句下限 ${KW_RULE.shortMin} 字）`);
  return errs;
};
