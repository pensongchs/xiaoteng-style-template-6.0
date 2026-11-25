#!/usr/bin/env node
/** 每期音效现搜现下（t176u）：模板不内置音效文件。
 *  用法：node tools/fetch_sfx.mjs <期名> [--plan]
 *  1 读本期音效时间轴用到的类别 → work/ep/<期名>/sfx_plan.json（类别、搜索词、picks 可手填）
 *  2 每类按 picks 或搜索词在 Freesound 搜「Creative Commons 0」许可的音效（只取 CC0），取时长落在类别范围内的第一条；
 *    下载 hq 预览 mp3 → 去静音头、限长、尾部淡出、响度归一到本期人声（EBU R128 integrated LUFS）→ public/sfx/ep/<期名>/<类别>.wav
 *  3 manifest.json 记录每条来源（id、作者、页面、许可、原时长、处理后响度）。音量相对关系由编排器的 gainDb 决定。
 *  4 v6.0.2：自动跑 tools/sfx_peaks.mjs 实测每个文件的峰值偏移 peakSec（写进 manifest + 生成 src/plan/ep/<期名>.sfx.ts），编排器按它让峰值对齐画面动作。 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {EPISODES} from '../src/plan/episodes.ts';
import {SFX_CATS} from '../src/plan/sfx.ts';
import {epKey} from '../src/plan/bgmap.ts';
const [ep, flag] = process.argv.slice(2), E = EPISODES.find((e) => epKey(e.name) === ep);
if (!E) { console.error(`期名不对，可选：${EPISODES.map((e) => epKey(e.name)).join(' / ')}`); process.exit(1); }
const work = `work/ep/${ep}`, out = `public/sfx/ep/${ep}`, raw = `work/sfx_raw/${ep}`;
for (const d of [work, out, raw]) fs.mkdirSync(d, {recursive: true});
const cats = [...new Set(E.sfx.map((e) => e.cat))], planF = `${work}/sfx_plan.json`, old = fs.existsSync(planF) ? JSON.parse(fs.readFileSync(planF, 'utf8')) : {};
const plan = {ep, rule: '只用 CC0（Freesound「Creative Commons 0」/ Pixabay Content License）；模板不内置；每期现搜现下', cats: Object.fromEntries(cats.map((c) => [c, {zh: SFX_CATS[c].zh, dur: SFX_CATS[c].dur, queries: SFX_CATS[c].queries}])), picks: old.picks ?? {}};
fs.writeFileSync(planF, JSON.stringify(plan, null, 1));
console.log(`本期音效类别 ${cats.length} 个 → ${planF}`);
if (flag === '--plan') process.exit(0);
const lufsOf = (f) => { const r = execFileSync('bash', ['-c', `ffmpeg -hide_banner -nostats -i "${f}" -af ebur128 -f null - 2>&1 | grep -E "^\\s+I:" | tail -1`]).toString(); return +r.match(/(-?[\d.]+)/)[1]; };
const voice = lufsOf(`public/${E.audio}`);
// 短音效（<1s）的积分响度不可靠：统一按「最响 0.4s 窗口 RMS」对齐人声的平均 RMS（人声 = 0dB 参考，再由 gainDb 衰减）
const rmsPeak = (f) => +execFileSync('bash', ['-c', `ffmpeg -hide_banner -nostats -i "${f}" -af astats=length=0.4:metadata=0,aformat=channel_layouts=mono -f null - 2>&1 | grep -E "RMS peak dB" | tail -1`]).toString().match(/(-?[\d.]+)\s*$/m)[1];
const voiceRms = +execFileSync('bash', ['-c', `ffmpeg -hide_banner -nostats -i "public/${E.audio}" -af volumedetect -f null - 2>&1 | grep mean_volume`]).toString().match(/(-?[\d.]+) dB/)[1];
console.log(`人声响度 ${voice} LUFS（音效归一到同一响度，再按 gainDb 相对人声衰减）`);
const used = new Set(), manifest = {};
const search = async (q) => {
  const html = await (await fetch(`https://freesound.org/search/?q=${encodeURIComponent(q)}&f=license%3A%22Creative+Commons+0%22&s=Downloads+%28most+first%29`, {headers: {'User-Agent': 'Mozilla/5.0'}})).text();
  const ids = [...new Set([...html.matchAll(/\/people\/([^/"]+)\/sounds\/(\d+)\//g)].map((m) => `${m[1]}|${m[2]}`))];
  const pv = [...html.matchAll(/data-mp3="(https:\/\/cdn\.freesound\.org\/previews\/\d+\/(\d+)_\d+-lq\.mp3)"[\s\S]{0,400}?data-duration="([\d.]+)"/g)].map((m) => ({id: m[2], url: m[1].replace('-lq.mp3', '-hq.mp3'), dur: +m[3]}));
  return pv.map((p) => ({...p, user: decodeURIComponent((ids.find((x) => x.endsWith('|' + p.id)) ?? '?|').split('|')[0])}));
};
for (const c of cats) {
  const [d0, d1] = SFX_CATS[c].dur; let pick = plan.picks[c];
  if (!pick) for (const q of SFX_CATS[c].queries) {
    for (const r of (await search(q)).slice(0, 8)) {
      if (used.has(r.id) || r.dur < d0 || r.dur > d1 * 2.5) continue; // 搜索页自带时长，先筛再下载
      const tmp = `${raw}/_${c}_${r.id}.mp3`;
      try { execFileSync('curl', ['-sSL', '--fail', '-A', 'Mozilla/5.0', '-o', tmp, r.url]); } catch { continue; }
      const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp]).toString();
      if (dur < d0 || dur > d1 * 2.5) { fs.rmSync(tmp); continue; }
      pick = {provider: 'freesound', id: +r.id, author: r.user, url: `https://freesound.org/people/${encodeURIComponent(r.user)}/sounds/${r.id}/`, license: 'CC0 1.0', query: q, preview: r.url, file: tmp, origDur: +dur.toFixed(2)}; break;
    }
    if (pick) break;
  }
  if (!pick) { console.error(`✗ ${c}：没找到合适的 CC0 音效，手填 picks.${c}`); process.exitCode = 1; continue; }
  used.add(String(pick.id)); plan.picks[c] = pick; fs.writeFileSync(planF, JSON.stringify(plan, null, 1));
  const src = pick.file && fs.existsSync(pick.file) ? pick.file : `${raw}/${c}_${pick.id}.mp3`; if (!fs.existsSync(src)) execFileSync('curl', ['-sSL', '--fail', '-A', 'Mozilla/5.0', '-o', src, pick.dl ?? pick.preview]);
  const of = `${out}/${c}.wav`, lim = Math.min(d1, pick.origDur);
  const tmpw = `${raw}/_${c}.wav`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-af', `silenceremove=start_periods=1:start_threshold=-50dB,atrim=0:${lim.toFixed(3)},afade=t=out:st=${Math.max(0, lim - .15).toFixed(3)}:d=0.15`, '-ar', '44100', '-ac', '2', tmpw]);
  const g = Math.min(30, voiceRms - rmsPeak(tmpw));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmpw, '-af', `volume=${g.toFixed(2)}dB,alimiter=limit=0.89`, of]);
  manifest[c] = {...pick, file: undefined, out: of, outDur: +(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', of]).toString()).toFixed(2), rmsPeakDb: +rmsPeak(of).toFixed(1), voiceRmsDb: voiceRms};
  console.log(`✓ ${c} ← freesound#${pick.id} ${pick.author}（CC0）${pick.origDur}s → ${manifest[c].outDur}s 峰值窗 RMS ${manifest[c].rmsPeakDb}dB（人声均值 ${voiceRms}dB）`);
}
fs.writeFileSync(`${out}/manifest.json`, JSON.stringify({ep, fetched: new Date().toISOString(), voiceLufs: voice, voiceRmsDb: voiceRms, norm: '最响 0.4s 窗口 RMS 对齐人声平均 RMS，播放时再按 gainDb 衰减', sources: manifest}, null, 1));
console.log(`→ ${out}/manifest.json`);
execFileSync('node', ['tools/sfx_peaks.mjs', ep], {stdio: 'inherit'});
