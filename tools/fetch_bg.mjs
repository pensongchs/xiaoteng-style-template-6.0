#!/usr/bin/env node
/**
 * 每期背景素材「现搜现下」（模板 / skill 不内置任何视频素材）。
 * 用法：node --no-warnings tools/fetch_bg.mjs <期名> [--plan]
 *   期名 = 编排结果名去掉 FILM- 前缀（如 A-首付不够怎么办），或 Story-这套房值不值得买
 * 【素材搜索指令】见 src/plan/bgmap.ts → SEARCH_GUIDE（运行时会打印，并写进 bg_plan.json）：
 *   城市/楼盘航拍为主（占绝大多数），其次无人物空镜；禁止外国人/非东亚面孔、人民币、国徽国旗（含中国国旗）和党政标志；外币可以用；尽量避开外文招牌、外国车牌、教堂；
 *   避开宗教建筑元素（圆顶 / 穹顶、十字架、教堂尖塔 / 宣礼塔，沙盘模型里的也算），标注 religiousBuildings=false；
 *   不要水印、低清；搜索词优先带 China / Shanghai / Shenzhen / Chongqing / Changsha aerial；有人物只许东亚面孔且每期最多 1 段；
 *   1080p+、≥8s；每条入选素材要标注 desc / people / eastAsian / aerial / foreignSigns / has_rmb / has_national_emblem_or_flag / city（看过画面再填），plan:check 会查。
 * 步骤：
 *   1. 逐段场景匹配（v6.0.2）：本段字幕 kw → 文案词 → 具体房产场景（bgmap.ts SCENE_MAP，可扩充）→ 画面标签（编排器在「≤2 次、不相邻」下分配），
 *      都没有才用城市航拍兜底并写原因；manifest.segments 记每段匹配的词 / 场景 / 兜底原因（plan:check 12b 核对）
 *      写 work/ep/<期名>/bg_plan.json（AI 可改 queries，或在 picks 里手填选中的素材）。--plan 只做这一步。
 *   2. 每个用到的标签找一条 1080p+ 素材，顺序：picks 手填 > Pexels API（PEXELS_API_KEY）> Pixabay API（PIXABAY_API_KEY）。
 *      没有 key 时由 AI 用网页搜索按 queries 在 Pexels / Pixabay 上找，把 {provider, id, title, author, url} 填进 picks 再跑。
 *   --reuse-raw：本期 work/stock_raw/<期名>/<tag>.mp4 和旧 manifest 来源都在时直接重处理，不重新下载（网速慢时用；新标签仍要下载）
 *   3. 下载到 work/stock_raw/<期名>/（截 ≤24s 1080p，原片不留），处理成 public/video/ep/<期名>/<tag>.mp4
 *      （12s · 30fps · 1920×1080 · gblur σ7（BG_BLUR，v6.0.1 由 σ10 降 30%）· 轻压暗），写 manifest.json 记来源。同一期里同一条素材不重复用于两个标签。
 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {FILMS, STORY_BG} from '../src/plan/compose.ts';
import {EPISODES} from '../src/plan/episodes.ts';
import {BG_RULES, BG_TAGS, SEARCH_GUIDE, BG_BLUR, BG_EQ, epKey} from '../src/plan/bgmap.ts';
import {OUTRO_ID} from '../src/plan/outro.ts';

const [ep, flag] = process.argv.slice(2), REUSE = process.argv.includes('--reuse-raw'), CLEAR_ONLY = process.argv.includes('--clear-only');
/** v6.0.3 清晰版：航拍标签同时出一条不虚化的 <tag>.clear.mp4（同一段、同一速度、同一调色 BG_EQ，只去掉 gblur），给清晰航拍穿插窗用（src/plan/clear.ts）。
 *  清晰版会露出虚化藏住的细节：必须看过清晰版再在 picks 里标 clearReviewed: true（无外国人 / 人民币 / 国徽国旗 / 宗教建筑 / 外文招牌），plan:check 21 校验。 */
