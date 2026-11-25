#!/usr/bin/env node
// 重点词建议（v6.0.1）：读 work/ep/<期名>/subs.json，按 src/plan/subkeys.ts 的 KW_PRIORITY / 词典给每句出 1–2 个重点词初稿。
// 用法：node --no-warnings tools/sub_kw.mjs work/ep/<期名> [--write]
//   不加 --write：只打印建议和不合规原因；AI 必须逐句核对（判断词 > 核心名词 > 带单位数字 > 关键动词），改好后写进 fix.json 的 kw，再跑 tools/ep_subs.py。
//   加 --write：把建议写成 fix.json 的 kw（已有 kw 的句子不覆盖），写完仍要人工核对。
import fs from 'node:fs';
import {autoKw, kwProblems, subText} from '../src/plan/subkeys.ts';
const dir = process.argv[2], write = process.argv.includes('--write');
if (!dir || !fs.existsSync(`${dir}/subs.json`)) { console.error('用法：node --no-warnings tools/sub_kw.mjs work/ep/<期名> [--write]（先跑 tools/ep_subs.py）'); process.exit(1); }
const {lines} = JSON.parse(fs.readFileSync(`${dir}/subs.json`, 'utf8'));
const fixP = `${dir}/fix.json`, fix = fs.existsSync(fixP) ? JSON.parse(fs.readFileSync(fixP, 'utf8')) : null, old = fix?.kw ?? [];
const kw = lines.map((l, i) => (old[i]?.length ? old[i] : autoKw(l.text)));
lines.forEach((l, i) => { const p = kwProblems(l.text, kw[i]); console.log(`${String(i + 1).padStart(2)} ${p.length ? '✗' : '✓'} ${subText(l.text)}  →  [${kw[i].join(' / ')}]${p.length ? '  ' + p.join('；') : ''}${old[i]?.length ? '（已有）' : ''}`); });
if (write && fix) { fix.kw = kw; fs.writeFileSync(fixP, JSON.stringify(fix, null, 1)); console.log(`→ 已写入 ${fixP} 的 kw，逐句核对后再跑 python3 tools/ep_subs.py ${dir}`); }
