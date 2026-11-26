/** v6.0.3 规则 26：画面缩成关键词卡（MG43-MediaToCard，老板 t191u：「讲地铁 → 一段地铁视频缩小变成写着『地铁』的文本框」）。纯数据 / 纯函数：组件、编排器、plan:check 共用。
 *
 * 一、用法（每期计划里写，模板不内置任何一期的词和素材）：
 *    EpText.kwCards = {镜号: {word: '本期台词里的原词', src: 'video/ep/<期名>/kw_<tag>.mp4|jpg', dir?: 'collapse' | 'expand'}}
 *    - word：≤ 6 字，必须逐字出现在这一镜的台词里（不另写解释、不加副标题、不加数字）；
 *    - src：本期现找的素材（视频或图片），tools/fetch_kwcard.mjs 下载 → 同目录 kwcards.json 记来源和审核标记
 *      （textFree / people / eastAsian / foreignSigns / has_rmb / has_national_emblem_or_flag / religiousBuildings 全部过审才能用）；
 *    - dir：collapse（默认）= 全屏画面边播边缩成卡片里的缩略图，关键词整词出现；expand = 反向，关键词卡里的缩略图放大成全屏画面。
 * 二、时间：落定帧 land = 关键词在台词里念完的那一帧 + lag（编排器按逐字帧 cf 换算成组件帧）；收缩 = [land − dur, land]，
 *    进度 p = SMOOTH（与运镜同一条 easeInOutCubic），尺寸按对数插值（缩放速度两端为 0、中间最快，不顿挫），圆角 / 卡片底 / 描边随 p 渐显。
 *    whoosh 峰值 = 收缩中点（最快的那一帧），pop 峰值 = 落定帧；电平按人声段落压在人声下面（SFX_CATS）。
 * 三、版式：卡片在字幕区之上（底边 < KWCARD.subTop），左侧缩略图（视频继续播放 / 图片继续缓推）、右侧关键词（香槟金渐变字，整词一次出现，不逐字）。 */
import {SMOOTH, CAM_EASE} from './camfx.ts';

export const KWCARD_ID = 'MG43-MediaToCard';
export type KwDir = 'collapse' | 'expand';
export const KW_DIRS: KwDir[] = ['collapse', 'expand'];
/** 每期计划里的写法（镜号 → 规格） */
export type KwSpec = {word: string; src: string; dir?: KwDir; lag?: number};
/** 编排器换算后传给组件的 props */
export type KwProps = {word: string; src: string; kind: 'video' | 'image'; dir: KwDir; land: number; cueAt: number[]};
export type Box = {x: number; y: number; w: number; h: number};

