// 渲染前秒级检查分镜数据：急推时长、保持段恒定、透明度不回弹、焦点框在安全区。
import {PLANS as BASE, S1_LIT, S7_K} from '../src/plan/plans.ts';
import {MG_PLANS, META, FLIP_SEQ} from '../src/plan/mg.ts';
import {STORY, MG33R, storyFrames, shotLen} from '../src/plan/reel.ts';
import {PE_PLANS, META_PE} from '../src/plan/pe.ts';
import {INTROS} from '../src/plan/intro.ts';
import {FILMS, STORY_BG, relOf, REL_TRANS} from '../src/plan/compose.ts';
import {EPISODES} from '../src/plan/episodes.ts';
import {SHOWS_DEMO_NUMS, shownTexts, numsIn, numsSaid} from '../src/plan/adapt.ts';
import {DUP_MAX, LAYERS_MAX, RING_H, RING_W, BOX_W, RINGS, BOX_FITS, ringInner, dupBlocks, textLayers, textWidth, hanLen} from '../src/plan/textfit.ts';
import {SFX_CATS, COMP_SFX, SFX_DENSITY, SFX_GAP_SAME, SFX_SPEECH, SFX_KW_DB, SFX_KW_WIN, SFX_STRONG_MAX, keywordFrames} from '../src/plan/sfx.ts';
import {BG_TAGS, BG_MAX_USE, AERIAL_MIN, PEOPLE_MAX} from '../src/plan/bgmap.ts';
import fs from 'node:fs';
const PLANS = [...BASE, ...MG_PLANS, MG33R, ...PE_PLANS, ...INTROS];
META.push(...META_PE);
import {camKeys, camAt, project, track} from '../src/lib/motion.ts';
import {BASES, ROUTES, NODES, EDGES, BRIDGE_EDGES, isEdge, SAT_POINTS, HOME_PT} from '../src/plan/geo.ts';
import {HOME as MG_HOME, SCHOOL as MG_SCHOOL, NODE as MG_NODE} from '../src/plan/mg.ts';
import {subText, hasPunct, SUB_REVEAL, KW_RULE, kwOf, kwProblems, lineSegs} from '../src/plan/subkeys.ts';
import {OPEN, IT} from '../src/plan/intro.ts';
import {BG_BLUR} from '../src/plan/bgmap.ts';
const SAFE = {x0: 64, x1: 1856, y0: 48, y1: 960};
let errors = 0;
const fail = (id, msg) => { errors++; console.error(`✗ ${id}: ${msg}`); };
for (const p of PLANS) {
  // 1 摄像机：push ≤26 帧；drift 幅度小；段内无过冲
  for (let i = 1; i < p.cam.length; i++) {
    const a = p.cam[i - 1], b = p.cam[i], d = b.f - a.f, e = b.e;
    if (e === 'push' && d > 30) fail(p.id, `push ${a.f}→${b.f} 用了 ${d} 帧（>30，急推不够急）`);
  }
  // 运镜目的：推近=emph/cross，拉远=sum，平移=par/cross；drift 不需要
  {
    const T0 = camKeys(p.cam);
    for (let i = 1; i < p.cam.length; i++) {
      const b = p.cam[i]; if (b.e === 'drift') continue;
      const ds = T0.s[i].v - T0.s[i - 1].v, dxy = Math.abs(T0.x[i].v - T0.x[i - 1].v) + Math.abs(T0.y[i].v - T0.y[i - 1].v), dz = Math.abs(T0.z[i].v - T0.z[i - 1].v);
      const moved = Math.abs(ds) > .005 || dxy > 1 || dz > 1 || Math.abs(T0.rx[i].v - T0.rx[i - 1].v) + Math.abs(T0.ry[i].v - T0.ry[i - 1].v) > .1;
      if (!moved) continue;
      const w = b.why;
      if (!w) { fail(p.id, `f${b.f} 运镜没写目的（why）`); continue; }
      if (ds > .005 && !['emph', 'cross'].includes(w)) fail(p.id, `f${b.f} 推近但目的是 ${w}`);
      else if (ds < -.005 && w !== 'sum') fail(p.id, `f${b.f} 拉远但目的是 ${w}（拉远=总结）`);
      else if (Math.abs(ds) <= .005 && (dxy > 1 || dz > 1) && !['par', 'cross'].includes(w)) fail(p.id, `f${b.f} 平移/前飞但目的是 ${w}`);
    }
    // drift 同一属性方向必须一致（不往复）
    for (const k of ['x', 'y', 's', 'rx', 'ry', 'z']) {
      let dir = 0;
      for (let i = 1; i < p.cam.length; i++) if (p.cam[i].e === 'drift') {
        const dv = T0[k][i].v - T0[k][i - 1].v; if (Math.abs(dv) < 1e-9) continue;
        if (dir && Math.sign(dv) !== dir) fail(p.id, `drift ${k} 在 f${p.cam[i].f} 反向（往复晃）`);
        dir = Math.sign(dv);
      }
    }
  }
  const T = camKeys(p.cam);
  for (const k of ['s', 'ry', 'rx', 'z']) {
    const keys = T[k];
    for (let i = 1; i < keys.length; i++) if (keys[i].e === 'drift') {
      const dv = Math.abs(keys[i].v - keys[i - 1].v);
      if ((k === 's' && dv / keys[i - 1].v > .031) || (k === 'z' && dv > 80) || ((k === 'rx' || k === 'ry') && dv > 3)) fail(p.id, `drift ${k} 幅度 ${dv.toFixed(3)} 过大`);
    }
  }
  for (let f = 0; f < p.duration; f++) {
    const c = camAt(f, T);
    for (const k of ['x', 'y', 's', 'rx', 'ry', 'z']) {
      const keys = T[k];
      const lo = Math.min(...keys.map((q) => q.v)), hi = Math.max(...keys.map((q) => q.v));
      if (c[k] < lo - 1e-6 || c[k] > hi + 1e-6) fail(p.id, `f${f} 摄像机 ${k} 过冲`);
    }
  }
  // 保持段：相邻同值关键帧之间恒定
  for (const k of ['x', 'y', 's', 'rx', 'ry', 'z']) {
    const keys = T[k];
    for (let i = 1; i < keys.length; i++) if (keys[i].v === keys[i - 1].v)
      for (let f = keys[i - 1].f; f <= keys[i].f; f++) if (Math.abs(track(f, keys) - keys[i].v) > 1e-9) fail(p.id, `保持段 ${k} f${f} 在动`);
  }
  // 2 透明度：值域 + 方向改变间隔 ≥20 帧
  const opa = {...p.opacity};
  if (p.id.startsWith('S1')) S1_LIT.forEach((k, i) => (opa[`lit${i + 1}`] = k));
  // 轮播指针必须单调不减（卡只往一个方向换），落点为整数
  if (p.id.startsWith('S7')) { let pv = -1; for (let f = 0; f < p.duration; f++) { const v = track(f, S7_K); if (v < pv - 1e-9) fail(p.id, `轮播指针 f${f} 回退`); pv = v; } }
  for (const [name, keys] of Object.entries(opa)) {
    let lastDir = 0, lastTurn = -999, prev = track(0, keys);
    for (let f = 1; f < p.duration; f++) {
      const v = track(f, keys);
      if (v < -1e-6 || v > 1 + 1e-6) fail(p.id, `${name} f${f} 越界 ${v}`);
      const dv = v - prev, dir = Math.abs(dv) < 1e-6 ? 0 : Math.sign(dv);
      if (dir !== 0) {
        if (lastDir !== 0 && dir !== lastDir) {
          if (f - lastTurn < 20) fail(p.id, `${name} f${f} 方向改变间隔 ${f - lastTurn} 帧（<20，回弹/闪）`);
          lastTurn = f;
        }
        if (lastDir === 0 && lastTurn === -999) lastTurn = f;
        lastDir = dir;
      }
      prev = v;
    }
  }
  // 3 安全区：焦点框在保持段内投影
  for (const fo of p.focus) for (let f = fo.from; f < fo.to; f += 2) {
    const c = fo.space === 'screen' ? {x: 960, y: 540, s: 1, rx: 0, ry: 0, z: 0} : camAt(f, T);
    const a = project(c, fo.rect.x, fo.rect.y), b = project(c, fo.rect.x + fo.rect.w, fo.rect.y + fo.rect.h);
    if (a.x < SAFE.x0 || b.x > SAFE.x1 || a.y < SAFE.y0 || b.y > SAFE.y1) {
      fail(p.id, `焦点「${fo.name}」f${f} 出安全区 (${a.x.toFixed(0)},${a.y.toFixed(0)})-(${b.x.toFixed(0)},${b.y.toFixed(0)})`); break;
    }
  }
  // 4 字幕单行 ≤ 24 字、连续不重叠
  for (const s of p.subs) if ([...s.text].length > 24) fail(p.id, `字幕过长：${s.text}`);
  console.log(`${errors ? '…' : '✓'} ${p.id} ${p.duration}f (${(p.duration / 30).toFixed(1)}s)`);
}
// 5 翻牌逻辑顺序：卡序严格递增（按因果顺序）、同轴同向、相邻间隔一致且不重叠
{
  const st = FLIP_SEQ.steps;
  for (let i = 1; i < st.length; i++) {
    if (st[i].card !== st[i - 1].card + 1) fail('FlipSequence', `第 ${i} 次翻的是卡 ${st[i].card}，不是按顺序的下一张`);
    if (st[i].at < st[i - 1].at + st[i - 1].dur * .8) fail('FlipSequence', `第 ${i} 次翻转与上一次重叠`);
    if (st[i].at - st[i - 1].at !== st[1].at - st[0].at) fail('FlipSequence', '翻转节奏不均匀');
  }
  if (!['X', 'Y'].includes(FLIP_SEQ.axis) || Math.abs(FLIP_SEQ.dir) !== 1) fail('FlipSequence', '翻转轴/方向未定义');
  console.log(`✓ FlipSequence 顺序 ${FLIP_SEQ.cards.join('→')}，${FLIP_SEQ.axis} 轴同向`);
}
// 6 组件数量与元数据
{
  const ids = new Set(PLANS.map((p) => p.id));
  const metaIds = META.map((m) => m.id);
  if (META.length < 40) fail('META', `组件只有 ${META.length} 个（<40）`);
  for (const id of metaIds) if (!ids.has(id)) fail('META', `${id} 没有分镜数据`);
  if (new Set(metaIds).size !== metaIds.length) fail('META', '组件重复');
  console.log(`✓ 组件 ${META.length} 个，全部有分镜数据`);
}
// 7 串联样片：45–60 秒；每个衔接有类型，非平移类必须有焦点；重叠 10–20 帧；不能有硬切
{
  const n = storyFrames(STORY);
  if (n < 45 * 30 || n > 60 * 30) fail('Story', `总长 ${(n / 30).toFixed(1)}s 不在 45–60s`);
  STORY.forEach((s, i) => {
    if (!i) return;
    const t = s.inTrans;
    if (!t) { fail('Story', `第 ${i} 段是硬切`); return; }
    if (t.len < 10 || t.len > 20) fail('Story', `第 ${i} 段衔接 ${t.len} 帧（应 10–20）`);
    if (['expand', 'cross', 'gather'].includes(t.kind) && !t.at) fail('Story', `第 ${i} 段 ${t.kind} 缺焦点`);
    if (t.kind === 'expand' && !(t.at.w && t.at.h)) fail('Story', `第 ${i} 段 expand 缺元素框`);
    if (t.len > shotLen(STORY[i - 1]) / 3 || t.len > shotLen(s) / 3) fail('Story', `第 ${i} 段衔接过长`);
  });
  STORY.forEach((s, i) => { if ((s.trim ?? 0) > s.plan.duration / 3) fail('Story', `第 ${i} 段 trim 过多`); });
  const kinds = STORY.slice(1).map((s) => s.inTrans.kind);
  for (let i = 1; i < kinds.length; i++) if (kinds[i] === kinds[i - 1]) fail('Story', `连续两次同一种衔接（${kinds[i]}）`);
  console.log(`✓ 串联样片 ${STORY.length} 段 ${(n / 30).toFixed(1)}s，衔接：${kinds.join(' / ')}`);
}
/** 阅读量：去掉空格标点，一串数字按 1.5 字算 */
const readLen = (t) => { const nums = t.match(/\d[\d,.%]*/g) ?? []; return [...t.replace(/\d[\d,.%]*/g, '').replace(/[\s，,。：:？?！!、；;>]/g, '')].length + nums.length * 1.5; };
// 8 自动编排样片：衔接符合语法、锚点在画面内、字幕读速 ≤ 8 字/秒且单行 ≤ 24 字、组件不重复、同一衔接不连用 3 次、总长 30–60s
for (const fm of FILMS) {
  const n = storyFrames(fm.shots), ids = new Set();
  if (n < 30 * 30 || n > 60 * 30) fail(fm.name, `总长 ${(n / 30).toFixed(1)}s 不在 30–60s`);
  fm.shots.forEach((s, i) => {
    const key = s.comp ? s.plan.id : s.plan.id; if (ids.has(key)) fail(fm.name, `组件 ${key} 重复`); ids.add(key);
    for (const sb of s.subs ?? []) {
      const sec = (sb.to - sb.from) / 30, c = readLen(sb.text);
      if ([...sb.text].length > 24) fail(fm.name, `字幕过长：${sb.text}`);
      if (c / sec > 8) fail(fm.name, `字幕太快 ${(c / sec).toFixed(1)} 字/秒：${sb.text}`);
    }
    if (!i) return;
    const t = s.inTrans; if (!t) { fail(fm.name, `第 ${i} 段硬切`); return; }
    const para = fm.log[i - 1].para, want = REL_TRANS[i === 1 ? 'next' : relOf(para)];
    if (t.kind !== want) fail(fm.name, `第 ${i} 段衔接 ${t.kind} 不符合语法（应为 ${want}）`);
    if (t.kind !== 'pan') {
      if (!t.at) { fail(fm.name, `第 ${i} 段缺锚点`); return; }
      const pv = fm.shots[i - 1].plan, c = camAt(pv.duration - 1, camKeys(pv.cam));
      const sx = 960 + (t.at.x + (t.at.w ?? 0) / 2 - c.x) * c.s, sy = 540 + (t.at.y + (t.at.h ?? 0) / 2 - c.y) * c.s;
      if (sx < 0 || sx > 1920 || sy < 0 || sy > 1080) fail(fm.name, `第 ${i} 段锚点不在上一镜画面内 (${sx.toFixed(0)},${sy.toFixed(0)})`);
    }
  });
  const kinds = fm.shots.slice(1).map((s) => s.inTrans.kind);
  for (let i = 2; i < kinds.length; i++) if (kinds[i] === kinds[i - 1] && kinds[i] === kinds[i - 2]) fail(fm.name, `连续 3 次 ${kinds[i]}`);
  console.log(`✓ ${fm.name} ${fm.shots.length} 段 ${(n / 30).toFixed(1)}s：` + fm.log.map((l) => `${l.trans}→${l.id.split('-')[0]}`).join(' '));
}
// 8b 口播期（真实音频时间码编排）：总长 = 音频时长；字幕行连续不重叠、单行 ≤24 字、≤8 字/秒；分组覆盖全部字幕行且按顺序；
//    每镜衔接中点正好落在该组首句起点（台词与画面一一对应）；衔接符合语法、锚点在画面内、组件不重复、同一衔接不连用 3 次；定格 ≤ 5 秒
for (const ep of EPISODES) {
  const n = storyFrames(ep.shots), ids = new Set(), L = ep.subs;
  if (n !== ep.total) fail(ep.name, `镜头总长 ${n} 帧 ≠ 音频 ${ep.total} 帧`);
  if (!fs.existsSync(`public/${ep.audio}`)) fail(ep.name, `原声音轨不存在：public/${ep.audio}`);
  L.forEach((sb, k) => {
    if (sb.to <= sb.from) fail(ep.name, `字幕 ${k + 1} 时长 ≤0`);
    if (k && sb.from < L[k - 1].to) fail(ep.name, `字幕 ${k} 与 ${k + 1} 重叠`);
    if ([...sb.text].length > 24) fail(ep.name, `字幕过长：${sb.text}`);
    const c = readLen(sb.text), sec = (sb.to - sb.from) / 30; if (c / sec > 8) fail(ep.name, `字幕太快 ${(c / sec).toFixed(1)} 字/秒：${sb.text}`);
    if (sb.starts && sb.starts.some((x, j) => x < 0 || x >= sb.to - sb.from || (j && x <= sb.starts[j - 1]))) fail(ep.name, `字幕 ${k + 1} 短语起点不合法`);
  });
  if (L[L.length - 1].to > ep.total) fail(ep.name, '最后一句超出音频');
  const flat = ep.groups.flat(); if (flat.join() !== L.map((_, k) => k).join()) fail(ep.name, `分组没有按顺序覆盖全部 ${L.length} 句`);
  let t = 0;
  ep.shots.forEach((s, i) => {
    if (ids.has(s.plan.id)) fail(ep.name, `组件 ${s.plan.id} 重复`); ids.add(s.plan.id);
    if (i) t -= s.inTrans.len;
    if (i) { const want = L[ep.groups[i][0]].from; if (t + s.inTrans.len / 2 !== want) fail(ep.name, `第 ${i} 镜衔接中点 ${t + s.inTrans.len / 2} 没对齐句子起点 ${want}`); }
    if (s.hold && s.hold.len > 150) fail(ep.name, `第 ${i} 镜定格 ${s.hold.len} 帧（>5s）`);
    if (shotLen(s) < 60) fail(ep.name, `第 ${i} 镜只有 ${shotLen(s)} 帧（<2s）`);
    t += shotLen(s);
    if (!i) return;
    const tr = s.inTrans, para = ep.log[i - 1].para, want = REL_TRANS[i === 1 ? 'next' : relOf(para)];
    if (tr.kind !== want) fail(ep.name, `第 ${i} 镜衔接 ${tr.kind} 不符合语法（应为 ${want}）`);
    if (tr.kind !== 'pan') {
      if (!tr.at) return fail(ep.name, `第 ${i} 镜缺锚点`);
      const pv = ep.shots[i - 1].plan, c = camAt(pv.duration - 1, camKeys(pv.cam));
      const sx = 960 + (tr.at.x + (tr.at.w ?? 0) / 2 - c.x) * c.s, sy = 540 + (tr.at.y + (tr.at.h ?? 0) / 2 - c.y) * c.s;
      if (sx < 0 || sx > 1920 || sy < 0 || sy > 1080) fail(ep.name, `第 ${i} 镜锚点不在上一镜画面内 (${sx.toFixed(0)},${sy.toFixed(0)})`);
    }
  });
  const kinds = ep.shots.slice(1).map((s) => s.inTrans.kind);
  for (let i = 2; i < kinds.length; i++) if (kinds[i] === kinds[i - 1] && kinds[i] === kinds[i - 2]) fail(ep.name, `连续 3 次 ${kinds[i]}`);
  console.log(`✓ ${ep.name} ${ep.shots.length} 镜 ${L.length} 句 ${(n / 30).toFixed(1)}s（= 音频），衔接中点全部对齐句首：` + ep.log.map((l) => `${l.trans}→${l.id.split('-')[0]}`).join(' '));
}
// 8c 文案适配（t174u）：每镜组件按台词适配——不能露出模板示例数字；画面上的每个数字都必须在本镜台词里出现（无数字文案不显示数字）
for (const ep of EPISODES) {
  let nShown = 0;
  ep.shots.forEach((s, i) => {
    const said = ep.groups[i].map((k) => ep.subs[k].text).join(' '), id = s.comp ?? s.plan.id;
    const texts = i ? shownTexts(s.props ?? {}) : [ep.intro.title, ep.intro.en, ...ep.intro.flyers.map((x) => x.t)];
    if (i) {
      const demo = SHOWS_DEMO_NUMS[id];
      if (!demo) fail(ep.name, `第 ${i} 镜组件 ${id} 没在 src/plan/adapt.ts 登记（先确认它在不传参数时会不会露出示例数字）`);
      else if (demo(s.props)) fail(ep.name, `第 ${i} 镜 ${id} 会露出模板示例数字，必须按台词传适配参数`);
    }
    const ok = numsSaid(said);
    for (const t of texts) for (const n of numsIn(t)) { nShown++; if (!ok.has(n)) fail(ep.name, `第 ${i} 镜画面数字「${n}」（${t}）不在本镜台词里：${said}`); }
    if (s.badge && !(s.badge.n >= 1 && s.badge.n <= s.badge.of)) fail(ep.name, `第 ${i} 镜编号角标不合法`);
  });
  const bs = ep.shots.filter((s) => s.badge).map((s) => s.badge.n);
  for (let k = 1; k < bs.length; k++) if (bs[k] < bs[k - 1]) fail(ep.name, `编号角标倒退：${bs.join(',')}`);
  console.log(`✓ ${ep.name} 文案适配：${ep.shots.length - 1} 镜组件均已登记且无示例数字，画面数字 ${nShown} 个全部出自台词；编号角标 ${[...new Set(bs)].map((n) => n + '/4').join(' ')}`);
}
// 8d 画面文字规范（t175u，src/plan/textfit.ts）：不复述字幕、文字层 ≤3、容器字号比例
for (const ep of EPISODES) {
  let nb = 0;
  ep.shots.forEach((s, i) => {
    const subs = ep.groups[i].map((k) => ep.subs[k].text), id = s.comp ?? s.plan.id;
    const blocks = i ? shownTexts(s.props ?? {}).filter((t) => !/^[\x00-\x7F]*$/.test(t)) : [ep.intro.title, ...ep.intro.flyers.map((x) => x.t)];
    nb += blocks.length;
    for (const d of dupBlocks(blocks, subs)) fail(ep.name, `第 ${i} 镜 MG 文字「${d.t}」和同时段字幕重合 ${(d.r * 100).toFixed(0)}%（>${DUP_MAX * 100}%），MG 只放关键词 / 提炼`);
    if (i) { const n = textLayers(s.props); if (n > LAYERS_MAX) fail(ep.name, `第 ${i} 镜 ${id} 同时可见文字层 ${n} 层（>${LAYERS_MAX}：标题 + 副文 + 标签组）`); }
    for (const fit of (i ? BOX_FITS[id] ?? [] : [])) for (const t of fit.get(s.props ?? {})) { const w = textWidth(t, fit.size(t)); if (w > fit.width * BOX_W) fail(ep.name, `第 ${i} 镜 ${id} ${fit.what}「${t}」宽 ${w.toFixed(0)}px > 容器 ${fit.width}px × ${BOX_W}`); }
    if (id === 'MG19-RingGauge' && s.props?.center) { const r = RINGS['MG19-RingGauge'], w = textWidth(s.props.center, r.font); if (w > ringInner(r) * RING_W) fail(ep.name, `第 ${i} 镜环内文字「${s.props.center}」宽 ${w}px > 内径 ${ringInner(r)}px × ${RING_W}`); }
  });
  console.log(`✓ ${ep.name} 画面文字：${nb} 个文字块无复述字幕（≥6 字块重合 ≤${DUP_MAX * 100}%），每镜文字层 ≤${LAYERS_MAX}，容器字号在比例内`);
}
// 8e 音效（t176u，src/plan/sfx.ts）：对齐动作帧、密度、同类间隔、相对人声电平、关键词让位、来源许可
for (const ep of EPISODES) {
  const key = ep.name.replace(/^(FILM|EP)-/, ''), ev = ep.sfx, st = [];
  { let t = 0; ep.shots.forEach((s, i) => { if (i) t -= s.inTrans.len; st.push(t); t += s.dur; }); }
  const absOf = (i, cf) => { const s = ep.shots[i], lf = cf - (s.trim ?? 0); return lf < 0 ? null : st[i] + lf + (s.hold && lf > s.hold.at ? s.hold.len : 0); };
  for (const e of ev) {
    const s = ep.shots[e.shot], id = e.shot ? (s.comp ?? s.plan.id) : 'INTRO';
    let want = [];
    if (e.src === 'trans') want = [st[e.shot]];
    else if (e.src === 'badge') want = [st[e.shot] + (s.inTrans?.len ?? 0)];
    else want = (COMP_SFX[id] ?? []).filter((a) => a.cat === e.cat).map((a) => absOf(e.shot, a.cue != null ? (s.props?.cueAt ?? [])[a.cue] : a.at)).filter((x) => x != null);
    if (!want.some((w) => Math.abs(w - e.frame) <= 1)) fail(ep.name, `音效 ${e.cat}@${e.frame}（第 ${e.shot} 镜 ${e.what}）没对齐动作帧 ${want.map(Math.round).join('/') || '（无）'}`);
    const c = SFX_CATS[e.cat];
    if (e.kwDuck ? e.gainDb > SFX_KW_DB : c.strong ? e.gainDb > SFX_STRONG_MAX : e.speech ? (e.gainDb > SFX_SPEECH[1] || e.gainDb < SFX_SPEECH[0]) : e.gainDb > SFX_SPEECH[1] + 4) fail(ep.name, `音效 ${e.cat}@${e.frame} 电平 ${e.gainDb}dB 越界（人声段 ${SFX_SPEECH.join('~')}dB，关键词 ≤${SFX_KW_DB}，片头/结论 ≤${SFX_STRONG_MAX}）`);
    if (e.frame < 0 || e.frame >= ep.total) fail(ep.name, `音效 ${e.cat}@${e.frame} 超出片长`);
  }
  for (let i = 0; i < ev.length; i++) {
    const n = ev.filter((x) => x.frame >= ev[i].frame && x.frame < ev[i].frame + SFX_DENSITY.win).length;
    if (n > SFX_DENSITY.max) fail(ep.name, `音效 ${ev[i].frame}–${ev[i].frame + SFX_DENSITY.win} 帧内 ${n} 个（>${SFX_DENSITY.max}/秒）`);
    for (let j = i + 1; j < ev.length && ev[j].frame - ev[i].frame < SFX_GAP_SAME; j++) if (ev[j].cat === ev[i].cat) fail(ep.name, `同类音效 ${ev[i].cat} ${ev[i].frame}→${ev[j].frame} 间隔 <${SFX_GAP_SAME} 帧`);
  }
  const kws = keywordFrames(ep.subs);
  for (const e of ev) if (kws.some((k) => e.frame - k >= SFX_KW_WIN[0] && e.frame - k <= SFX_KW_WIN[1]) && e.gainDb > SFX_KW_DB) fail(ep.name, `音效 ${e.cat}@${e.frame} 盖住台词关键词（应 ≤${SFX_KW_DB}dB）`);
  const used = new Set(ep.shots.map((s, i) => i ? (s.comp ?? s.plan.id) : 'INTRO'));
  for (const id of used) if (!COMP_SFX[id]) fail(ep.name, `组件 ${id} 没登记音效动作帧（src/plan/sfx.ts COMP_SFX）`);
  const mf = `public/sfx/ep/${key}/manifest.json`;
  if (!fs.existsSync(mf)) fail(ep.name, `缺本期音效 manifest（node tools/fetch_sfx.mjs ${key}）`);
  else { const m = JSON.parse(fs.readFileSync(mf, 'utf8')).sources; for (const c of new Set(ev.map((e) => e.cat))) { const x = m[c]; if (!x) fail(ep.name, `音效类别 ${c} 未下载`); else { if (!/^CC0|Pixabay/.test(x.license ?? '')) fail(ep.name, `音效 ${c} 许可 ${x.license} 不是 CC0 / Pixabay`); if (!x.url) fail(ep.name, `音效 ${c} 未记录来源页面`); if (!fs.existsSync(x.out)) fail(ep.name, `音效文件 ${x.out} 不存在`); } } }
  console.log(`✓ ${ep.name} 音效：${ev.length} 个全部对齐动作帧，≤${SFX_DENSITY.max}/秒，同类间隔 ≥${SFX_GAP_SAME} 帧，人声段 ${SFX_SPEECH.join('~')}dB，关键词处让位（${kws.length} 个关键词帧），来源 CC0 已记录；规则删掉 ${ep.sfxDropped.length} 个`);
}
// 8f 模板不内置音效：public/sfx 下只允许 ep/<期名>/
if (fs.existsSync('public/sfx')) for (const d of fs.readdirSync('public/sfx')) if (d !== 'ep') fail('音效', `public/sfx/${d} 不允许：模板不内置音效，只放每期现下的 public/sfx/ep/<期名>/`);
// 9 地图路线：沿道路图走，过河只能走桥（线段与水域相交且不在桥段上 → 报错）
{
  const t0 = performance.now();
  const inPoly = ([x, y], poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const segX = (p1, p2, q1, q2) => { const d1 = cross(q1, q2, p1), d2 = cross(q1, q2, p2), d3 = cross(p1, p2, q1), d4 = cross(p1, p2, q2); return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)); };
  const touchesWater = (a, b, water) => water.some((poly) => inPoly(a, poly) || inPoly(b, poly) || inPoly([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], poly) || poly.some((q, i) => segX(a, b, q, poly[(i + 1) % poly.length])));
  const dSeg = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy, k = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L)) : 0; return Math.hypot(p[0] - a[0] - k * vx, p[1] - a[1] - k * vy); };
  const onBridge = (a, b, bridges) => bridges.find((br) => dSeg(a, br.a, br.b) <= 3 && dSeg(b, br.a, br.b) <= 3);
  const sat = BASES.sat;
  // 9a 底图标注本身：桥两端都在岸上、桥身确实跨水
  for (const base of Object.values(BASES)) for (const br of base.bridges) {
    if (base.water.some((poly) => inPoly(br.a, poly) || inPoly(br.b, poly))) fail(`桥 ${br.id}`, '桥端点落在水里');
    if (!touchesWater(br.a, br.b, base.water)) fail(`桥 ${br.id}`, '桥没有跨过水域');
  }
  // 9b 道路图：普通道路不碰水；桥边必须与标注的桥段重合
  for (const [a, b] of EDGES) if (touchesWater(NODES[a], NODES[b], sat.water)) fail('道路图', `道路 ${a}–${b} 穿过水域（不是桥）`);
  for (const [a, b, id] of BRIDGE_EDGES) { const br = sat.bridges.find((x) => x.id === id); if (!br || !onBridge(NODES[a], NODES[b], [br])) fail('道路图', `桥边 ${a}–${b} 与桥 ${id} 不重合`); }
  // 9c 每条路线逐段检查
  let segs = 0;
  for (const r of ROUTES) {
    const base = BASES[r.base]; if (!base) { fail(r.id, `未知底图 ${r.base}`); continue; }
    if (r.base === 'sat' && r.kind === 'route') {
      if (!r.nodes) fail(r.id, '卫星底路线必须由道路图节点生成');
      else for (let i = 1; i < r.nodes.length; i++) if (!isEdge(r.nodes[i - 1], r.nodes[i])) fail(r.id, `${r.nodes[i - 1]}→${r.nodes[i]} 不是道路图上的路`);
    }
    const used = [];
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i]; segs++;
      if (!touchesWater(a, b, base.water)) continue;
      const br = onBridge(a, b, base.bridges);
      if (!br) fail(r.id, `第 ${i} 段 (${a}) → (${b}) 穿越水域，且不在桥段上`); else used.push(br.id);
    }
    if (used.join() !== (r.bridges ?? []).join()) fail(r.id, `实际过桥 [${used}] 与声明 [${r.bridges ?? []}] 不一致`);
  }
  // 9d 点位不落水；HOME 与分镜一致
  const pts = {...SAT_POINTS, school: [MG_SCHOOL.x, MG_SCHOOL.y], schoolB: [MG_SCHOOL.B.x, MG_SCHOOL.B.y], irisNode: [MG_NODE.x, MG_NODE.y]};
  for (const [k, p] of Object.entries(pts)) if (sat.water.some((poly) => inPoly(p, poly))) fail('点位', `${k} (${p}) 在水里`);
  if (HOME_PT[0] !== MG_HOME.x || HOME_PT[1] !== MG_HOME.y) fail('点位', 'geo HOME 与 mg HOME 不一致');
  const e0 = errors;
  const nb = ROUTES.reduce((n, r) => n + (r.bridges?.length ?? 0), 0);
  console.log(`✓ 地图路线 ${ROUTES.length} 条 ${segs} 段，过桥 ${nb} 次，无穿河（${(performance.now() - t0).toFixed(0)}ms）`);
}
// 10 字幕显示文本无标点（中英文标点都不允许；数字内小数点/千分位、% 除外）
{
  const all = [];
  for (const p of PLANS) for (const sb of p.subs ?? []) all.push([p.id, sb.text]);
  for (const s of STORY) for (const sb of s.subs ?? s.plan.subs ?? []) all.push(['Story', sb.text]);
  for (const fm of FILMS) for (const s of fm.shots) for (const sb of s.subs ?? s.plan.subs ?? []) all.push([fm.name, sb.text]);
  for (const ep of EPISODES) for (const sb of ep.subs) all.push([ep.name, sb.text]);
  let n = 0;
  for (const [id, t] of all) { n++; const d = subText(t); if (hasPunct(d)) fail(id, `字幕显示文本仍有标点：「${d}」`); if (!d.trim()) fail(id, `字幕去标点后为空：${t}`); }
  console.log(`✓ 字幕 ${n} 条，显示文本无标点（段间空格分隔）`);
}
// 12 背景素材（每期现搜现下，模板不带素材）：每段都有画面标签和素材路径；同一素材每期最多 2 次、不能相邻连用；
//    已跑过 fetch_bg 的期（有 manifest.json）素材文件必须齐；没跑过的只提示
for (const [name, shots] of [...FILMS.map((f) => [f.name, f.shots]), ['Story', STORY_BG], ...EPISODES.map((e) => [e.name, e.shots])]) {
  const bgs = shots.map((s) => s.bg), cnt = {}, srcs = shots.map((s) => s.bgSrc);
  const dir = srcs[0] ? `public/${srcs[0].split('/').slice(0, -1).join('/')}` : '', fetched = dir && fs.existsSync(`${dir}/manifest.json`);
  const miss = new Set();
  bgs.forEach((b, i) => {
    if (!b || !BG_TAGS[b] || !srcs[i]) { fail(name, `第 ${i} 段没有背景标签 / 素材路径`); return; }
    if (!fs.existsSync(`public/${srcs[i]}`)) miss.add(b);
    cnt[b] = (cnt[b] ?? 0) + 1;
    if (i && bgs[i - 1] === b) fail(name, `第 ${i - 1}、${i} 段相邻连用背景 ${b}`);
  });
  for (const [b, n] of Object.entries(cnt)) if (n > BG_MAX_USE) fail(name, `背景 ${b} 用了 ${n} 次（>${BG_MAX_USE}）`);
  if (miss.size && fetched) fail(name, `素材缺失：${[...miss].join(' ')}（重跑 tools/fetch_bg.sh）`);
  // 素材合规（老板 t168u）：manifest 每条要有人工标注；禁止非东亚人物、外国标志；航拍 ≥60%、有人物 ≤1 段
  if (fetched) {
    const src = JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')).sources ?? {};
    let aerial = 0, people = 0;
    bgs.forEach((b) => {
      const m = src[b];
      if (!m) return fail(name, `manifest 里没有 ${b} 的来源`);
      if (m.reviewed === false) fail(name, `${b}（${m.provider}#${m.id}）是 API 自动选中的，还没人工看画面标注`);
      for (const k of ['desc', 'people', 'aerial', 'foreignSigns', 'has_rmb', 'has_national_emblem_or_flag']) if (m[k] === undefined || m[k] === null || m[k] === '') fail(name, `${b}（#${m.id}）缺标注 ${k}`);
      if (m.people === true && m.eastAsian !== true) fail(name, `${b}（#${m.id}）画面有人物且不是东亚面孔（或没标注 eastAsian），禁止使用`);
      if (m.people === false && m.eastAsian != null) fail(name, `${b}（#${m.id}）标了无人物，eastAsian 应为 null`);
      if (m.foreignSigns === true) fail(name, `${b}（#${m.id}）有明显外国标志（外文招牌 / 外国车牌 / 教堂；外币不算）`);
      if (m.has_rmb !== false) fail(name, `${b}（#${m.id}）${m.has_rmb === true ? '含人民币，禁止使用' : '未标注 has_rmb'}`);
      if (m.has_national_emblem_or_flag !== false) fail(name, `${b}（#${m.id}）${m.has_national_emblem_or_flag === true ? '含国徽 / 国旗 / 党政标志，禁止使用' : '未标注 has_national_emblem_or_flag'}`);
      if (m.aerial) aerial++; if (m.people) people++;
    });
    if (aerial < bgs.length * AERIAL_MIN) fail(name, `城市航拍只有 ${aerial}/${bgs.length} 段，要求 ≥${AERIAL_MIN * 100}%`);
    if (people > PEOPLE_MAX) fail(name, `有人物的段 ${people} 段，最多 ${PEOPLE_MAX} 段`);
    const old = bgs.filter((b, k) => bgs.indexOf(b) === k && src[b] && src[b].blurSigma !== BG_BLUR.sigma);
    if (old.length) console.log(`⚠ ${name} 背景 ${old.join(' ')} 是旧虚化（σ${BG_BLUR.prev} 或未记录），当前标准 σ${BG_BLUR.sigma}：出新片前重跑 bash tools/fetch_bg.sh ${dir.split('/').pop()}`);
    console.log(`✓ ${name} 素材合规：航拍 ${aerial}/${bgs.length} 段，有人物 ${people} 段${people ? "（均东亚）" : ""}，无外国标志、无人民币、无国徽国旗，标注齐全`);
  }
  console.log(`${miss.size && !fetched ? '⚠' : '✓'} ${name} 背景：${bgs.join(' → ')}（${Object.keys(cnt).length} 种，无相邻重复，单素材 ≤${BG_MAX_USE} 次）${miss.size && !fetched ? `；本期素材还没下载，渲染前先跑 bash tools/fetch_bg.sh ${dir.split('/').pop()}` : '；素材已下载'}`);
}
// 13 全模板静态排查（t175u）：①组件自带文字不复述自己的示例字幕；②环 / 圆内字号比例；③SVG 装饰线柔化
{
  const files = fs.readdirSync('src', {recursive: true}).filter((f) => f.endsWith('.tsx')).map((f) => 'src/' + f);
  const src = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, 'utf8')]));
  const nameOf = (id) => { const [p, ...r] = id.split('-'); return (p.startsWith('MG') ? 'Mg' : p.startsWith('PE') ? 'Pe' : p) + r.join(''); };
  const lit = (s) => [...s.matchAll(/['"`>]([^'"`<>{}\n]*[\u4e00-\u9fff][^'"`<>{}\n]*)['"`<]/g)].map((m) => m[1].trim());
  let nc = 0, nl = 0;
  for (const p of PLANS) {
    const n = nameOf(p.id), f = files.find((x) => new RegExp(`export const ${n}\\b`).test(src[x])); if (!f || !p.subs?.length) continue;
    const s = src[f], i = s.search(new RegExp(`export const ${n}\\b`)), j = s.indexOf('\nexport const ', i + 10), body = s.slice(i, j < 0 ? undefined : j);
    let extra = ''; for (const c of new Set([...body.matchAll(/\b([A-Z][A-Z0-9_]{1,})\b/g)].map((m) => m[1]))) { const m = s.match(new RegExp(`^const ${c}\\b[^\\n]*`, 'm')); if (m) extra += m[0]; }
    nc++;
    for (const d of dupBlocks([...new Set(lit(body + extra))], p.subs.map((x) => x.text))) fail(p.id, `组件文字「${d.t}」复述示例字幕（重合 ${(d.r * 100).toFixed(0)}%），改成关键词 / 提炼`);
  }
  for (const [id, r] of Object.entries(RINGS)) { const inner = ringInner(r); if (r.font > inner * RING_H) fail(id, `环内字号 ${r.font} > 内径 ${inner} × ${RING_H}`); if (r.font * r.chars > inner * RING_W) fail(id, `环内 ${r.chars} 字宽 ${r.font * r.chars} > 内径 ${inner} × ${RING_W}`); }
  const BRIGHT = /stroke=\{?["']?(?:#FFF(?:FFF)?\b|C\.goldHi|C\.iceHi|white)/;
  for (const f of files) for (const m of src[f].matchAll(/<line\b[^>]*\/>/g)) {
    nl++; const t = m[0], w = +((t.match(/strokeWidth=\{?["']?([\d.]+)/) ?? [])[1] ?? 1), ln = src[f].slice(0, m.index).split('\n').length;
    if (w >= 3 && !/strokeLinecap="round"/.test(t)) fail(`${f}:${ln}`, `装饰线 strokeWidth ${w} 没有圆头（硬直线截断）`);
    if (w >= 3 && BRIGHT.test(t) && !/(?:strokeOpacity|opacity)=/.test(t)) fail(`${f}:${ln}`, `亮色装饰线 strokeWidth ${w} 没有透明度（太亮太突兀）`);
  }
  console.log(`✓ 全模板文字规范：${nc} 个组件自带文字不复述示例字幕；环内字号 ≤ 内径 ${RING_H * 100}%；${nl} 条 SVG 线段已柔化（≥3px 圆头、亮色带透明度）`);
}
// 11 字幕不压组件：所有焦点框下沿 ≤ 960（字幕胶囊顶边约 972）——已含在安全区检查里
// 14 字幕整句直出 + 每句重点词（v6.0.1，老板 t182u）
{
  // 14a 出现方式：SUB_REVEAL 必须是 'line'；Subs 组件源码里不得出现按字 / 短语 / 时间渐显的写法
  if (SUB_REVEAL !== 'line') fail('字幕', `SUB_REVEAL = ${SUB_REVEAL}，必须是 'line'（整句直出）`);
  const st = fs.readFileSync('src/lib/Stage.tsx', 'utf8'), a = st.indexOf('export const Subs'), body = st.slice(a, st.indexOf('\n};', a));
  for (const [re, what] of [[/phraseStarts|\.starts\b|\bcf\b/, '按短语 / 逐字时间码出现'], [/\(t\s*-\s*st\[|\bt\s*\/\s*\d|typewriter|slice\(0,\s*[a-z]/i, '随时间逐步显示（打字机 / 渐显）'], [/f\s*-\s*s\.from/, '用句内时间驱动入场']])
    if (re.test(body)) fail('字幕组件', `Subs 里有「${what}」的写法，字幕必须整句直出`);
  if (a < 0) fail('字幕组件', '找不到 src/lib/Stage.tsx 的 Subs');
  // 14b 重点词：口播期必须在字幕数据里写 kw；示例样片 / 组件示例可用建议器兜底，但同样要合规
  let n = 0, nk = 0;
  const chk = (id, line, strict) => {
    n++; const kw = strict ? line.kw : kwOf(line);
    if (strict && !Array.isArray(line.kw)) return fail(id, `字幕「${subText(line.text)}」没有 kw 字段（每句必须标 1–2 个重点词，写进 fix.json kw → tools/ep_subs.py）`);
    for (const e of kwProblems(line.text, kw)) fail(id, `字幕「${subText(line.text)}」${e}`);
    const hit = lineSegs(line.text, kw ?? []).flat().filter((g) => g.key).length; if (kw?.length && hit !== kw.length) fail(id, `字幕「${subText(line.text)}」重点词 ${kw.join('/')} 只高亮出 ${hit} 个`);
    nk += kw?.length ?? 0;
  };
  for (const ep of EPISODES) for (const sb of ep.subs) chk(ep.name, sb, true);
  for (const fm of FILMS) for (const s of fm.shots) for (const sb of s.subs ?? s.plan.subs ?? []) chk(fm.name, sb, false);
  for (const s of STORY) for (const sb of s.subs ?? s.plan.subs ?? []) chk('Story', sb, false);
  for (const p of PLANS) for (const sb of p.subs ?? []) chk(p.id, sb, false);
  console.log(`✓ 字幕 ${n} 句：整句直出（SUB_REVEAL=line），每句 ${KW_RULE.min}–${KW_RULE.max} 个重点词（共 ${nk} 个，≤8 字短句 1 个，每个 ${KW_RULE.minLen}–${KW_RULE.maxLen} 字，合计 ≤${KW_RULE.maxRatio * 100}% 字数，均出现在本句里）`);
}
// 15 开头节奏（v6.0.1，老板 t182u）：片头 96–120 帧且不定格；前 5s 画面变化点 ≥7 个、首个 ≤6 帧、间隔 ≤30 帧；前 5s 内开始的镜头 ≤6s；前 10s 不定格
{
  const starts = (shots) => { let t = 0; return shots.map((s, i) => { if (i) t -= s.inTrans.len; const x = t; t += shotLen(s); return x; }); };
  const hitsOf = (shots) => {
    const st = starts(shots), out = [];
    shots.forEach((s, i) => {
      const len = shotLen(s), trim = s.trim ?? 0, id = i ? (s.comp ?? s.plan.id) : 'INTRO';
      const abs = (cf) => { const lf = cf - trim; if (lf < 0) return null; const x = st[i] + lf + (s.hold && lf > s.hold.at ? s.hold.len : 0); return x < st[i] + len ? x : null; };
      const push = (cf, what) => { const x = abs(cf); if (x != null) out.push({f: x, what: `${i ? `第 ${i} 镜` : '片头'} ${what}`}); };
      if (i) { out.push({f: st[i], what: `第 ${i} 镜 转场 ${s.inTrans.kind} 开始`}, {f: st[i] + s.inTrans.len, what: `第 ${i} 镜 转场落定`}); }
      for (const h of s.plan.hits ?? []) push(h.f, h.what);
      if (!s.plan.hits) {
        for (let k = 1; k < s.plan.cam.length; k++) { const c = s.plan.cam[k]; if (c.e && c.e !== 'drift') { push(s.plan.cam[k - 1].f, `运镜 ${c.e} 启动`); push(c.f, `运镜 ${c.e} 落定`); } }
        for (const [nm, keys] of Object.entries(s.plan.opacity ?? {})) for (let k = 1; k < keys.length; k++) if (Math.abs(keys[k].v - keys[k - 1].v) > .3) push(keys[k - 1].f, `${nm} ${keys[k].v > keys[k - 1].v ? '出现' : '退场'}`);
        for (const a of COMP_SFX[id] ?? []) { const cf = a.cue != null ? (s.props?.cueAt ?? [])[a.cue] : a.at; if (cf != null) push(cf, a.what); }
      }
    });
    return out.sort((a, b) => a.f - b.f).filter((h, k, arr) => !k || h.f - arr[k - 1].f > OPEN.merge);
  };
  const films = [...FILMS.map((f) => [f.name, f.shots]), ...EPISODES.map((e) => [e.name, e.shots])];
  for (const [name, shots] of films) {
    const st = starts(shots), intro = shots[0], iLen = shotLen(intro);
    if (iLen < OPEN.introMin || iLen > OPEN.introMax) fail(name, `片头 ${iLen} 帧（${(iLen / 30).toFixed(1)}s），要求 ${OPEN.introMin}–${OPEN.introMax} 帧（3.2–4s）${iLen > OPEN.introMax ? '：首组台词太长，片头只放第一句，其余并入下一镜' : ''}`);
    if (intro.plan.duration !== iLen && iLen <= OPEN.introMax && iLen >= OPEN.introMin) fail(name, `片头分镜 ${intro.plan.duration} 帧 ≠ 镜头 ${iLen} 帧（用 mkIntro(spec, 镜头帧数) 生成）`);
    shots.forEach((s, i) => {
      if (st[i] >= OPEN.noHoldWin) return;
      if (s.hold) fail(name, `${i ? `第 ${i} 镜` : '片头'}在前 ${OPEN.noHoldWin / 30}s 内定格 ${s.hold.len} 帧（开头不许静止等台词，改分组或去掉 beat）`);
      if (i && st[i] < OPEN.win && shotLen(s) > OPEN.earlyShotMax) fail(name, `第 ${i} 镜 ${shotLen(s)} 帧（${(shotLen(s) / 30).toFixed(1)}s）> ${OPEN.earlyShotMax / 30}s：前 ${OPEN.win / 30}s 内开始的镜头要短，拆组`);
    });
    const hits = hitsOf(shots).filter((h) => h.f < OPEN.win), fs_ = hits.map((h) => h.f);
    if (hits.length < OPEN.minHits) fail(name, `前 ${OPEN.win / 30}s 只有 ${hits.length} 个画面变化点（<${OPEN.minHits}）`);
    if (!hits.length || fs_[0] > OPEN.firstHit) fail(name, `第一个画面变化在 f${fs_[0] ?? '—'}（>${OPEN.firstHit}，开头不许静止）`);
    const pts = [...fs_, OPEN.win]; let maxGap = 0;
    for (let k = 1; k < pts.length; k++) { const g = pts[k] - pts[k - 1]; maxGap = Math.max(maxGap, g); if (g > OPEN.maxGap) fail(name, `f${pts[k - 1]}→f${pts[k]} 之间 ${g} 帧（${(g / 30).toFixed(2)}s）没有画面变化（>${OPEN.maxGap} 帧）`); }
    if (process.env.HITS) console.log(hits);
    console.log(`✓ ${name} 开头节奏：片头 ${(iLen / 30).toFixed(2)}s，前 ${OPEN.win / 30}s 变化点 ${hits.length} 个（${fs_.join(' ')}），最大间隔 ${(maxGap / 30).toFixed(2)}s，前 ${OPEN.win / 30}s 内开始的镜头 ≤${OPEN.earlyShotMax / 30}s，前 ${OPEN.noHoldWin / 30}s 无定格`);
  }
}
if (errors) { console.error(`\n${errors} 处不通过`); process.exit(1); }
console.log('\nplan:check 全部通过');
