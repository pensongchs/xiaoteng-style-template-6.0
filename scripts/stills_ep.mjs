// 口播期关键帧预览（不出整片）：每句台词 1 张（取该句 75% 处（台词说到后段，随台词点亮的元素已出现），避开转场窗口）。
// 用法：node scripts/stills_ep.mjs <期名，如 口播_<任务编号>>   输出 previews/关键帧预览_v3.1/<期名>/
import {execSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import {shotLen} from '../src/plan/reel.ts';
import {EPISODES} from '../src/plan/episodes.ts';
import {epKey} from '../src/plan/bgmap.ts';
execSync('node --no-warnings scripts/plan-check.mjs', {stdio: 'inherit'});
const want = process.argv[2], ep = EPISODES.find((e) => epKey(e.name) === want);
if (!ep) { console.error(`期名不对，可选：${EPISODES.map((e) => epKey(e.name)).join(' / ')}`); process.exit(1); }
const id = ep.name.replace(/[^A-Za-z0-9-]/g, '').replace(/-+$/, '');
const st = []; { let t = 0; ep.shots.forEach((s, i) => { if (i) t -= s.inTrans.len; st.push(t); t += shotLen(s); }); }
const shotOf = (k) => ep.groups.findIndex((g) => g.includes(k));
const d = path.resolve('previews/关键帧预览_v3.1', want); fs.mkdirSync(d, {recursive: true}); for (const f of fs.readdirSync(d)) if (/^L\d+_.*\.jpg$/.test(f)) fs.rmSync(path.join(d, f)); // 只换关键帧，保留拼图 / 音效时间轴 / 试听混音
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id});
const rows = [];
for (const [k, sb] of ep.subs.entries()) {
  let fr = Math.min(sb.to - 8, Math.round(sb.from + .75 * (sb.to - sb.from)));
  for (let j = 1; j < ep.shots.length; j++) { const a = st[j], b = st[j] + ep.shots[j].inTrans.len; if (fr >= a - 2 && fr <= b + 2) fr = a - 4 >= sb.from ? a - 4 : Math.min(b + 4, sb.to - 1); }  // 避开转场：优先往前取（留在本句所属镜头）
  const i = shotOf(k), s = ep.shots[i];
  const file = path.join(d, `L${String(k + 1).padStart(2, '0')}_f${String(fr).padStart(4, '0')}_${i ? (s.comp ?? s.plan.id).split('-')[0] : '片头'}_${s.bg}.jpg`);
  await renderStill({composition, serveUrl, output: file, frame: fr, imageFormat: 'jpeg', jpegQuality: 88});
  rows.push({line: k + 1, frame: fr, shot: i, comp: i ? s.plan.id : s.plan.id, file: path.basename(file)});
  console.log(`✓ ${path.basename(file)}`);
}
fs.writeFileSync(path.join(d, 'index.json'), JSON.stringify(rows, null, 1));
