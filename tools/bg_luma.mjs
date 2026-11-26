#!/usr/bin/env node
/** v6.0.2 背景素材亮度实测：public/video/ep/<期名>/<tag>.mp4（已虚化调色后的成品）每秒取 1 帧算平均亮度 Y（0–255），
 *  写回 manifest.json 的 sources.<tag>.luma，并生成 src/plan/ep/<期名>.bg.ts（export BG_LUMA），本期计划写 bgLuma: BG_LUMA。
 *  编排器用它给收尾卡挑背景、算提亮倍数（OUTRO_LOOK），plan:check 19b 核对收尾卡亮度和正片一致。
 *  用法：node tools/bg_luma.mjs <期名>（fetch_bg.mjs 处理完会自动调用） */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const ep = process.argv[2], dir = `public/video/ep/${ep}`, mf = `${dir}/manifest.json`;
if (!ep || !fs.existsSync(mf)) { console.error(`缺 ${mf}（先跑 fetch_bg）`); process.exit(1); }
const W = 64, H = 36;
const lumaOf = (f) => {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', `fps=1,scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], {maxBuffer: 1 << 26});
  let s = 0; for (const b of buf) s += b; return +(s / buf.length).toFixed(1);
};
const m = JSON.parse(fs.readFileSync(mf, 'utf8')), out = {};
for (const [t, x] of Object.entries(m.sources ?? {})) {
  const f = fs.existsSync(x.out ?? '') ? x.out : `${dir}/${t}.mp4`;
  if (!fs.existsSync(f)) { console.error(`✗ ${t}：${f} 不存在`); process.exitCode = 1; continue; }
  x.luma = lumaOf(f); out[t] = x.luma; console.log(`✓ ${t.padEnd(9)} 亮度 ${x.luma}`);
  // v6.0.3：清晰版亮度（清晰窗要和虚化段亮度一致，plan:check 21 查 |lumaClear / luma − 1| ≤ CLEAR.lumaTol）
  if (x.clearOut && fs.existsSync(x.clearOut)) { x.lumaClear = lumaOf(x.clearOut); out[`${t}.clear`] = x.lumaClear; console.log(`  ${t.padEnd(9)} 清晰版亮度 ${x.lumaClear}`); }
}
m.lumaRule = '成品背景每秒 1 帧、64×36 灰度平均（0–255）';
fs.writeFileSync(mf, JSON.stringify(m, null, 1));
fs.mkdirSync('src/plan/ep', {recursive: true});
const ts = `src/plan/ep/${ep}.bg.ts`;
const ok = Object.entries(m.sources ?? {}).filter(([, x]) => x.clearReviewed === true && x.clearOut).map(([t]) => t);
fs.writeFileSync(ts, `/** 本期背景素材实测亮度（0–255），由 tools/bg_luma.mjs 从 ${mf} 生成，勿手改 */\nexport const BG_LUMA: Record<string, number> = ${JSON.stringify(out, null, 1)};\n` +
  `/** v6.0.3：看过清晰版（clearReviewed）、可做清晰航拍窗的素材；本期计划写 clearOk: CLEAR_OK */\nexport const CLEAR_OK: string[] = ${JSON.stringify(ok)};\n`);
console.log(`→ ${mf} luma；→ ${ts}（本期计划写 bgLuma: BG_LUMA）`);
