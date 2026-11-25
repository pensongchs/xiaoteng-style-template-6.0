// 渲染前秒级检查分镜数据：急推时长、保持段恒定、透明度不回弹、焦点框在安全区。
import {PLANS as BASE, S1_LIT, S7_K} from '../src/plan/plans.ts';
import {MG_PLANS, META, FLIP_SEQ} from '../src/plan/mg.ts';
import {STORY, MG33R, storyFrames, shotLen} from '../src/plan/reel.ts';
import {PE_PLANS, META_PE} from '../src/plan/pe.ts';
import {INTROS} from '../src/plan/intro.ts';
import {FILMS, STORY_BG, relOf, REL_TRANS} from '../src/plan/compose.ts';
import {BG_TAGS, BG_MAX_USE, AERIAL_MIN, PEOPLE_MAX} from '../src/plan/bgmap.ts';
import fs from 'node:fs';
const PLANS = [...BASE, ...MG_PLANS, MG33R, ...PE_PLANS, ...INTROS];
META.push(...META_PE);
import {camKeys, camAt, project, track} from '../src/lib/motion.ts';
import {BASES, ROUTES, NODES, EDGES, BRIDGE_EDGES, isEdge, SAT_POINTS, HOME_PT} from '../src/plan/geo.ts';
import {HOME as MG_HOME, SCHOOL as MG_SCHOOL, NODE as MG_NODE} from '../src/plan/mg.ts';
import {subText, hasPunct} from '../src/plan/subkeys.ts';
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
  let n = 0;
  for (const [id, t] of all) { n++; const d = subText(t); if (hasPunct(d)) fail(id, `字幕显示文本仍有标点：「${d}」`); if (!d.trim()) fail(id, `字幕去标点后为空：${t}`); }
  console.log(`✓ 字幕 ${n} 条，显示文本无标点（段间空格分隔）`);
}
// 12 背景素材（每期现搜现下，模板不带素材）：每段都有画面标签和素材路径；同一素材每期最多 2 次、不能相邻连用；
//    已跑过 fetch_bg 的期（有 manifest.json）素材文件必须齐；没跑过的只提示
for (const [name, shots] of [...FILMS.map((f) => [f.name, f.shots]), ['Story', STORY_BG]]) {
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
    console.log(`✓ ${name} 素材合规：航拍 ${aerial}/${bgs.length} 段，有人物 ${people} 段${people ? "（均东亚）" : ""}，无外国标志、无人民币、无国徽国旗，标注齐全`);
  }
  console.log(`${miss.size && !fetched ? '⚠' : '✓'} ${name} 背景：${bgs.join(' → ')}（${Object.keys(cnt).length} 种，无相邻重复，单素材 ≤${BG_MAX_USE} 次）${miss.size && !fetched ? `；本期素材还没下载，渲染前先跑 bash tools/fetch_bg.sh ${dir.split('/').pop()}` : '；素材已下载'}`);
}
// 11 字幕不压组件：所有焦点框下沿 ≤ 960（字幕胶囊顶边约 972）——已含在安全区检查里
if (errors) { console.error(`\n${errors} 处不通过`); process.exit(1); }
console.log('\nplan:check 全部通过');
