#!/usr/bin/env node
/** 纯音频试听混音（人声 + 音效，不出视频）：node scripts/sfx_mix.mjs <期名> [起秒=0] [时长=15] [--out 目录] → previews/关键帧预览_v3.1/<期名>/音效混音预览_<起>-<止>s.m4a + 音效时间轴.md
 *  v6.0.2：时间轴写出每个音效的峰值帧（起播 + 实测峰值偏移）和对齐的动作帧 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {EPISODES} from '../src/plan/episodes.ts';
import {SFX_CATS, epSfxSrc} from '../src/plan/sfx.ts';
import {epKey} from '../src/plan/bgmap.ts';
const argv = process.argv.slice(2), oi = argv.indexOf('--out'), OUT = oi >= 0 ? argv.splice(oi, 2)[1] : null;
const [ep, a = '0', d = '15'] = argv, E = EPISODES.find((e) => epKey(e.name) === ep), t0 = +a, len = +d, fps = 30;
const dir = OUT ?? `previews/关键帧预览_v3.1/${ep}`; fs.mkdirSync(dir, {recursive: true});
const ev = E.sfx.filter((e) => e.frame >= t0 * fps && e.frame < (t0 + len) * fps);
const inputs = ['-ss', String(t0), '-t', String(len), '-i', `public/${E.audio}`], fl = [];
ev.forEach((e, i) => { inputs.push('-i', `public/${epSfxSrc(ep, e.cat)}`); fl.push(`[${i + 1}:a]${e.skip ? `atrim=start=${(e.skip / fps).toFixed(3)},asetpts=PTS-STARTPTS,` : ''}volume=${e.gainDb}dB,adelay=${Math.round((e.frame / fps - t0) * 1000)}:all=1[s${i}]`); });
fl.push(`[0:a]aresample=44100,pan=stereo|c0=c0|c1=c0[v];[v]${ev.map((_, i) => `[s${i}]`).join('')}amix=inputs=${ev.length + 1}:duration=first:normalize=0,alimiter=limit=0.97:level=0[o]`);
const out = `${dir}/音效混音预览_${t0}-${t0 + len}s.m4a`;
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', fl.join(';'), '-map', '[o]', '-c:a', 'aac', '-b:a', '192k', out]);
console.log(out, `${ev.length} 个音效`);
const sub = (f) => E.subs.find((l) => f >= l.from && f < l.to)?.text ?? '（无台词）';
const md = ['# 音效时间轴 · ' + ep, '', `共 ${E.sfx.length} 个（规则删掉 ${E.sfxDropped.length} 个）。音量 = 相对人声 dB；文件响度已对齐人声。`, '', '| 帧 | 时间 | 镜头 | 动作 | 音效类别 | 音量 | 同时台词 |', '|---|---|---|---|---|---|---|',
  ...E.sfx.map((e) => `| ${e.frame}（峰 ${e.frame + (e.peakF ?? 0)} / 动作 ${e.anchor}） | ${(e.frame / fps).toFixed(2)}s | ${e.shot} ${e.shot ? (E.shots[e.shot].comp ?? E.shots[e.shot].plan.id) : '片头'} | ${e.what} | ${e.cat}（${SFX_CATS[e.cat].zh}） | ${e.gainDb}dB${e.kwDuck ? '（关键词让位）' : ''} | ${sub(e.frame)} |`),
  '', '## 规则删掉的', '', ...E.sfxDropped.map((e) => `- ${e.frame} ${e.cat} ${e.what}：${e.dropped}`)];
fs.writeFileSync(`${dir}/音效时间轴.md`, md.join('\n') + '\n');
console.log(`${dir}/音效时间轴.md`);