const clearVf = (slow) => `setpts=${slow}*PTS,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,${BG_EQ}`;
const makeClear = (t, rf, ss, slow) => { if (BG_TAGS[t]?.kind !== 'aerial') return undefined; const cf = `public/video/ep/${ep}/${t}.clear.mp4`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(ss), '-i', rf, '-t', '12', '-an', '-vf', clearVf(slow), '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', cf]); return cf; };
const outroText = (f) => `收尾卡：${f.outro?.text ?? ''}`;
const eps = Object.fromEntries([...FILMS.map((f) => [epKey(f.name), f.shots.map((s, i) => ({bg: s.bg, m: s.bgMatch, text: s.plan.id === OUTRO_ID ? outroText(f) : i ? f.log[i - 1].para : (s.plan.subs ?? []).map((x) => x.text).join(' ')}))]),
  ['Story-这套房值不值得买', STORY_BG.map((s) => ({bg: s.bg, text: (s.subs ?? s.plan.subs ?? []).map((x) => x.text).join(' ')}))],
  ...EPISODES.map((e) => [epKey(e.name), e.shots.map((s, i) => ({bg: s.bg, m: s.bgMatch, text: s.plan.id === OUTRO_ID ? outroText(e) : e.groups[i].map((k) => e.subs[k].text).join(' / ')}))])]);
if (!eps[ep]) { console.error(`期名不对，可选：${Object.keys(eps).join(' / ')}`); process.exit(1); }
const work = `work/ep/${ep}`, raw = `work/stock_raw/${ep}`, out = `public/video/ep/${ep}`;
for (const d of [work, raw, out]) fs.mkdirSync(d, {recursive: true});
const planF = `${work}/bg_plan.json`, old = fs.existsSync(planF) ? JSON.parse(fs.readFileSync(planF, 'utf8')) : {};

// 1. 逐句关键词
const segments = eps[ep].map(({bg, text, m}, i) => ({i, text, keywords: [...new Set(BG_RULES.flatMap((r) => [...text.matchAll(new RegExp(r.re.source, 'g'))].map((x) => x[0])))], tag: bg, match: m ?? null}));
const tags = [...new Set(segments.map((s) => s.tag))];
const plan = {ep, guide: SEARCH_GUIDE, segments, tags: Object.fromEntries(tags.map((t) => [t, {zh: BG_TAGS[t].zh, queries: old.tags?.[t]?.queries ?? BG_TAGS[t].queries}])), picks: old.picks ?? {}};
fs.writeFileSync(planF, JSON.stringify(plan, null, 1));
console.log('【素材搜索指令】\n  ' + SEARCH_GUIDE.join('\n  '));
console.log(`逐句画面关键词 → ${planF}`); segments.forEach((s) => console.log(`  ${String(s.i).padStart(2, '0')} ${s.match ? (s.match.by === 'fallback' ? `兜底（${s.match.reason}）` : `${s.match.by}「${s.match.word}」→ ${s.match.scene}`) : `[${s.keywords.join('、') || '—'}]`} → ${s.tag}（${BG_TAGS[s.tag].kind === 'aerial' ? '航拍' : '无人空镜'}）`));
if (flag === '--plan') process.exit(0);

