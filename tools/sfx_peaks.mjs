#!/usr/bin/env node
/** v6.0.2 音效峰值实测：每个音效文件解码成单声道，10ms 窗 RMS 包络 → 30ms 平滑 → 最响处的时间 = 峰值偏移 peakSec。
 *  写回 public/sfx/ep/<期名>/manifest.json 的 sources.<类别>.peakSec，并生成 src/plan/ep/<期名>.sfx.ts（export SFX_PEAKS），
 *  本期计划 sfxPeaks: SFX_PEAKS → 编排器排音效时 起播帧 = 动作帧（转场 = 视觉穿越帧）− round(peakSec×30)，峰值正好落在画面动作上。
 *  用法：node tools/sfx_peaks.mjs <期名>（fetch_sfx.mjs 下载完会自动调用） */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const ep = process.argv[2], dir = `public/sfx/ep/${ep}`, mf = `${dir}/manifest.json`;
if (!ep || !fs.existsSync(mf)) { console.error(`缺 ${mf}（先跑 node tools/fetch_sfx.mjs ${ep ?? '<期名>'}）`); process.exit(1); }
const SR = 8000, WIN = SR / 100, SMOOTH = 3;
export const peakOf = (f) => {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {maxBuffer: 1 << 28});
  const x = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4), n = Math.floor(x.length / WIN), env = new Float64Array(n);
  for (let w = 0; w < n; w++) { let s = 0; for (let k = w * WIN; k < (w + 1) * WIN; k++) s += x[k] * x[k]; env[w] = Math.sqrt(s / WIN); }
  let best = 0, at = 0;
  for (let w = 0; w < n; w++) { let s = 0, c = 0; for (let k = Math.max(0, w - SMOOTH + 1); k <= Math.min(n - 1, w + SMOOTH - 1); k++) { s += env[k]; c++; } if (s / c > best) { best = s / c; at = w; } }
  return +((at * WIN + WIN / 2) / SR).toFixed(3);
};
const m = JSON.parse(fs.readFileSync(mf, 'utf8')), peaks = {};
for (const [c, x] of Object.entries(m.sources ?? {})) {
  const f = fs.existsSync(x.out) ? x.out : `${dir}/${c}.wav`;
  if (!fs.existsSync(f)) { console.error(`✗ ${c}：文件 ${f} 不存在`); process.exitCode = 1; continue; }
  x.peakSec = peakOf(f); peaks[c] = x.peakSec;
  console.log(`✓ ${c.padEnd(14)} 峰值 ${x.peakSec.toFixed(3)}s（${Math.round(x.peakSec * 30)} 帧）`);
}
m.peakRule = '10ms RMS 包络、30ms 平滑后的最大值时刻（秒）；起播帧 = 动作帧 − round(peakSec×30)';
fs.writeFileSync(mf, JSON.stringify(m, null, 1));
fs.mkdirSync('src/plan/ep', {recursive: true});
const ts = `src/plan/ep/${ep}.sfx.ts`;
fs.writeFileSync(ts, `/** 本期音效峰值偏移（秒），由 tools/sfx_peaks.mjs 从 ${mf} 实测生成，勿手改 */\nexport const SFX_PEAKS: Record<string, number> = ${JSON.stringify(peaks, null, 1)};\n`);
console.log(`→ ${mf} peakSec；→ ${ts}（本期计划写 sfxPeaks: SFX_PEAKS）`);
