// v3 出片：先 plan:check → 组件主帧 → 总览大图 → 类别合集 → 片头 → 自动编排样片 → v2 串联样片
// 用法：node scripts/render.mjs [overview|cats|cat7|story|intros|films]...
import {execSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import {META, CATS} from '../src/plan/mg.ts';
import {META_PE} from '../src/plan/pe.ts';
import {STORY, shotLen} from '../src/plan/reel.ts';
import {ALL_PLANS, FILMS} from '../src/plan/compose.ts';
import {INTROS} from '../src/plan/intro.ts';
execSync('node --no-warnings scripts/plan-check.mjs', {stdio: 'inherit'});
const ALL_META = [...META, ...META_PE], CAT_LIST = [...CATS, '房产元素'];
const only = process.argv.slice(2), want = (k) => !only.length || only.includes(k);
const OUT = path.resolve('previews'), TMP = path.resolve('previews_work');
fs.mkdirSync(OUT, {recursive: true}); fs.mkdirSync(TMP, {recursive: true});
const dur = Object.fromEntries(ALL_PLANS.map((p) => [p.id, p.duration]));
const HERO = {'S1-ThreeFactors': 200, 'S2-WordToMap': 164, 'S3-FocusZoom': 150, 'S4-DataCard': 170, 'S5-FlipCompare': 160, 'S6a-ThroughCard': 140, 'S6b-CardToGrid': 140, 'S7-Carousel': 222, 'S8-Timeline3D': 200, 'S9-DrillDown': 200, 'S10-Converge': 200};
const hero = (id) => HERO[id] ?? dur[id] - 14;
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const still = async (id, frame, file) => { const composition = await selectComposition({serveUrl, id}); await renderStill({serveUrl, composition, frame, output: file, imageFormat: 'jpeg', jpegQuality: 90}); };
const video = async (id, file) => { const composition = await selectComposition({serveUrl, id}); await renderMedia({serveUrl, composition, codec: 'h264', crf: 18, outputLocation: file, concurrency: 4}); console.log('mp4', file); return composition; };
const keyDir = (name) => { const d = path.join(OUT, `${name}_关键帧`); fs.rmSync(d, {recursive: true, force: true}); fs.mkdirSync(d); return d; };
const chainKeys = async (id, name, shots) => {
  const d = keyDir(name); let t = 0;
  for (const [i, s] of shots.entries()) {
    if (i) { const L = s.inTrans.len; t -= L; await still(id, t + Math.round(L / 2), path.join(d, `${String(i).padStart(2, '0')}a_衔接_${s.inTrans.kind}.jpg`)); }
    await still(id, t + shotLen(s) - 20, path.join(d, `${String(i).padStart(2, '0')}b_${s.plan.id}.jpg`));
    t += shotLen(s);
  }
};

if (want('intros')) for (const [i, p] of INTROS.entries()) {
  const name = `片头_${'AB'[i]}_${p.id.split('-').pop()}`;
  await video(p.id, path.join(OUT, `${name}.mp4`));
  const d = keyDir(name); for (const fr of [20, 50, 72, 100, 124, 140, 148]) await still(p.id, fr, path.join(d, `f${String(fr).padStart(3, '0')}.jpg`));
}
if (want('films')) for (const [i, fm] of FILMS.entries()) {
  const name = `自动编排样片_${'AB'[i]}_${fm.name.split('-').pop()}`;
  await video(`Film${'AB'[i]}`, path.join(OUT, `${name}.mp4`));
  await chainKeys(`Film${'AB'[i]}`, name, fm.shots);
}
const catRun = async (i) => {
  const cat = CAT_LIST[i], name = `合集_${i + 1}_${cat}类`, ms = ALL_META.filter((m) => m.cat === cat);
  await video(`Cat${i + 1}`, path.join(OUT, `${name}.mp4`));
  const d = keyDir(name); let t = 0;
  for (const [j, m] of ms.entries()) { if (j) t -= 10; await still(`Cat${i + 1}`, t + hero(m.id), path.join(d, `${String(m.no).padStart(2, '0')}_${m.name}.jpg`)); t += dur[m.id]; }
};
if (want('cat7')) await catRun(6);
if (want('overview')) {
  const d = path.join(TMP, 'hero'); fs.mkdirSync(d, {recursive: true});
  for (const m of ALL_META) { await still(m.id, hero(m.id), path.join(d, `${String(m.no).padStart(2, '0')}.jpg`)); process.stdout.write(`${m.no} `); }
  fs.writeFileSync(path.join(d, 'meta.json'), JSON.stringify(ALL_META));
  execSync(`python3 tools/make_overview.py ${d} ${path.join(OUT, `总览_${ALL_META.length}个MG组件.jpg`)}`, {stdio: 'inherit'});
}
if (want('cats')) for (let i = 0; i < 6; i++) await catRun(i);
if (want('story')) { const name = '串联样片_这套房值不值得买'; await video('Story', path.join(OUT, `${name}.mp4`)); await chainKeys('Story', name, STORY); }
