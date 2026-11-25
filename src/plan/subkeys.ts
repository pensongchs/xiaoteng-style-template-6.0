/** 字幕关键词（金色）：数字+单位，以及买房关键词。纯数据，组件和编排检查共用。 */
export const KEYWORDS = ['首付', '月供', '贷款', '利率', '公积金', '组合贷', '得房率', '套内', '公摊', '楼间距', '采光', '通风', '南北通透', '景观', '视野', '梯户比',
  '嫌恶设施', '高架', '垃圾站', '高压线', '学区', '对口', '划片', '地铁', '通勤', '容积率', '绿化率', '车位比', '产权', '动线', '朝向', '总价', '单价', '租售比', '物业',
  '中高区', '无遮挡', '安全线', '避坑', '楼层', '交易流程', '值得买', '一线江景', '日照'];
const NUM = '\\d[\\d,.:]*\\s*(?:万|元|%|层|年|分钟|公里|㎡|米|小时|期)?';
export const KEY_RE = new RegExp(`(${NUM}|${[...KEYWORDS].sort((a, b) => b.length - a.length).join('|')})`, 'g');
export type Seg = {t: string; key: boolean};
/** 字幕标点规则（v3.1）：按逗号/冒号/问号等切段的节奏保留，但显示文本里不出现标点——
 *  段内标点换成空格，段与段之间由 Subs 留一个空格宽的间隔，句末标点直接去掉。数字里的小数点/千分位（3.6、9,566）不算标点；比例冒号算标点，文案里改写成文字。 */
const PUNCT_RE = /[，。：？！；、·…—–“”"‘’「」『』《》〈〉（）()【】［］\[\]／\/~～|:;!?]|(?<!\d)[.,]|[.,](?!\d)/g;
export const cleanPunct = (t: string) => t.replace(PUNCT_RE, ' ').replace(/\s+/g, ' ').trim();
/** 切成短语（按逗号/冒号/问号节奏），去标点后每个短语再切成普通段和关键词段 */
export const phrases = (text: string): Seg[][] => {
  const parts = text.split(/(?<=[，：？！；。])|(?<=[,:;!?])(?!\d)/).map(cleanPunct).filter(Boolean);
  return parts.map((p) => p.split(KEY_RE).filter(Boolean).map((t) => ({t, key: new RegExp(`^(${KEY_RE.source})$`).test(t)})));
};
/** 实际显示的整行文字（段间一个空格），给检查用 */
export const subText = (text: string) => phrases(text).map((p) => p.map((s) => s.t).join('')).join(' ');
/** 显示文本里不允许出现的标点（数字内部的 . , : 除外；% 是单位不算） */
export const hasPunct = (t: string) => /[\p{P}]/u.test(t.replace(/(?<=\d)[.,](?=\d)/g, '').replace(/%/g, ''));
/** 节奏：每个短语按字数占时（约 7 字/秒），短语依次出现 */
export const phraseStarts = (text: string, len: number) => {
  const ph = phrases(text), n = ph.map((p) => p.reduce((a, s) => a + [...s.t].length, 0)), tot = n.reduce((a, b) => a + b, 0);
  const span = Math.min(len * .55, tot * 4.3);
  let acc = 0; return n.map((c) => { const s = Math.round((acc / tot) * span); acc += c; return s; });
};
