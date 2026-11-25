// v3.1 关键帧预览（不出整片）：地图过桥、新字幕（无标点）、主题背景、提亮。
// 用法：node scripts/stills_v31.mjs [组名...]   输出 previews/关键帧预览_v3.1/<组>/
import {execSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import {STORY, shotLen} from '../src/plan/reel.ts';
import {ALL_PLANS, FILMS} from '../src/plan/compose.ts';
execSync('node --no-warnings scripts/plan-check.mjs', {stdio: 'inherit'});
const OUT = path.resolve('previews/关键帧预览_v3.1');
const dur = Object.fromEntries(ALL_PLANS.map((p) => [p.id, p.duration]));
const starts = (shots) => { const st = []; let t = 0; shots.forEach((s, i) => { if (i) t -= s.inTrans.len; st.push(t); t += shotLen(s); }); return st; };
const fa = FILMS[0], fb = FILMS[1], sa = starts(fa.shots), sb = starts(fb.shots), ss = starts(STORY);
const end = (shots, st, i, back = 20) => st[i] + shotLen(shots[i]) - back;
const G = {
  '地图_MG25地铁流光': [['MG25-MetroFlow', 64, '三线描完_过桥高光'], ['MG25-MetroFlow', 150, '推近小区']],
  '地图_MG30路线对比': [['MG30-RouteCompare', 72, '地铁过40街桥'], ['MG30-RouteCompare', 140, '开车绕北桥']],
  '地图_MG28配套点亮': [['MG28-POIPop', 124, '沿街到配套']],
  '地图_MG27板块高亮': [['MG27-DistrictHighlight', 110, '板块不跨河']],
  '地图_MG29学区范围': [['MG29-SchoolZone', 112, '学区在东南岸']],
  '地图_PE19嫌恶设施': [['PE19-Nimby', dur['PE19-Nimby'] - 14, '测距线不过河']],
  '地图_S2字变图交通': [['S2-WordToMap', 164, '路网底过桥']],
  '示意_PE23通勤距离': [['PE23-CommuteDistance', 60, '路线上桥'], ['PE23-CommuteDistance', 121, '完成']],
  '示意_PE05交通配套': [['PE05-TransitHub', dur['PE05-TransitHub'] - 14, '沿街步行线']],
  '片头_A_首付': [['INTRO-A-首付', 40, '前飞'], ['INTRO-A-首付', 112, '标题落定_无标点字幕']],
  '片头_B_楼层': [['INTRO-B-楼层', 40, '前飞'], ['INTRO-B-楼层', 112, '标题落定_无标点字幕']],
  '自动编排样片_A_首付不够怎么办': fa.shots.map((sh, i) => ['FilmA', i ? end(fa.shots, sa, i, i === fa.shots.length - 1 ? 30 : 20) : 112, `${String(i).padStart(2, '0')}_${i ? sh.plan.id.replace(/^FILM-A-首付不够怎么办-/, '') : '片头'}_${sh.bg}`]),
  '自动编排样片_B_选楼层避坑': [['FilmB', end(fb.shots, sb, 1), `01_${fb.shots[1].plan.id}_${fb.shots[1].bg}`], ['FilmB', end(fb.shots, sb, 4), `04_${fb.shots[4].plan.id}_${fb.shots[4].bg}`], ['FilmB', end(fb.shots, sb, 7), `07_${fb.shots[7].plan.id}_${fb.shots[7].bg}`], ['FilmB', end(fb.shots, sb, 9, 30), `09_结论_${fb.shots[9].bg}`]],
  '串联样片_这套房值不值得买': [['Story', end(STORY, ss, 1), `01_${STORY[1].plan.id}_过桥`], ['Story', end(STORY, ss, 2), `02_${STORY[2].plan.id}_过桥`], ['Story', end(STORY, ss, 6), `06_${STORY[6].plan.id}`]],
  '单组件_提亮_无素材色调底': [['PE01-DownPayment', dur['PE01-DownPayment'] - 14, '色调底'], ['PE09-BuildingSpacing', dur['PE09-BuildingSpacing'] - 14, '色调底'], ['PE06-UsableArea', dur['PE06-UsableArea'] - 14, '色调底'], ['PE13-DensityGreen', dur['PE13-DensityGreen'] - 14, '色调底']],
};
const only = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
for (const [g, list] of Object.entries(G)) {
  if (only.length && !only.includes(g)) continue;
  const d = path.join(OUT, g); fs.rmSync(d, {recursive: true, force: true}); fs.mkdirSync(d, {recursive: true});
  for (const [id, fr, tag] of list) {
    const composition = await selectComposition({serveUrl, id});
    const file = path.join(d, `${id}_f${String(fr).padStart(4, '0')}_${tag}.jpg`);
    await renderStill({serveUrl, composition, frame: fr, output: file, imageFormat: 'jpeg', jpegQuality: 90});
    console.log(file);
  }
}
console.log('DONE');