export const KWCARD = {
  ease: CAM_EASE,
  /** 收缩 / 放大时长（帧） */ dur: 26,
  /** 落定前全屏画面至少播多久（帧，从进场转场交接帧算起） */ pre: 30,
  /** 落定帧默认比关键词念完晚几帧；允许范围 [0, lagMax] */ lag: 16, lagMax: 36,
  /** 落定后卡片至少停留（帧，到出场转场交接帧） */ hold: 36,
  /** 关键词：最多字数、字号、整词淡入帧数（整词一次出现） */ maxChars: 6, size: 104, wordIn: 6,
  /** 卡片：高、圆角、内边距、缩略图尺寸、卡片顶边 */ h: 300, r: 28, pad: 28, thumb: {w: 344, h: 244, r: 18}, gap: 48, top: 330,
  /** 全屏态过扫（整镜运镜叠加时不露边） */ over: 1.06,
  /** 字幕区上沿（卡片底边必须在它之上） */ subTop: 940,
  /** 素材必须过审的标记 */ flags: {textFree: true, people: false, foreignSigns: false, has_rmb: false, has_national_emblem_or_flag: false, religiousBuildings: false},
  /** 音效：收缩中点 whoosh、落定 pop（expand 只在放大中点给 whoosh_expand） */ sfx: {collapse: ['whoosh_gather', 'pop'], expand: ['whoosh_expand']} as Record<KwDir, string[]>,
};
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const sstep = (a: number, b: number, t: number) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const kindOf = (src: string): 'video' | 'image' => (/\.(mp4|mov|webm)$/i.test(src) ? 'video' : 'image');
/** 关键词卡尺寸：宽随字数，水平居中 */
export const cardBox = (word: string): Box => {
  const n = [...word].length, w = KWCARD.pad + KWCARD.thumb.w + KWCARD.gap + n * KWCARD.size + KWCARD.pad + 24;
  return {x: Math.round((1920 - w) / 2), y: KWCARD.top, w, h: KWCARD.h};
};
export const thumbBox = (word: string): Box => { const c = cardBox(word); return {x: c.x + KWCARD.pad, y: c.y + (KWCARD.h - KWCARD.thumb.h) / 2, w: KWCARD.thumb.w, h: KWCARD.thumb.h}; };
export const FULL: Box = {x: 960 - 960 * KWCARD.over, y: 540 - 540 * KWCARD.over, w: 1920 * KWCARD.over, h: 1080 * KWCARD.over};
/** 收缩进度：collapse 0 → 1 = 全屏 → 缩略；expand 反过来（组件统一用 k：0 = 全屏，1 = 卡片态） */
export const kwK = (f: number, land: number, dir: KwDir) => { const p = SMOOTH((f - (land - KWCARD.dur)) / KWCARD.dur); return dir === 'collapse' ? p : 1 - p; };
/** 媒体框：中心线性、宽高按对数插值（缩放速度连续）；圆角随 k */
export const mediaBox = (word: string, k: number): Box & {r: number} => {
  const a = FULL, b = thumbBox(word), lg = (u: number, v: number) => u * Math.pow(v / u, k);
  const w = lg(a.w, b.w), h = lg(a.h, b.h), cx = a.x + a.w / 2 + (b.x + b.w / 2 - a.x - a.w / 2) * k, cy = a.y + a.h / 2 + (b.y + b.h / 2 - a.y - a.h / 2) * k;
  return {x: cx - w / 2, y: cy - h / 2, w, h, r: KWCARD.thumb.r * sstep(.15, .85, k)};
};
/** 卡片底 / 描边透明度、关键词透明度（整词一次出现：collapse 在落定前 2 帧起淡入；expand 在放大开始前淡出） */
export const cardOp = (k: number) => sstep(.35, 1, k);
export const wordOp = (f: number, land: number, dir: KwDir) => dir === 'collapse' ? sstep(land - 2, land - 2 + KWCARD.wordIn, f) : 1 - sstep(land - KWCARD.dur - KWCARD.wordIn, land - KWCARD.dur, f);
/** 关键词在一句台词里念完的帧（cf = 去标点后逐字起始帧）；不在这句里返回 null */
export const kwEndFrame = (line: {text: string; to: number; cf?: number[]}, word: string): number | null => {
  const plain = [...line.text.replace(/[\s，。、！？；：“”‘’（）《》,.!?;:"'()]/g, '')], w = [...word];
  const idx = plain.join('').indexOf(word); if (idx < 0) return null;
  const ci = [...plain.join('').slice(0, idx)].length + w.length;
  return line.cf?.[ci] ?? line.to;
};
/** 音效动作帧（组件帧）：collapse = [收缩中点, 落定]；expand = [放大中点] */
export const kwCues = (land: number, dir: KwDir) => (dir === 'collapse' ? [land - KWCARD.dur / 2, land] : [land - KWCARD.dur / 2]).map(Math.round);
/** 静态检查（plan:check 26 / plan:neg 共用）：返回问题列表 */
export const kwCheck = (o: {word: string; text: string; dir: string; land: number; kwEnd: number | null; landEp: number; visFrom: number; visTo: number; src: string; manifest?: Record<string, unknown> | null; props: Record<string, unknown>}) => {
  const bad: string[] = [], n = [...o.word].length;
  if (!o.word || n > KWCARD.maxChars) bad.push(`关键词「${o.word}」${n} 字，超过 ${KWCARD.maxChars} 字`);
  if (o.word && !o.text.replace(/[\s，。、！？；：,.!?;:]/g, '').includes(o.word)) bad.push(`关键词「${o.word}」不在这一镜台词里（必须取本期文案原词）`);
  if (!KW_DIRS.includes(o.dir as KwDir)) bad.push(`dir=${o.dir} 不是 collapse / expand`);
  if (o.kwEnd != null) { const lag = o.landEp - o.kwEnd; if (lag < 0 || lag > KWCARD.lagMax) bad.push(`落定帧比关键词念完晚 ${lag} 帧（应在 0–${KWCARD.lagMax}）`); }
  if (o.landEp - KWCARD.dur < o.visFrom + KWCARD.pre) bad.push(`落定帧 ${o.landEp} 太早：收缩前全屏画面不足 ${KWCARD.pre} 帧`);
  if (o.landEp + KWCARD.hold > o.visTo) bad.push(`落定帧 ${o.landEp} 太晚：落定后停留不足 ${KWCARD.hold} 帧`);
  const c = cardBox(o.word); if (c.y + c.h >= KWCARD.subTop || c.x < 60 || c.x + c.w > 1860) bad.push(`卡片 ${c.x},${c.y},${c.w}×${c.h} 压到字幕区 / 出安全区`);
  if (!o.manifest) bad.push(`素材 ${o.src} 没在同目录 kwcards.json 里登记（来源 / 审核标记）`);
  else for (const [k, v] of Object.entries(KWCARD.flags)) if (o.manifest[k] !== v) bad.push(`素材 ${o.src} 的 ${k} 应为 ${v}（实际 ${o.manifest[k]}）`);
  const extra = Object.keys(o.props).filter((k) => !['word', 'src', 'kind', 'dir', 'land', 'cueAt', 'cueCats', 'plan'].includes(k));
  if (extra.length) bad.push(`关键词卡不得另加文字 / 参数：${extra.join(', ')}`);
  return bad;
};
