#!/usr/bin/env node
/**
 * v6.0.3 规则 26：关键词卡素材「每期现找」（模板不内置任何一期的素材）。
 * 用法：node --no-warnings tools/fetch_kwcard.mjs <期名>
 *   读 work/ep/<期名>/kwcard_plan.json：{picks: {<tag>: {provider, id, type: 'video'|'photo', url, title, desc, city,
 *        textFree, people, eastAsian, foreignSigns, has_rmb, has_national_emblem_or_flag, religiousBuildings, crop?: [x, y, w, h], start?: 秒}}}
 *   审核标记必须是「看过原片全分辨率」后手填：画面里不能有任何文字（招牌 / 广告 / 字幕 / 数字 / 水印）、外国人、人民币、国徽国旗、宗教建筑。
 *   输出 public/video/ep/<期名>/kw_<tag>.mp4（视频：8s · 30fps · 1920×1080 · 不虚化）或 kw_<tag>.jpg（图片：2880×1620，组件里缓推），
 *   同目录 kwcards.json 记来源和审核标记（plan:check 26 逐条核对），并生成 src/plan/ep/<期名>.kwmedia.ts（词 → 素材，编排器自动选位只用这里的词）。
 *   picks 每条要写 word（本期台词原词）；kwcard_plan.json 草案由 tools/plan_kwcards.mjs 按自动选位生成。
 * 下载：Pexels 视频 https://www.pexels.com/download/video/<id>/，照片 https://images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg（没有 API key 时用网页搜索找 id）。
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {KWCARD} from '../src/plan/kwcard.ts';

const [ep] = process.argv.slice(2);
if (!ep) { console.error('用法：node --no-warnings tools/fetch_kwcard.mjs <期名>'); process.exit(1); }
const planP = `work/ep/${ep}/kwcard_plan.json`, raw = `work/ep/${ep}/kwcard_raw`, out = `public/video/ep/${ep}`;
const plan = JSON.parse(fs.readFileSync(planP, 'utf8')), {picks = {}} = plan;
fs.mkdirSync(raw, {recursive: true}); fs.mkdirSync(out, {recursive: true});
const man = {note: '关键词卡素材（规则 26）：每期现找，审核标记看过全分辨率原片后填写', sources: {}};
for (const [tag, p] of Object.entries(picks)) {
  const miss = Object.entries(KWCARD.flags).filter(([k, v]) => p[k] !== v).map(([k]) => k);
  if (miss.length) { console.error(`✗ ${tag}：审核标记不合格 ${miss.join(', ')}，不处理`); process.exit(1); }
  const photo = p.type === 'photo', src = path.join(raw, `${p.id}.${photo ? 'jpg' : 'mp4'}`);
  const url = photo ? `https://images.pexels.com/photos/${p.id}/pexels-photo-${p.id}.jpeg` : `https://www.pexels.com/download/video/${p.id}/`;
  if (!fs.existsSync(src)) execFileSync('curl', ['-sSL', '-A', 'Mozilla/5.0', '-o', src, url], {stdio: 'inherit'});
  const dst = path.join(out, `kw_${tag}.${photo ? 'jpg' : 'mp4'}`);
  if (photo) {
    const [x, y, w, h] = p.crop ?? [];
    execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open(${JSON.stringify(src)}).convert('RGB')\nW,H=im.size\nc=${p.crop ? `(${x},${y},${x + w},${y + h})` : 'None'}\nif c is None:\n  h=min(H,round(W*9/16)); w=round(h*16/9); c=((W-w)//2,(H-h)//2,(W-w)//2+w,(H-h)//2+h)\nim.crop(c).resize((2880,1620),Image.LANCZOS).save(${JSON.stringify(dst)},quality=92)`]);
  } else {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(p.start ?? 0), '-i', src, '-t', '8', '-an', '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p', dst]);
  }
  man.sources[tag] = {...p, word: p.word ?? plan.word, out: dst.replace(/^public\//, ''), license: p.provider === 'pexels' ? 'Pexels License（免费可商用，无需署名）' : p.license};
  console.log(`✓ ${tag} → ${dst}`);
}
fs.writeFileSync(path.join(out, 'kwcards.json'), JSON.stringify(man, null, 2));
const media = Object.fromEntries(Object.values(man.sources).filter((v) => v.word).map((v) => [v.word, {src: v.out}]));
fs.writeFileSync(`src/plan/ep/${ep}.kwmedia.ts`, `/** 自动生成（tools/fetch_kwcard.mjs）：本期关键词卡过审素材，词 → 素材。不要手改，改 work/ep/${ep}/kwcard_plan.json 后重跑 */\nexport const KW_MEDIA: Record<string, {src: string}> = ${JSON.stringify(media, null, 2)};\n`);
console.log(`✓ src/plan/ep/${ep}.kwmedia.ts：${Object.keys(media).join('、') || '（无）'}`);
