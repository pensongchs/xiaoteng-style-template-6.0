// 口播期成片（--hq = 发布版：H.264 High 18Mbps + AAC 320k → 成片_<期名>_高码率.mp4）：先 plan:check → 整片（人声 + 音效）→ previews/成片_<期名>.mp4。用法：node scripts/render_ep.mjs <期名>
import {execSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
execSync('node --no-warnings scripts/plan-check.mjs', {stdio: 'inherit'});
const ep = process.argv[2], HQ = process.argv.includes('--hq'), ABR = HQ ? '320k' : '192k', SUF = HQ ? '_高码率' : '', id = `EP-${ep}`.replace(/[^A-Za-z0-9-]/g, '').replace(/-+$/, '');
const out = path.resolve(`previews/成片_${ep}${SUF}.mp4`), tmp = path.resolve(`previews_work/成片_${ep}${SUF}.mp4`);
fs.mkdirSync(path.dirname(tmp), {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id});
console.log(id, composition.width, composition.height, composition.durationInFrames);
let last = -1, t0 = Date.now();
await renderMedia({serveUrl, composition, codec: 'h264', ...(HQ ? {videoBitrate: '18M', x264Preset: 'slow'} : {crf: 20}), audioCodec: 'aac', audioBitrate: ABR, pixelFormat: 'yuv420p', outputLocation: tmp, concurrency: 4,
  onProgress: ({progress}) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; console.log(`${(progress * 100).toFixed(0)}% ${((Date.now() - t0) / 1000).toFixed(0)}s`); } }});
// 音画同步：量成片音轨相对原声的偏移（AAC 编码器延迟等），>0.5ms 就裁掉 / 补齐后重封装（视频流直接拷贝）
const E = (await import('../src/plan/episodes.ts')).EPISODES.find((e) => e.name.endsWith(ep));
const [lag, lagS] = execSync(`python3 tools/av_lag.py "${tmp}" "public/${E.audio}"`).toString().trim().split(' ').map(Number); console.log(`音轨偏移 ${lag}ms`);
const sec = (composition.durationInFrames / composition.fps).toFixed(3);
if (Math.abs(lag) > .5) execSync(`ffmpeg -v error -y -i "${tmp}" -map 0:v -map 0:a -c:v copy -af "${lag > 0 ? `aresample=48000,atrim=start_sample=${lagS},asetpts=PTS-STARTPTS` : `adelay=${(-lag).toFixed(1)}:all=1`},apad,atrim=end=${sec}" -c:a aac -b:a ${ABR} -movflags +faststart "${out}"`);
else execSync(`ffmpeg -v error -y -i "${tmp}" -c copy -movflags +faststart "${out}"`);
fs.rmSync(tmp, {force: true}); console.log('→', out, `（偏移 ${lag}ms ${Math.abs(lag) > .5 ? '已校正' : '无需校正'}）`);
