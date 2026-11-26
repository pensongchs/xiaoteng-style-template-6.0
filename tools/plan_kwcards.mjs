#!/usr/bin/env node
/**
 * v6.0.3 t192u：按自动选位生成本期关键词卡素材草案 work/ep/<期名>/kwcard_plan.json（保留已填好的 picks）。
 * 用法：node --no-warnings tools/plan_kwcards.mjs <期名>
 *   列出自动选位挑中的词（applied = 已有过审素材在用；fallback = 还没素材，现在是降级回原组件），每个给搜索词建议；
 *   AI 按 candidates 去 Pexels 找素材（视频或照片，必须看全分辨率原片），把 {word, provider, id, type, 审核标记} 填进 picks，
 *   再跑 tools/fetch_kwcard.mjs <期名> → 生成 kwmedia.ts → 重新编排后这些词才真正换成关键词卡。找不到合格素材就不填，保持降级。
 */
import fs from 'node:fs';
import {EPISODES} from '../src/plan/episodes.ts';
import {epKey} from '../src/plan/bgmap.ts';
import {KWCARD} from '../src/plan/kwcard.ts';
import {KW_NOUNS} from '../src/plan/autoplace.ts';

const [ep] = process.argv.slice(2);
const fm = EPISODES.find((e) => epKey(e.name) === ep);
if (!fm) { console.error(`没找到口播期 ${ep}（${EPISODES.map((e) => epKey(e.name)).join(' / ')}）`); process.exit(1); }
const catOf = (w) => KW_NOUNS.find((c) => c.words.includes(w))?.cat ?? '';
const EN = {交通设施: 'subway station China', 教育医疗: 'school campus China aerial', 商业配套: 'shopping mall China aerial', 城市区域: 'China city district aerial', 自然景观: 'city park China aerial', 房屋类型: 'residential buildings China aerial', 建筑部件: 'apartment building China'};
const P = `work/ep/${ep}/kwcard_plan.json`, old = fs.existsSync(P) ? JSON.parse(fs.readFileSync(P, 'utf8')) : {};
const cands = (fm.auto ?? []).filter((p) => p.kind === 'kw' && p.status !== 'skipped').map((p) => ({word: p.word, shot: p.shot, line: p.line, text: p.text, status: p.status, why: p.why,
  queries: [`${p.word} 航拍`, `pexels ${EN[catOf(p.word)] ?? 'China city aerial'}`], rule: '无任何文字 / 外国人 / 人民币 / 国徽国旗 / 宗教建筑；看全分辨率原片后填审核标记'}));
const out = {note: '自动选位草案（tools/plan_kwcards.mjs 生成）：candidates 是选中的词；picks 由 AI 找到并审核素材后填写，然后跑 tools/fetch_kwcard.mjs', flags: KWCARD.flags, candidates: cands, picks: old.picks ?? {}};
fs.mkdirSync(`work/ep/${ep}`, {recursive: true}); fs.writeFileSync(P, JSON.stringify(out, null, 2));
console.log(`✓ ${P}：${cands.map((c) => `${c.word}（第 ${c.shot} 镜 · ${c.status}）`).join('、') || '没有选中的词'}`);