// 2. 搜索（先清掉本期旧素材，避免残留）
const oldMf = fs.existsSync(`${out}/manifest.json`) ? JSON.parse(fs.readFileSync(`${out}/manifest.json`, 'utf8')).sources ?? {} : {};
if (CLEAR_ONLY) {  // 只补清晰版（不动虚化版和 manifest 其它字段）：已下载原片 → <tag>.clear.mp4，picks 里的 clearReviewed 标注同步进 manifest
  const mfAll = JSON.parse(fs.readFileSync(`${out}/manifest.json`, 'utf8'));
  for (const [t, m] of Object.entries(mfAll.sources ?? {})) {
    const rf = `${raw}/${t}.mp4`; if (!fs.existsSync(rf) || BG_TAGS[t]?.kind !== 'aerial' || !m.aerial) continue;
    const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', rf]).toString().trim();
    const slow = Math.max(1, 12 / Math.min(m.origDur ?? dur, 24)).toFixed(2), ss = dur >= 20 ? 4 : dur >= 15 ? 2 : 0;
    const cfx = `${out}/${t}.clear.mp4`; m.clearOut = fs.existsSync(cfx) && fs.statSync(cfx).mtimeMs > fs.statSync(rf).mtimeMs ? cfx : makeClear(t, rf, ss, slow);  // 已有且比原片新就不重编码
    m.clearReviewed = plan.picks[t]?.clearReviewed ?? m.clearReviewed ?? false; if (plan.picks[t]?.clearNote) m.clearNote = plan.picks[t].clearNote; console.log(`✓ ${t} 清晰版 → ${m.clearOut}${m.clearReviewed ? '' : m.clearNote ? `（不做清晰窗：${m.clearNote}）` : '（⚠ 还没看过清晰画面，标 picks.' + t + '.clearReviewed）'}`);
  }
  fs.writeFileSync(`${out}/manifest.json`, JSON.stringify(mfAll, null, 1)); execFileSync('node', ['tools/bg_luma.mjs', ep], {stdio: 'inherit'}); process.exit(0);
}
for (const d of REUSE ? [] : [raw, out]) { fs.rmSync(d, {recursive: true, force: true}); fs.mkdirSync(d, {recursive: true}); }
if (REUSE) for (const f of fs.readdirSync(out)) if (f.endsWith('.mp4') && !tags.includes(f.replace(/\.mp4$/, ''))) fs.rmSync(`${out}/${f}`);
const PX = process.env.PEXELS_API_KEY, PB = process.env.PIXABAY_API_KEY, usedIds = new Set();
const searchPexels = async (q) => {
  const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&orientation=landscape&size=large&per_page=20`, {headers: {Authorization: PX}});
  if (!r.ok) throw new Error(`Pexels ${r.status}`);
  for (const v of (await r.json()).videos ?? []) {
    if (usedIds.has(`pexels:${v.id}`) || v.duration < 8) continue;
    const f = v.video_files.filter((x) => x.width >= 1920 && x.height >= 1080).sort((a, b) => a.width - b.width)[0];
    if (f) return {reviewed: false, provider: 'pexels', id: v.id, title: v.url.split('/').slice(-2, -1)[0], author: v.user?.name, url: v.url, file: f.link, res: `${f.width}×${f.height}`, query: q};
  }
};
const searchPixabay = async (q) => {
  const r = await fetch(`https://pixabay.com/api/videos/?key=${PB}&q=${encodeURIComponent(q)}&min_width=1920&per_page=20&safesearch=true`);
  if (!r.ok) throw new Error(`Pixabay ${r.status}`);
  for (const v of (await r.json()).hits ?? []) {
    if (usedIds.has(`pixabay:${v.id}`) || v.duration < 8) continue;
    const f = ['large', 'medium'].map((k) => v.videos[k]).find((x) => x?.url && x.width >= 1920);
    if (f) return {reviewed: false, provider: 'pixabay', id: v.id, title: v.tags, author: v.user, url: v.pageURL, file: f.url, res: `${f.width}×${f.height}`, query: q};
  }
};
const fileOf = (p) => p.file ?? (p.provider === 'pexels' ? `https://www.pexels.com/download/video/${p.id}/` : null);
const manifest = {};
for (const t of tags) {
  let p = plan.picks[t];
  // 复用原片只在 picks 没换片时（换了片就重新下载）；picks 的人工标注总是覆盖旧 manifest
  const reuse = REUSE && fs.existsSync(`${raw}/${t}.mp4`) && oldMf[t] && (!p || (p.provider === oldMf[t].provider && +p.id === +oldMf[t].id));
  const rel = reuse && !p ? oldMf[t] : p;
  if (rel && rel.reviewed !== false && rel.religiousBuildings !== false) { console.error(`✗ ${t}：${rel.provider}#${rel.id} 没标 religiousBuildings=false（画面不得有圆顶 / 十字架 / 尖塔等宗教建筑，看过整条再标）`); process.exitCode = 1; continue; }
  if (reuse) {
    const rf = `${raw}/${t}.mp4`, of = `${out}/${t}.mp4`, dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', rf]).toString().trim();
    const slow = Math.max(1, 12 / Math.min(oldMf[t].origDur ?? dur, 24)).toFixed(2), ss = dur >= 20 ? 4 : dur >= 15 ? 2 : 0;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(ss), '-i', rf, '-t', '12', '-an', '-vf', `setpts=${slow}*PTS,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,gblur=sigma=${BG_BLUR.sigma},${BG_EQ}`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', of]);
    const cf = oldMf[t].aerial !== false ? makeClear(t, rf, ss, slow) : undefined;
    usedIds.add(`${oldMf[t].provider}:${oldMf[t].id}`); manifest[t] = {...oldMf[t], ...(p ?? {}), file: undefined, out: of, blurSigma: BG_BLUR.sigma, ...(cf ? {clearOut: cf, clearReviewed: p?.clearReviewed ?? oldMf[t].clearReviewed ?? false} : {})}; console.log(`✓ ${t} ← 复用已下载原片 ${oldMf[t].provider}#${oldMf[t].id}`); continue;
  }
  for (const q of p ? [] : plan.tags[t].queries) { p = PX ? await searchPexels(q) : PB ? await searchPixabay(q) : undefined; if (p) break; }
  if (!p) { console.error(`✗ ${t}：没有 API key 也没有 picks。请按 bg_plan.json 里的 queries 网页搜索 Pexels / Pixabay，填 picks.${t} = {provider, id, title, author, url} 后重跑`); process.exitCode = 1; continue; }
  if (usedIds.has(`${p.provider}:${p.id}`)) { console.error(`✗ ${t}：素材 ${p.provider}#${p.id} 已被别的标签用了`); process.exitCode = 1; continue; }
  usedIds.add(`${p.provider}:${p.id}`);
  // 3. 下载 → 截短原片 → 处理成背景
  const dl = `${raw}/_${t}.dl.mp4`, rf = `${raw}/${t}.mp4`, of = `${out}/${t}.mp4`;
  execFileSync('curl', ['-sSL', '-A', 'Mozilla/5.0', '--fail', '-o', dl, fileOf(p)], {stdio: 'inherit'});
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', dl]).toString().trim().split(',').map(Number);
  const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dl]).toString().trim();
  if (w < 1920 || h < 1080) { fs.rmSync(dl); console.error(`✗ ${t}：${p.provider}#${p.id} 只有 ${w}×${h}，不到 1080p`); process.exitCode = 1; continue; }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', dl, '-t', '24', '-an', '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', rf]);
  fs.rmSync(dl);
  const slow = Math.max(1, 12 / Math.min(dur, 24)).toFixed(2), ss = dur >= 20 ? 4 : dur >= 15 ? 2 : 0;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(ss), '-i', rf, '-t', '12', '-an', '-vf', `setpts=${slow}*PTS,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,gblur=sigma=${BG_BLUR.sigma},${BG_EQ}`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', of]);
  if (p.reviewed === false) console.warn(`⚠ ${t}：API 自动选中，还没人工看画面标注 people / eastAsian / aerial / foreignSigns / has_rmb / has_national_emblem_or_flag / religiousBuildings，plan:check 会报错；看过后把标注填进 picks 再跑`);
  const cf = p.aerial !== false ? makeClear(t, rf, ss, slow) : undefined;
  manifest[t] = {...p, file: undefined, origRes: `${w}×${h}`, origDur: +dur.toFixed(1), out: of, blurSigma: BG_BLUR.sigma, ...(cf ? {clearOut: cf, clearReviewed: p.clearReviewed ?? false} : {})};
  console.log(`✓ ${t} ← ${p.provider}#${p.id}「${p.title ?? ''}」${p.author ?? ''} ${w}×${h} ${dur.toFixed(1)}s`);
}
if (process.exitCode) { console.error(`✗ 有素材没处理好，旧 manifest 保持不动（改好 picks 再跑）`); process.exit(1); }
fs.writeFileSync(`${out}/manifest.json`, JSON.stringify({ep, fetched: new Date().toISOString(), segments: segments.map((s) => ({i: s.i, tag: s.tag, match: s.match, keywords: s.keywords})), sources: manifest}, null, 1));
console.log(`→ ${out}/manifest.json`);
if (fs.existsSync(`${out}/manifest.json`)) execFileSync('node', ['tools/bg_luma.mjs', ep], {stdio: 'inherit'});
