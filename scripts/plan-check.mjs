// 渲染前秒级检查分镜数据：急推时长、保持段恒定、透明度不回弹、焦点框在安全区。
import {PLANS as BASE, S1_LIT, S7_K} from '../src/plan/plans.ts';
import {MG_PLANS, META, FLIP_SEQ} from '../src/plan/mg.ts';
import {STORY, MG33R, storyFrames, shotLen} from '../src/plan/reel.ts';
import {PE_PLANS, META_PE} from '../src/plan/pe.ts';
import {INTROS} from '../src/plan/intro.ts';
import {FILMS, STORY_BG, relOf, REL_TRANS, LEXICON} from '../src/plan/compose.ts';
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
import {BG_BLUR, SCENE_MIN, SCENE_MAP, BG_REQUIRED_TAGS, BG_TAGS as BGT} from '../src/plan/bgmap.ts';
import {OUTRO_LOOK, estLuma, outroRatio} from '../src/plan/outro.ts';
import {HOOK, hookEnd, hookTier, hookCandidates, dupWith, HOOK_DUP_MAX, isPlaceholder, PLACEHOLDER_RE, LABEL, labelTokens, derived, CTA_RE, OUTRO, SIGNOFF_RE} from '../src/plan/script.ts';
import {OUTRO_ID} from '../src/plan/outro.ts';
import {SFX_PEAK_TOL, peakFrames, crossingFrame, kwDuckDb, SFX_SOFT_DUCK} from '../src/plan/sfx.ts';
import {BRAND} from '../src/brand.ts';
import {phraseTexts} from '../src/plan/subkeys.ts';
import {MOVES, MOVE_RULE, CAM_EASE, SHOT_MOVES, SHOT_RULE, shotMoveAt, sampleMove, pickMoves, PHOTO_COMPS} from '../src/plan/camfx.ts';
import {CLEAR} from '../src/plan/clear.ts';
import {GLOW, GLOW_RULE, GLOW_COLORS} from '../src/plan/glow.ts';
import {typeOf, transSlots} from '../src/plan/compose.ts';
import {epKey} from '../src/plan/bgmap.ts';
import {C} from '../src/theme.ts';
import {scanPhotoComps} from '../tools/photo_scan.mjs';
import {GOLD_FN, GLINT, ONSET, GLINT_RULE, GLINT_TIER, GLINT_MAJOR, tierOf, glintWindow, glintCheck, glintEpFrames} from '../src/plan/glint.ts';
import {ART, IMG_EXT} from '../src/plan/art.ts';
import {TZ, TZ_ID, tzCheck, tzLayout, tzK, tzWorld} from '../src/plan/titlezoom.ts';
import {AUTO, KW_NOUNS, DEMO_KEYWORDS, isVisualNoun, nounsIn, titleOf, OPENER_RE, CONCLUDE_RE} from '../src/plan/autoplace.ts';
import {epStarts} from '../src/plan/compose.ts';
import {KWCARD, KWCARD_ID, KW_DIRS, cardBox, mediaBox, kwK, kwEndFrame, kwCheck, kwCues} from '../src/plan/kwcard.ts';
const isOutro = (s) => s.plan.id === OUTRO_ID;
// 反例注入（只给 scripts/plan-neg.mjs 用）：PLAN_NEG=<用例> 时先把一处数据改坏，再跑全部检查，必须报出对应错误
if (process.env.PLAN_NEG) {
  const F = FILMS[0], E = EPISODES[0], T = E ?? F, body = (x) => x.shots.filter((s, i) => i && !isOutro(s));
  const NEG = {
    hook_missing: () => { F.hook = undefined; },
    hook_long: () => { F.hook = {...F.hook, text: '首付三成要九十六万手里只有六十六万'}; },
    hook_not_verbatim: () => { F.hook = {...F.hook, text: '首付缺口三十万'}; F.intro.hookCard = F.hook.text; },
    hook_dup_subtitle: () => { F.hook = {text: '首付差 30 万这套房', line: 0}; F.intro.hookCard = F.hook.text; },
    hook_low_tier: () => { F.hook = {text: '利率降 0.5%', line: 5}; F.intro.hookCard = F.hook.text; },
    hook_cta: () => { F.hook = {...F.hook, text: '点赞收藏还差 30 万'}; },
    hook_not_in_plan: () => { if (E) E.planned.hook = false; },
    sfx_peak_off: () => { const e = E?.sfx.find((x) => x.src === 'trans'); if (e) e.frame += 3; },
    sfx_old_start: () => { const e = E?.sfx.find((x) => x.src === 'trans'); if (e) { e.frame = e.anchor - 8; } },
    sfx_peak_mismatch: () => { if (E) E.sfxPeaks = {...E.sfxPeaks, whoosh_cross: (E.sfxPeaks?.whoosh_cross ?? 0) + .2}; },
    sfx_too_loud: () => { const e = E?.sfx.find((x) => x.cat === 'whoosh_pan' || x.cat === 'shimmer'); if (e) { e.gainDb = -14; e.kwDuck = false; e.speech = true; } },
    label_placeholder: () => { const s = body(T).find((x) => x.props); s.props = {...s.props, kicker: '因素一'}; },
    label_not_derived: () => { if (E) { const s = body(E)[1]; s.props = {...s.props, steps: ['学区划片', ...(s.props.steps ?? []).slice(1)]}; } },
    bg_low_match: () => { body(T).forEach((s) => { s.bgMatch = {by: 'fallback', reason: '测试'}; }); },
    bg_no_record: () => { body(T)[0].bgMatch = undefined; },
    outro_missing: () => { F.outro = undefined; },
    outro_cta: () => { F.outro = {...F.outro, text: '记得关注下期更精彩'}; },
    outro_long: () => { F.outro = {...F.outro, text: '首付不够的话先把月供算清楚再决定要不要出手'}; },
    outro_not_derived: () => { F.outro = {...F.outro, text: '明天去看海边别墅'}; },
    outro_bad_kind: () => { F.outro = {...F.outro, kind: 'follow'}; },
    tagline_cta: () => { BRAND.tagline = '关注我 每天一个买房知识'; },
    outro_dark_lift: () => { const o = T.shots[T.shots.length - 1]; o.props = {...o.props, lift: .8}; },
    outro_dark_veil: () => { OUTRO_LOOK.veil = [.42, .68]; },
    outro_dark_luma: () => { if (E?.bgLuma) { const o = E.shots[E.shots.length - 1]; E.bgLuma = {...E.bgLuma, [o.bg]: 8}; } },
    bg_religious: () => {}, bg_religious_unlabeled: () => {},
    lexicon_sentence: () => { LEXICON.push({re: /首付不够的时候要先看三个关键要点/, id: 'MG38'}); },
    // v6.0.3 清晰航拍穿插 / 运镜预设 / 光效
    clear_too_long: () => { const s = E?.shots.find((x) => x.clear); if (s) s.clear = {...s.clear, len: 150}; },
    clear_early: () => { CLEAR.notBefore = 1200; },
    clear_on_action: () => {}, clear_unreviewed: () => {}, clear_luma: () => {},
    clear_not_aerial: () => { const s = E?.shots.find((x) => x.clear); if (s) BGT[s.bg] = {...BGT[s.bg], kind: 'street'}; },
    clear_pin_subzone: () => { const s = E?.shots.find((x) => x.clear); if (s) s.clear = {...s.clear, pins: [{...s.clear.pins[0], y: 1000}]}; },
    clear_pin_label: () => { const s = E?.shots.find((x) => x.clear); if (s) s.clear = {...s.clear, pins: [{...s.clear.pins[0], label: '学区划片'}]}; },
    clear_none: () => { E?.shots.forEach((x) => { delete x.clear; }); },
    move_repeat: () => { T.shots[2].move = T.shots[1].move; },
    move_kind_mismatch: () => { const s = T.shots.find((x, i) => i && x.inTrans?.kind === 'cross'); s.move = 'pan.swing'; },
    move_len: () => { const s = T.shots.find((x, i) => i && x.inTrans?.kind === 'cross'); s.inTrans = {...s.inTrans, len: 40}; },
    move_ease: () => { MOVES['z.dolly'].ease = 'linear'; },
    move_jump: () => { MOVE_RULE.maxStep.lnS = .01; },
    move_velocity: () => { MOVE_RULE.vRatioMin = 1.01; },
    shotmove_over: () => { SHOT_MOVES.pushIn.s = .12; },
    shotmove_repeat: () => { const b = T.shots.filter((x, i) => i && !isOutro(x)); b[1].shotMove = b[0].shotMove; },
    photo_list: () => { PHOTO_COMPS.push('MG99-Fake'); },
    glow_alpha: () => { GLOW.sweep.alpha = .6; },
    glow_color: () => { GLOW_COLORS.gold = '#FF3B30'; },
    glow_period: () => { GLOW.sweep.every = 30; },
    // v6.0.3 t190u 重点卡扫光触发 / 图片素材无文字
    glint_late: () => { GLINT['MG33-QuoteCard'][0] = 500; },
    glint_never: () => { GLINT['MG33-QuoteCard'][0] = -1; },
    glint_src_missing: () => {}, glint_unknown: () => {},
    // v6.0.3 t196u 只有大卡扫光
    glint_minor_marked: () => { GLINT_TIER['S1-ThreeFactors'].glint = 'major'; }, glint_major_small: () => { GLINT_TIER['MG33-QuoteCard'].w = 400; },
    glint_tier_missing: () => { delete GLINT_TIER['MG14-Drawer']; }, glint_minor_in_table: () => { GLINT['S7-Carousel'] = ONSET['S7-Carousel']; },
    glint_minor_src: () => {}, glint_raw_src: () => {}, glint_photo_small: () => {},
    art_has_text: () => { ART['floorplan.png'] = {...ART['floorplan.png'], hasText: true}; },
    art_unregistered: () => { delete ART['mortgage.jpg']; },
    // v6.0.3 t191u 规则 26 关键词卡（kw_* 需要口播期里挂了 kwCards；kwc_ease / kwc_subzone / kwc_src_split 模板里也能跑）
    kwc_ease: () => { KWCARD.ease = 'linear'; }, kwc_subzone: () => { KWCARD.top = 700; }, kwc_src_split: () => {},
    tz_ease: () => { TZ.ease = 'linear'; }, tz_src_split: () => {}, auto_noun: () => { KW_NOUNS[0].words.push('政策'); },
    tz_long: () => {}, tz_not_line: () => {}, tz_key: () => {}, tz_nohide: () => {}, tz_late: () => {}, tz_sfx: () => {},
    auto_early: () => {}, auto_near: () => {}, auto_gap: () => {}, auto_hard: () => {},
    kw_long: () => {}, kw_not_in_line: () => {}, kw_flag: () => {}, kw_textfree: () => {}, kw_dir: () => {}, kw_extra: () => {}, kw_late: () => {}, kw_sfx: () => {}, kw_unlisted: () => {},
  }[process.env.PLAN_NEG];
  if (!NEG) { console.error(`未知反例 ${process.env.PLAN_NEG}`); process.exit(2); }
  NEG();
}
const SAFE = {x0: 64, x1: 1856, y0: 48, y1: 960};
let errors = 0;
const fail = (id, msg) => { errors++; console.error(`✗ ${id}: ${msg}`); };
// 19c 收尾卡观感常量（v6.0.2 t186u）：遮罩不能太黑、提亮不能发白
if (OUTRO_LOOK.veil[1] > .35 || OUTRO_LOOK.veil[0] > OUTRO_LOOK.veil[1]) fail('OUTRO_LOOK', `收尾卡遮罩 ${OUTRO_LOOK.veil.join('/')} 太黑（上限 .35）`);
if (OUTRO_LOOK.lift < OUTRO_LOOK.liftRange[0] || OUTRO_LOOK.lift > OUTRO_LOOK.liftRange[1] || OUTRO_LOOK.liftRange[1] > 1.6 || OUTRO_LOOK.target < 1 || OUTRO_LOOK.target > 1.3) fail('OUTRO_LOOK', `收尾卡提亮 ${OUTRO_LOOK.lift} / 目标 ${OUTRO_LOOK.target}（倍数范围 ${OUTRO_LOOK.liftRange.join('–')}，上限 1.6 防发白；目标 1.0–1.3 = 不暗于正片、约 +20%）`);
// 20 组件匹配词表通用性（v6.0.2 t186u）：LEXICON 只放语义类别触发词（每个可选项去掉正则符号后 ≤6 字），不放某期文案整句
{ const long = LEXICON.flatMap((l) => l.re.source.split('|').map((w) => [l.id, w.replace(/\\[sdwSDW]|\[[^\]]*\]|[()?:*+.^$\\{}\d,]/g, '')])).filter(([, w]) => w.length > 6);
  if (long.length) long.forEach(([id, w]) => fail('LEXICON', `${id} 触发词「${w}」太长，像某期文案原句，改成通用语义类别词`)); else console.log(`✓ LEXICON ${LEXICON.length} 类通用语义触发词，无整句文案`); }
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
    if (isOutro(s)) { if (i !== fm.shots.length - 1 || s.inTrans?.kind !== 'fade') fail(fm.name, '收尾卡必须是最后一镜、fade 衔接'); return; }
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
  if (n !== ep.filmTotal) fail(ep.name, `镜头总长 ${n} 帧 ≠ 音频 ${ep.total} 帧 + 收尾卡 ${ep.filmTotal - ep.total} 帧`);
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
    if (isOutro(s)) { if (i !== ep.shots.length - 1 || t - s.inTrans.len !== ep.total) fail(ep.name, `收尾卡必须是最后一镜、从音频结束处（${ep.total}）开始`); return; }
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
  console.log(`✓ ${ep.name} ${ep.shots.length} 镜 ${L.length} 句 ${(n / 30).toFixed(1)}s（= 音频），衔接中点全部对齐句首：` + ep.log.map((l) => `${l.trans}→${l.id.split('-')[0]}`).join(' ') + (ep.filmTotal > ep.total ? ` + 收尾卡 ${ep.filmTotal - ep.total} 帧` : ''));
}
// 8c 文案适配（t174u）：每镜组件按台词适配——不能露出模板示例数字；画面上的每个数字都必须在本镜台词里出现（无数字文案不显示数字）
for (const ep of EPISODES) {
  let nShown = 0;
  ep.shots.forEach((s, i) => {
    if (isOutro(s)) return;  // 收尾卡文字单独检查（第 19 项）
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
  console.log(`✓ ${ep.name} 文案适配：${ep.shots.filter((s, i) => i && !isOutro(s)).length} 镜组件均已登记且无示例数字，画面数字 ${nShown} 个全部出自台词；编号角标 ${[...new Set(bs)].map((n) => n + '/4').join(' ')}`);
}
// 8d 画面文字规范（t175u，src/plan/textfit.ts）：不复述字幕、文字层 ≤3、容器字号比例
for (const ep of EPISODES) {
  let nb = 0;
  ep.shots.forEach((s, i) => {
    if (isOutro(s)) return;
    const subs = ep.groups[i].map((k) => ep.subs[k].text), id = s.comp ?? s.plan.id;
    // 规则 27：标题放大的标题就是这句台词，整行可见期间字幕让位（hideTo），由第 27 项单独核对，这里不算复述
    const blocks = (i ? shownTexts(s.props ?? {}).filter((t) => !/^[\x00-\x7F]*$/.test(t)) : [ep.intro.title, ...ep.intro.flyers.map((x) => x.t)]).filter((t) => !(s.plan.id === TZ_ID && t === s.props?.title));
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
  const key = ep.name.replace(/^(FILM|EP)-/, ''), ev = ep.sfx, st = []; let nTrans = 0, maxErr = 0, nClamp = 0;
  { let t = 0; ep.shots.forEach((s, i) => { if (i) t -= s.inTrans.len; st.push(t); t += s.dur; }); }
  const absOf = (i, cf) => { const s = ep.shots[i], lf = cf - (s.trim ?? 0); return lf < 0 ? null : st[i] + lf + (s.hold && lf > s.hold.at ? s.hold.len : 0); };
  for (const e of ev) {
    const s = ep.shots[e.shot], id = e.shot ? (s.comp ?? s.plan.id) : 'INTRO';
    // v6.0.2：对齐的是「峰值」——起播帧 + 峰值偏移 = 动作帧（转场 = 视觉穿越帧 = 衔接中点）；峰值偏移来自本期 fetch 时实测（SFX_PEAKS）
    let want = [];
    const pk = peakFrames(ep.sfxPeaks, e.cat);
    if (e.peakF !== pk) fail(ep.name, `音效 ${e.cat}@${e.frame} 用的峰值偏移 ${e.peakF} 帧 ≠ 本期实测 ${pk} 帧`);
    if (e.src === 'trans') { want = [crossingFrame(st[e.shot], s.inTrans.len)]; nTrans++; }
    else if (e.src === 'badge') want = [st[e.shot] + (s.inTrans?.len ?? 0)];
    else want = (COMP_SFX[id] ?? []).filter((a) => a.cat === e.cat).map((a) => absOf(e.shot, a.cue != null ? (s.props?.cueAt ?? [])[a.cue] : a.at)).filter((x) => x != null);
    const peakAt = e.frame + e.peakF - (e.skip ?? 0), err = Math.min(...want.map((w) => Math.abs(w - peakAt)));
    if (e.skip) { nClamp++; if (e.skip >= e.peakF) fail(ep.name, `音效 ${e.cat}@${e.frame} 裁头 ${e.skip} 帧把峰值也裁掉了（峰值 ${e.peakF} 帧）`); }
    if (!(err <= SFX_PEAK_TOL)) fail(ep.name, `音效 ${e.cat}@${e.frame}（第 ${e.shot} 镜 ${e.what}）峰值 f${peakAt} 没对齐${e.src === 'trans' ? '转场穿越帧' : '动作帧'} ${want.map(Math.round).join('/') || '（无）'}（差 ${err} 帧 >${SFX_PEAK_TOL}）`);
    if (e.src === 'trans') maxErr = Math.max(maxErr, err);
    const c = SFX_CATS[e.cat];
    if (e.kwDuck ? e.gainDb > kwDuckDb(e.cat) : c.strong ? e.gainDb > SFX_STRONG_MAX : e.speech ? (e.gainDb > SFX_SPEECH[1] || e.gainDb < SFX_SPEECH[0]) : e.gainDb > SFX_SPEECH[1] + 4) fail(ep.name, `音效 ${e.cat}@${e.frame} 电平 ${e.gainDb}dB 越界（人声段 ${SFX_SPEECH.join('~')}dB，关键词 ≤${SFX_KW_DB}，片头/结论 ≤${SFX_STRONG_MAX}）`);
    if (e.frame < 0 || e.frame >= ep.filmTotal) fail(ep.name, `音效 ${e.cat}@${e.frame} 超出片长`);
  }
  for (let i = 0; i < ev.length; i++) {
    const n = ev.filter((x) => x.frame >= ev[i].frame && x.frame < ev[i].frame + SFX_DENSITY.win).length;
    if (n > SFX_DENSITY.max) fail(ep.name, `音效 ${ev[i].frame}–${ev[i].frame + SFX_DENSITY.win} 帧内 ${n} 个（>${SFX_DENSITY.max}/秒）`);
    for (let j = i + 1; j < ev.length && ev[j].frame - ev[i].frame < SFX_GAP_SAME; j++) if (ev[j].cat === ev[i].cat) fail(ep.name, `同类音效 ${ev[i].cat} ${ev[i].frame}→${ev[j].frame} 间隔 <${SFX_GAP_SAME} 帧`);
  }
  const kws = keywordFrames(ep.subs);
  for (const e of ev) if (kws.some((k) => e.frame - k >= SFX_KW_WIN[0] && e.frame - k <= SFX_KW_WIN[1]) && e.gainDb > kwDuckDb(e.cat)) fail(ep.name, `音效 ${e.cat}@${e.frame} 盖住台词关键词（应 ≤${kwDuckDb(e.cat)}dB）`);
  const used = new Set(ep.shots.map((s, i) => i ? (s.comp ?? s.plan.id) : 'INTRO'));
  for (const id of used) if (!COMP_SFX[id]) fail(ep.name, `组件 ${id} 没登记音效动作帧（src/plan/sfx.ts COMP_SFX）`);
  const mf = `public/sfx/ep/${key}/manifest.json`;
  if (!fs.existsSync(mf)) fail(ep.name, `缺本期音效 manifest（node tools/fetch_sfx.mjs ${key}）`);
  else { const m = JSON.parse(fs.readFileSync(mf, 'utf8')).sources; for (const c of new Set(ev.map((e) => e.cat))) { const x = m[c]; if (!x) fail(ep.name, `音效类别 ${c} 未下载`); else { if (!/^CC0|Pixabay/.test(x.license ?? '')) fail(ep.name, `音效 ${c} 许可 ${x.license} 不是 CC0 / Pixabay`); if (!x.url) fail(ep.name, `音效 ${c} 未记录来源页面`); if (!fs.existsSync(x.out)) fail(ep.name, `音效文件 ${x.out} 不存在`);
      if (typeof x.peakSec !== 'number') fail(ep.name, `音效 ${c} manifest 没有实测峰值 peakSec（node tools/sfx_peaks.mjs ${key}）`);
      else if (Math.abs((ep.sfxPeaks?.[c] ?? -1) - x.peakSec) > .0005) fail(ep.name, `音效 ${c} 峰值：manifest ${x.peakSec}s ≠ 计划 SFX_PEAKS ${ep.sfxPeaks?.[c]}（重跑 tools/sfx_peaks.mjs 生成 src/plan/ep/<期名>.sfx.ts）`); } } }
  console.log(`✓ ${ep.name} 音效峰值对齐：转场 whoosh ${nTrans} 个峰值落在视觉穿越帧（最大差 ${maxErr} 帧 ≤${SFX_PEAK_TOL}），起播 = 穿越帧 − 实测峰值偏移；裁头对齐 ${nClamp} 个；${SFX_SOFT_DUCK.join('/')} 默认 ${SFX_SOFT_DUCK.map((c) => SFX_CATS[c].gainDb).join('/')}dB、关键词处 ≤${kwDuckDb(SFX_SOFT_DUCK[0])}dB`);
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
  // 12b 场景匹配（v6.0.2）：正片段（不含片头 / 收尾卡）按 kw → 文案 → 城市航拍兜底；匹配率 ≥ SCENE_MIN，或本期写 bgWhy；每个兜底都要有原因
  const comp = [...FILMS, ...EPISODES].find((x) => x.name === name);
  if (comp) {
    const body = shots.map((s, i) => [s, i]).filter(([s, i]) => i && !isOutro(s));
    const ms = body.map(([s]) => s.bgMatch), hit = ms.filter((m) => m && m.by !== 'fallback').length;
    body.forEach(([s, i]) => { const m = s.bgMatch; if (!m) fail(name, `第 ${i} 段没有背景匹配记录`); else if (m.by === 'fallback' && !m.reason) fail(name, `第 ${i} 段背景兜底没写原因`); });
    if (hit < body.length * SCENE_MIN && !comp.bgWhy) fail(name, `背景场景匹配 ${hit}/${body.length} 段（<${SCENE_MIN * 100}%），扩充 SCENE_MAP 或在本期写 bgWhy`);
    if (fetched) { const seg = JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')).segments; if (!Array.isArray(seg) || seg.length !== shots.length) fail(name, `manifest 没有逐段匹配记录 segments（重跑 fetch_bg）`); else seg.forEach((x, i) => { if (isOutro(shots[i]) && comp.bgLuma) return; /* 收尾卡背景按实测亮度在已下载航拍里选（19b），不和 fetch_bg 的兜底记录比 */ if (x.tag !== bgs[i] || (x.match?.word ?? null) !== (shots[i].bgMatch?.word ?? null)) fail(name, `manifest 第 ${i} 段匹配记录（${x.tag}/${x.match?.word}）和计划（${bgs[i]}/${shots[i].bgMatch?.word}）不一致，重跑 fetch_bg`); }); }
    console.log(`✓ ${name} 场景匹配 ${hit}/${body.length} 段（${(hit / Math.max(1, body.length) * 100).toFixed(0)}% ≥${SCENE_MIN * 100}%${comp.bgWhy ? '，bgWhy：' + comp.bgWhy : ''}）：` + body.map(([s, i]) => `${i}${s.bg}${s.bgMatch?.by === 'fallback' ? '(兜底)' : `(${s.bgMatch?.by}:${s.bgMatch?.word})`}`).join(' '));
  }
  if (miss.size && fetched) fail(name, `素材缺失：${[...miss].join(' ')}（重跑 tools/fetch_bg.sh）`);
  // 素材合规（老板 t168u）：manifest 每条要有人工标注；禁止非东亚人物、外国标志；航拍 ≥60%、有人物 ≤1 段
  if (fetched) {
    const src = JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')).sources ?? {};
    if (process.env.PLAN_NEG === 'bg_religious' && src[bgs[1]]) src[bgs[1]].religiousBuildings = true;
    if (process.env.PLAN_NEG === 'bg_religious_unlabeled' && src[bgs[1]]) delete src[bgs[1]].religiousBuildings;
    let aerial = 0, people = 0; const e0 = errors;
    bgs.forEach((b) => {
      const m = src[b];
      if (!m) return fail(name, `manifest 里没有 ${b} 的来源`);
      if (m.reviewed === false) fail(name, `${b}（${m.provider}#${m.id}）是 API 自动选中的，还没人工看画面标注`);
      for (const k of BG_REQUIRED_TAGS) if (m[k] === undefined || m[k] === null || m[k] === '') fail(name, `${b}（#${m.id}）缺标注 ${k}`);
      if (m.religiousBuildings === true) fail(name, `${b}（#${m.id}）画面有宗教建筑元素（圆顶 / 十字架 / 尖塔），禁止使用`);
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
    if (errors === e0) console.log(`✓ ${name} 素材合规：航拍 ${aerial}/${bgs.length} 段，有人物 ${people} 段${people ? "（均东亚）" : ""}，无外国标志、无人民币、无国徽国旗、无宗教建筑（圆顶 / 十字架 / 尖塔），标注齐全`);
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
  // 13b 占位标签（v6.0.2）：src 下所有 .ts/.tsx 的字符串字面量（组件默认数据、示例、计划）不得出现「因素一 / 要点一 / 第一点 / 选项A / Item 1 / FACTOR ONE…」
  const allSrc = fs.readdirSync('src', {recursive: true}).filter((f) => /\.tsx?$/.test(f) && !/plan\/script\.ts$/.test(f)).map((f) => 'src/' + f);
  const strs = (t) => [...t.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`|>([^<>{}\n]+)</g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]);
  let nStr = 0;
  const subTexts = new Set([...PLANS, ...STORY.map((x) => x.plan)].flatMap((p) => (p.subs ?? []).map((x) => x.text)));  // 字幕是口播原话，不当标签查
  for (const f of allSrc) { const t = fs.readFileSync(f, 'utf8'); for (const x of strs(t)) { if (subTexts.has(x)) continue; nStr++; if (isPlaceholder(x)) fail(f, `占位标签「${x.trim().slice(0, 30)}」：标签必须从文案里来（2–${LABEL.max} 字），不许用因素一 / 要点一 / Item 1 这类占位`); } }
  console.log(`✓ 占位标签：src 下 ${allSrc.length} 个文件 ${nStr} 个字符串无占位词（${PLACEHOLDER_RE.length} 条规则）`);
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

// 16 开头钩子（v6.0.2）：首屏 0–hookEnd 帧大字钩子，从本期文案原文摘（去空格标点后是某句的连续片段），4–12 字；
//    档位 冲突/损失/判断 > 带单位数字 > 问句，必须取到可用的最高档（降档要写 why）；与首屏同屏字幕重合 ≤40%；不引导关注、不用占位；口播期必须写进计划
const flatT = (t) => t.replace(/[\s，,。.：:？?！!、；;"“”'‘’（）()]/g, '');
for (const fm of [...FILMS, ...EPISODES]) {
  const h = fm.hook, nm = fm.name, intro = fm.shots[0];
  if (!h) { fail(nm, '没有开头钩子 hook（首屏大字）'); continue; }
  if (EPISODES.includes(fm) && !fm.planned.hook) fail(nm, `口播期必须把 hook 写进本期计划（自动建议：${h.text}，第 ${h.line + 1} 句）`);
  const n = readLen(h.text), src = fm.textLines[h.line] ?? '';
  if (n < HOOK.minLen || n > HOOK.maxLen) fail(nm, `钩子「${h.text}」${n} 字，要求 ${HOOK.minLen}–${HOOK.maxLen} 字`);
  if (!flatT(src).includes(flatT(h.text))) fail(nm, `钩子「${h.text}」不是第 ${h.line + 1} 句文案的原文片段：${src}`);
  for (const k of fm.hookOn) { const d = dupWith(h.text, fm.textLines[k]); if (d > HOOK_DUP_MAX) fail(nm, `钩子「${h.text}」和首屏同屏字幕「${fm.textLines[k]}」重合 ${(d * 100).toFixed(0)}%（>${HOOK_DUP_MAX * 100}%）`); }
  if (fm.hookOn.includes(h.line)) fail(nm, `钩子取自首屏正在念的第 ${h.line + 1} 句（会和字幕重复）`);
  const best = hookCandidates(fm.textLines, fm.hookOn)[0], tier = hookTier(h.text, src);
  if (tier === 9) fail(nm, `钩子「${h.text}」不是冲突/损失/判断、带单位数字或问句`);
  else if (best && tier > best.tier && !h.why) fail(nm, `钩子「${h.text}」是第 ${tier} 档，文案里有更高档的「${best.text}」（第 ${best.tier} 档）；要降档请写 why`);
  if (CTA_RE.test(h.text)) fail(nm, `钩子「${h.text}」含引导关注 / 互动词`);
  if (isPlaceholder(h.text)) fail(nm, `钩子「${h.text}」是占位词`);
  if (fm.intro.hookCard !== h.text) fail(nm, '片头没有用本期钩子（intro.hookCard）');
  const hs = (intro.plan.hits ?? []).filter((x) => x.what.startsWith('钩子')).map((x) => x.f);
  if (hs[0] !== HOOK.slam || hookEnd() > 48 || hookEnd() < 30) fail(nm, `钩子时间表不对：砸下 f${hs[0]}（应 f${HOOK.slam}），离场 f${hookEnd()}（应在 30–48 帧）`);
  console.log(`✓ ${nm} 开头钩子「${h.text}」：${n} 字，第 ${tier} 档（${['', '冲突/损失/判断', '带单位数字', '问句'][tier]}），取自第 ${h.line + 1} 句原文，与首屏字幕重合 ≤${HOOK_DUP_MAX * 100}%，f${HOOK.slam} 砸下 → f${hookEnd()} 离场 → 标题 f${IT.titleAt} 落字${fm.planned.hook ? '' : '（自动摘取）'}${h.why ? '，降档理由：' + h.why : ''}`);
}
// 18 MG 标签（v6.0.2）：口播期每镜组件参数里的画面文字，按空格 / · / 、 切开的每个中文标签 2–6 字（超长的是句子，不算标签，由 8d 管），
//    必须「从本段文案来」（≥60% 的字在本段及前后各一段台词里——标签常预告下一句 / 承接上一句——或在本期 syn 近义词表）；第 1 镜（总览）和结论镜可用全片文案；不许占位词
for (const ep of EPISODES) {
  let nt = 0;
  const all = ep.subs.map((x) => x.text).join(' ');
  ep.shots.forEach((s, i) => {
    if (!i || isOutro(s)) return;
    const scope = i === 1 || /结论$/.test(s.plan.id) ? all : [i - 1, i, i + 1].flatMap((g) => ep.groups[g] ?? []).map((k) => ep.subs[k].text).join(' ');
    for (const t of shownTexts(s.props ?? {})) {
      if (isPlaceholder(t)) fail(ep.name, `第 ${i} 镜标签「${t}」是占位词`);
      for (const tok of labelTokens(t)) {
        if (tok.length < LABEL.min || tok.length > LABEL.max) continue;
        nt++;
        if (!derived(tok, scope, ep.syn)) fail(ep.name, `第 ${i} 镜标签「${tok}」不是从本段文案来的（≥${LABEL.derive * 100}% 的字要在本段台词里，或登记 syn 近义词）：${scope.slice(0, 40)}`);
      }
    }
  });
  console.log(`✓ ${ep.name} MG 标签：${nt} 个 2–${LABEL.max} 字标签全部出自本段文案${ep.syn ? `（近义词 ${Object.keys(ep.syn).length} 条）` : ''}，无占位词`);
}
// 19 软收尾卡（v6.0.2）：署名句之后 2–3s（60–90 帧）；类型 预告/悬念/回顾；文字 4–16 字，≥60% 的字出自本期文案；
//    钩子、收尾卡、MG 文字、口号一律不许引导关注 / 点赞 / 收藏 / 转发 / 私信等（违规风险）；字幕里出现只提示
{
  const scan = [['口号 BRAND.tagline', BRAND.tagline ?? '']];
  for (const fm of [...FILMS, ...EPISODES]) {
    const o = fm.outro, last = fm.shots[fm.shots.length - 1], nm = fm.name;
    if (!o) { fail(nm, '没有软收尾卡 outro'); continue; }
    if (EPISODES.includes(fm) && !fm.planned.outro) fail(nm, `口播期必须把 outro 写进本期计划（自动建议：${o.kind}「${o.text}」）`);
    if (!OUTRO.kinds.includes(o.kind)) fail(nm, `收尾卡类型 ${o.kind} 不在 ${OUTRO.kinds.join('/')}`);
    const n = readLen(o.text); if (n < OUTRO.minLen || n > OUTRO.maxLen) fail(nm, `收尾句「${o.text}」${n} 字，要求 ${OUTRO.minLen}–${OUTRO.maxLen}`);
    const body = fm.textLines.filter((l) => !SIGNOFF_RE.test(l)).join('');
    if (!derived(o.text, body)) fail(nm, `收尾句「${o.text}」不是从本期文案来的（≥60% 的字要在文案里）`);
    if (SIGNOFF_RE.test(o.text)) fail(nm, `收尾句「${o.text}」重复署名句`);
    if (!isOutro(last)) fail(nm, '收尾卡不是最后一镜');
    else { const d = shotLen(last); if (d < OUTRO.min || d > OUTRO.max) fail(nm, `收尾卡 ${d} 帧，要求 ${OUTRO.min}–${OUTRO.max} 帧`); if ((last.subs ?? last.plan.subs ?? []).length) fail(nm, '收尾卡期间不许有字幕'); }
    scan.push([`${nm} 收尾句`, o.text], [`${nm} 钩子`, fm.hook?.text ?? '']);
    fm.shots.forEach((s, i) => { if (i) for (const t of shownTexts(s.props ?? {})) { scan.push([`${nm} 第 ${i} 镜 MG`, t]); if (!EPISODES.includes(fm) && isPlaceholder(t)) fail(nm, `第 ${i} 镜标签「${t}」是占位词`); } });
    if (EPISODES.includes(fm)) for (const sb of fm.subs) if (CTA_RE.test(sb.text)) console.log(`⚠ ${nm} 字幕「${sb.text}」含引导词（口播原话不改，但画面上不要再强调）`);
    // 19b 收尾卡亮度（v6.0.2 t186u）：亮度倍数在 OUTRO_LOOK.liftRange；有本期实测亮度时，估算的收尾卡成片亮度 / 正片成片中位须在 match 区间（不偏暗、不发白，目标约 +20%）
    if (isOutro(last)) {
      const lift = last.props?.lift ?? OUTRO_LOOK.lift, L = fm.bgLuma;
      if (fm.outroBg && !(fm.outroBg.why ?? '').trim()) fail(nm, '收尾卡背景人工指定 outroBg 没写原因 why');
      if (lift < OUTRO_LOOK.liftRange[0] || lift > OUTRO_LOOK.liftRange[1]) fail(nm, `收尾卡提亮 ${lift} 不在 ${OUTRO_LOOK.liftRange.join('–')}`);
      const dir = last.bgSrc ? `public/${last.bgSrc.split('/').slice(0, -1).join('/')}` : '', mf = dir && `${dir}/manifest.json`;
      if (L) {
        const body = fm.shots.slice(1, -1).map((s) => L[s.bg] != null ? estLuma(L[s.bg], BGT[s.bg].dim) : null).filter((v) => v != null).sort((a, b) => a - b), med = body[Math.floor(body.length / 2)];
        const r = L[last.bg] != null && med ? outroRatio(L[last.bg], BGT[last.bg].dim, lift, med) : null, pct = (x) => `${(x * 100).toFixed(0)}%`;
        if (r == null) fail(nm, `收尾卡背景 ${last.bg} 没有实测亮度（重跑 tools/bg_luma.mjs）`);
        else if (r < OUTRO_LOOK.match[0] || r > OUTRO_LOOK.match[1]) fail(nm, `收尾卡亮度估算 = 正片成片中位的 ${pct(r)}（要求 ${OUTRO_LOOK.match.map(pct).join('–')}，目标 ${pct(OUTRO_LOOK.target)}；背景 ${last.bg} 倍数 ×${lift}）`);
        else console.log(`✓ ${nm} 收尾卡亮度：背景 ${last.bg} 亮度倍数 ×${lift}，估算 = 正片成片中位的 ${pct(r)}（要求 ${OUTRO_LOOK.match.map(pct).join('–')}，目标 ${pct(OUTRO_LOOK.target)}）`);
        if (mf && fs.existsSync(mf)) { const src = JSON.parse(fs.readFileSync(mf, 'utf8')).sources ?? {}; for (const [t, v] of Object.entries(L)) if (src[t] && src[t].luma !== v) fail(nm, `背景 ${t} 亮度：manifest ${src[t].luma} ≠ 计划 BG_LUMA ${v}（重跑 tools/bg_luma.mjs）`); }
      } else if (EPISODES.includes(fm) && mf && fs.existsSync(mf)) fail(nm, '本期素材已下载但计划没写 bgLuma（跑 tools/bg_luma.mjs 生成 src/plan/ep/<期名>.bg.ts）');
    }
    console.log(`✓ ${nm} 软收尾卡：${o.kind}「${o.text}」${n} 字，${shotLen(last)} 帧（${(shotLen(last) / 30).toFixed(1)}s），fade 接在署名句后，出自文案，无引导关注`);
  }
  for (const [w, t] of scan) if (CTA_RE.test(t)) fail(w, `「${t}」含引导关注 / 互动词（${t.match(CTA_RE)[0]}），违规风险`);
  console.log(`✓ 引导词禁用：${scan.length} 处画面文字（钩子 / 收尾卡 / MG / 口号）无关注、点赞、收藏、转发、三连、私信、加微等`);
}
// ───────── v6.0.3（老板 t188u / t189u）：清晰航拍穿插 · 运镜预设 · 光效 —— 全部在分镜数据阶段秒级检查 ─────────
// 21 清晰航拍穿插（src/plan/clear.ts）：频率 / 时长 / 位置（开头 10s 后、避开转场和组件动作帧、不在结论镜）/ 只用看过清晰版的航拍 / 清晰版亮度一致 / 定位点标签出自文案且不进字幕区
for (const ep of EPISODES) {
  const {st} = (() => { const st = []; let t = 0; ep.shots.forEach((s, i) => { if (i) t -= s.inTrans.len; st.push(t); t += shotLen(s); }); return {st}; })();
  const body = (ep.total - shotLen(ep.shots[0])) / 30, minN = body >= CLEAR.minBodySec ? CLEAR.minN : 1, maxN = Math.ceil(body / CLEAR.perMaxSec);
  const wins = ep.shots.map((s, i) => (s.clear ? {i, s, a: st[i] + s.clear.at, b: st[i] + s.clear.at + s.clear.len} : null)).filter(Boolean);
  if (wins.length < minN || wins.length > maxN) fail(ep.name, `清晰航拍穿插 ${wins.length} 段，正片 ${body.toFixed(0)}s 要求 ${minN}–${maxN} 段（约每 ${CLEAR.everySec}s 一段）`);
  const tot = wins.reduce((n, w) => n + w.s.clear.len, 0); if (tot > body * 30 * CLEAR.share) fail(ep.name, `清晰航拍合计 ${(tot / 30).toFixed(1)}s，超过正片 ${CLEAR.share * 100}%`);
  const acts = [...[...ep.sfx, ...(ep.sfxDropped ?? [])].map((e) => e.anchor), ...glintEpFrames(ep.shots, st, shotLen)];
  if (process.env.PLAN_NEG === 'clear_on_action' && wins[0]) acts.push(wins[0].a + 6);
  const dir = `public/video/ep/${epKey(ep.name)}`, mf = `${dir}/manifest.json`, src = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')).sources ?? {} : null;
  if (process.env.PLAN_NEG === 'clear_unreviewed' && src && wins[0]) src[wins[0].s.bg].clearReviewed = false;
  if (process.env.PLAN_NEG === 'clear_luma' && src && wins[0]) src[wins[0].s.bg].lumaClear = src[wins[0].s.bg].luma * 1.4;
  wins.forEach((w, n) => {
    const {i, s, a, b} = w, c = s.clear, dur = shotLen(s), inL = s.inTrans?.len ?? 0, outL = ep.shots[i + 1]?.inTrans?.len ?? 0, nm = `第 ${i} 镜清晰窗`;
    if (c.len < CLEAR.len[0] || c.len > CLEAR.len[1]) fail(ep.name, `${nm} ${c.len} 帧，要求 ${CLEAR.len.join('–')} 帧（1.5–3s）`);
    if (a < CLEAR.notBefore) fail(ep.name, `${nm} 从 ${a} 帧开始，开头 ${CLEAR.notBefore / 30}s 内不放清晰段`);
    if (isOutro(s) || s.comp === 'MG33-QuoteCard' || !i) fail(ep.name, `${nm} 不能放在片头 / 结论镜 / 收尾卡`);
    if (c.at < inL + CLEAR.edge || c.at + c.len > dur - outL - CLEAR.edge) fail(ep.name, `${nm} 离转场不到 ${CLEAR.edge} 帧（镜内 ${c.at}–${c.at + c.len}，可用 ${inL + CLEAR.edge}–${dur - outL - CLEAR.edge}）`);
    const hit = acts.filter((f) => f >= a - CLEAR.actionPad && f <= b + CLEAR.actionPad); if (hit.length) fail(ep.name, `${nm} 压到组件 / 转场 / 重点卡扫光动作帧 ${hit.join(',')}（窗口 ±${CLEAR.actionPad} 帧内不能有重 MG 动作）`);
    if (n && a - wins[n - 1].b < CLEAR.gap - c.len) fail(ep.name, `${nm} 和上一段清晰窗间隔不到 ${CLEAR.gap / 30}s`);
    if (BGT[s.bg]?.kind !== 'aerial') fail(ep.name, `${nm} 背景 ${s.bg} 不是航拍（清晰段只用城市航拍）`);
    if (src) { const m = src[s.bg];
      if (!m || m.aerial !== true) fail(ep.name, `${nm} 素材 ${s.bg} manifest 没标 aerial: true`);
      else { if (!m.clearOut || !fs.existsSync(m.clearOut)) fail(ep.name, `${nm} 缺清晰版 ${s.bg}.clear.mp4（跑 fetch_bg <期名> x --clear-only）`);
        if (m.clearReviewed !== true) fail(ep.name, `${nm} 素材 ${s.bg} 清晰版没看过（picks.${s.bg}.clearReviewed，清晰画面里也不能有外国人 / 人民币 / 国徽国旗 / 宗教建筑）`);
        if (m.lumaClear == null || Math.abs(m.lumaClear / m.luma - 1) > CLEAR.lumaTol) fail(ep.name, `${nm} 清晰版亮度 ${m.lumaClear} 和虚化版 ${m.luma} 不一致（偏差 >${CLEAR.lumaTol * 100}%，重跑 bg_luma）`); } }
    if (!c.pins.length || c.pins.length > CLEAR.pinsMax) fail(ep.name, `${nm} 定位点 ${c.pins.length} 个，要求 1–${CLEAR.pinsMax}`);
    const scope = [i - 1, i, i + 1].flatMap((g) => ep.groups[g] ?? []).map((k) => ep.subs[k].text).join(' ');
    c.pins.forEach((p, k) => {
      const L = hanLen(p.label);
      if (L < 2 || L > 6) fail(ep.name, `${nm} 定位标签「${p.label}」${L} 字，要求 2–6 字`);
      if (isPlaceholder(p.label) || CTA_RE.test(p.label) || !derived(p.label, scope, ep.syn)) fail(ep.name, `${nm} 定位标签「${p.label}」不是从本段文案来的`);
      if (p.x < CLEAR.pinX[0] || p.x > CLEAR.pinX[1] || p.y < CLEAR.pinY[0] || p.y > CLEAR.pinY[1]) fail(ep.name, `${nm} 定位点 (${p.x},${p.y}) 出了安全区 x ${CLEAR.pinX.join('–')} / y ${CLEAR.pinY.join('–')}（不进字幕区）`);
      if (k && Math.hypot(p.x - c.pins[k - 1].x, p.y - c.pins[k - 1].y) < CLEAR.pinGap) fail(ep.name, `${nm} 两个定位点太近`);
    });
  });
  console.log(`✓ ${ep.name} 清晰航拍穿插：${wins.length} 段（${wins.map((w) => `${(w.a / 30).toFixed(1)}s ${w.s.bg} ${(w.s.clear.len / 30).toFixed(1)}s「${w.s.clear.pins.map((p) => p.label).join('/')}」`).join('，')}），合计 ${(tot / 30).toFixed(1)}s ≤ 正片 ${CLEAR.share * 100}%，避开开头 / 转场 / 动作帧，清晰版看过且亮度一致`);
}
// 22 运镜预设（src/plan/camfx.ts）：每个衔接有预设且和转场类型匹配；统一缓动；时长范围；相邻不重复；按规则自动选（手动覆盖要合法）；
//    交接帧速度连续（两侧速度比 ≥ vRatioMin）、每帧无跳变；整镜运镜幅度上限、单向、相邻不重复；图片卡组件名单和源码一致
{
  const scanned = scanPhotoComps('.'), want = [...PHOTO_COMPS].sort();
  if (scanned.join() !== want.join()) fail('PHOTO_COMPS', `图片卡组件名单和源码扫描不一致：多 ${want.filter((x) => !scanned.includes(x)).join(',') || '—'}，少 ${scanned.filter((x) => !want.includes(x)).join(',') || '—'}（改 camfx.ts PHOTO_COMPS）`);
  for (const [id, m] of Object.entries(SHOT_MOVES)) if (Math.abs(m.s) > SHOT_RULE.sMax || Math.abs(m.x) > SHOT_RULE.xMax || Math.abs(m.rz) > SHOT_RULE.rzMax || Math.abs(m.ry) > SHOT_RULE.ryMax || m.s < 0) fail('SHOT_MOVES', `整镜运镜 ${id} 幅度越界（缩放 ≤${SHOT_RULE.sMax * 100}% 且只推不拉、横移 ≤${SHOT_RULE.xMax}px、旋转 ≤${SHOT_RULE.rzMax}°、透视 ≤${SHOT_RULE.ryMax}°）`);
  for (const [id, m] of Object.entries(MOVES)) if (m.ease !== CAM_EASE) fail('MOVES', `过渡预设 ${id} 缓动 ${m.ease} ≠ 统一缓动 ${CAM_EASE}`);
  for (const fm of [...FILMS, ...EPISODES]) {
    let prev, prevSM, nT = 0, nS = 0;
    const auto = pickMoves(transSlots(fm.shots), fm.shots.slice(1).map((_, k) => fm.moves?.[k + 1]));
    fm.shots.forEach((s, i) => {
      const t = typeOf(s), body = i && !isOutro(s);
      if (i) {
        const tr = s.inTrans, m = MOVES[s.move];
        if (!m) { fail(fm.name, `第 ${i} 镜没有运镜预设（move）或预设不存在：${s.move}`); return; }
        if (!m.kinds.includes(tr.kind)) fail(fm.name, `第 ${i} 镜运镜 ${s.move} 不能用在 ${tr.kind} 转场（只能 ${m.kinds.join('/')}）`);
        if (tr.kind !== 'fade' && (tr.len < MOVE_RULE.len[0] || tr.len > MOVE_RULE.len[1])) fail(fm.name, `第 ${i} 镜过渡 ${tr.len} 帧，要求 ${MOVE_RULE.len.join('–')}`);
        if (s.move === prev) fail(fm.name, `第 ${i} 镜运镜 ${s.move} 和上一个衔接重复（相邻不重复）`);
        if (!fm.moves?.[i] && auto[i - 1] !== s.move) fail(fm.name, `第 ${i} 镜运镜 ${s.move} 不是规则选的 ${auto[i - 1]}（要换请写进本期 moves 覆盖）`);
        if (m.channel !== 'none') {
          const S = sampleMove(fm.shots, i), val = (l) => (m.channel === 'zoom' ? Math.log(l.world.s) : l.world.x), L = tr.len, h = Math.floor(L / 2);
          const vo = Math.abs(val(S[h].out) - val(S[h - 1].out)), vi = Math.abs(val(S[h + 1].in) - val(S[h].in)), r = Math.min(vo, vi) / Math.max(vo, vi, 1e-9);
          if (r < MOVE_RULE.vRatioMin) fail(fm.name, `第 ${i} 镜 ${s.move} 交接帧速度不连续（上一镜 ${vo.toFixed(3)} / 下一镜 ${vi.toFixed(3)}，比 ${r.toFixed(2)} < ${MOVE_RULE.vRatioMin}）`);
          for (let k = 1; k <= L; k++) for (const side of ['out', 'in']) {
            const A = S[k - 1][side], B = S[k][side];
            if (Math.abs(Math.log(B.world.s) - Math.log(A.world.s)) > MOVE_RULE.maxStep.lnS || Math.abs(B.world.x - A.world.x) > MOVE_RULE.maxStep.x || Math.abs(B.world.ry - A.world.ry) > MOVE_RULE.maxStep.ry || Math.abs(B.outerOp - A.outerOp) > MOVE_RULE.maxStep.op) { fail(fm.name, `第 ${i} 镜 ${s.move} 第 ${k} 帧（${side}）一帧变化过大（跳变）`); k = L + 1; break; }
          }
        }
        prev = s.move; nT++;
      }
      if (body) {
        if (!s.shotMove) fail(fm.name, `第 ${i} 镜没有整镜运镜 shotMove`);
        else if (s.shotMove === prevSM) fail(fm.name, `第 ${i} 镜整镜运镜 ${s.shotMove} 和上一镜重复`);
        else { const d = shotLen(s); let p0 = shotMoveAt(s.shotMove, 0, d); for (let f = 1; f <= d; f++) { const p = shotMoveAt(s.shotMove, f, d); if (p.s < p0.s - 1e-9 || Math.sign(p.x - p0.x) * Math.sign(SHOT_MOVES[s.shotMove].x || 1) < 0) { fail(fm.name, `第 ${i} 镜整镜运镜 ${s.shotMove} 反向`); break; } p0 = p; } }
        prevSM = s.shotMove; nS++;
      }
    });
    console.log(`✓ ${fm.name} 运镜：${nT} 个衔接 ${fm.shots.slice(1).map((s) => s.move).join(' ')}（统一 ${CAM_EASE}、相邻不重复、交接帧速度连续）；${nS} 镜整镜运镜相邻不重复`);
  }
}
// 23 光效（src/plan/glow.ts、src/lib/glow.tsx）：强度上限、只用金 / 冰蓝、频率、不进字幕区；光效组件源码不许写颜色字面量
{
  const A = [['halo.max', GLOW.halo.max], ['sweep', GLOW.sweep.alpha], ['photoSweep', GLOW.photoSweep.alpha], ['edge', GLOW.edge.alpha], ['rim', GLOW.rim.alpha], ['ring', GLOW.ring.alpha], ['dust', GLOW.dust.alpha], ['flare', GLOW.flare.alpha], ['core.halo', GLOW.core.haloMax], ['core.sweep', GLOW.core.sweep], ['core.edge', GLOW.core.edge], ['maxAlpha', GLOW.maxAlpha]];
  for (const [n, v] of A) if (v > GLOW_RULE.maxAlpha || v > GLOW.maxAlpha + 1e-9 && n !== 'maxAlpha') fail('GLOW', `光效 ${n} 强度 ${v} 超上限 ${Math.min(GLOW.maxAlpha, GLOW_RULE.maxAlpha)}`);
  const pal = [C.gold, C.goldHi, C.ice, C.iceHi, '#FFFFFF'].map((x) => x.toUpperCase());
  for (const [k, v] of Object.entries(GLOW_COLORS)) if (!pal.includes(v.toUpperCase())) fail('GLOW', `光效颜色 ${k}=${v} 不在色板（金 / 冰蓝 / 白）`);
  if (GLOW.sweep.every < GLOW_RULE.minSweepEvery) fail('GLOW', `扫光每 ${GLOW.sweep.every} 帧一次，太频繁（≥${GLOW_RULE.minSweepEvery}）`);
  if (GLOW.halo.period < GLOW_RULE.minHaloPeriod) fail('GLOW', `呼吸光晕周期 ${GLOW.halo.period} 帧太快（≥${GLOW_RULE.minHaloPeriod}）`);
  if (GLOW.dust.n > GLOW_RULE.maxDust) fail('GLOW', `微光粒子 ${GLOW.dust.n} 个太多（≤${GLOW_RULE.maxDust}）`);
  if (GLOW.dust.yMax > GLOW.subTop || GLOW.subTop > SAFE.y1 - 20 + 20) fail('GLOW', `光效下沿 ${GLOW.dust.yMax} / ${GLOW.subTop} 进了字幕区（≤${SAFE.y1}）`);
  for (const f of ['src/lib/glow.tsx']) { const src = fs.readFileSync(f, 'utf8').replace(/linear-gradient\(#000 0 0\)/g, '');
    const lit = src.match(/#[0-9A-Fa-f]{3,8}\b|rgba?\(\s*\d/g); if (lit) fail('GLOW', `${f} 里有颜色字面量 ${[...new Set(lit)].join(' ')}（一律走 rgba(GLOW_COLORS…) 才受上限约束）`); }
  console.log(`✓ 光效：单层强度 ≤${GLOW.maxAlpha}，只用金 / 冰蓝，扫光 ${GLOW.sweep.every / 30}s 一次、呼吸 ${GLOW.halo.period / 30}s 一周期，粒子 ${GLOW.dust.n} 个且在 y≤${GLOW.dust.yMax}（字幕区外），光效源码无颜色字面量`);
}
// 24 重点卡扫光（src/plan/glint.ts，t190u 进入重点态扫一次；t196u 只有大卡扫）：
//    分级：GOLD_FN 里每个有重点态的组件都要在 GLINT_TIER 分级，登记的 glint 必须等于按尺寸 / 张数推出来的（单张主卡且 ≥ GLINT_MAJOR 才是 major）；
//    源码：大卡（major）的重点态卡片必须传 glint={GLINT['组件'][k]}；小卡（minor）的卡片出现 glint 即报错（GLINT 里只有 major，引用小卡 / 写死数字都报错）；
//          SweepGlint 只能由 glint 触发（gk）或图片框 bigFrame(w, h) 守住；
//    每期每镜：大卡在本镜可见窗口里进过重点态，就必须有一次 ≥minLen 帧、发生在重点态里的扫光；自带扫光的大卡（标题放大 / 关键词卡）落定帧要在窗口里放得下；
//    打印全片扫光次数（改前 = 所有重点卡都扫 + 标题放大落定）。
{
  for (const id of Object.keys(GOLD_FN)) if (!GLINT_TIER[id]) fail('GLINT', `${id} 有重点态但没在 GLINT_TIER 分级（major 大卡 / minor 小卡）`);
  for (const [id, t] of Object.entries(GLINT_TIER)) {
    const want = tierOf(t);
    if (t.glint !== want) fail('GLINT', `${id}（${t.role}，${t.w}×${t.h}，${t.cards} 张）登记为 ${t.glint}，按尺寸 / 张数应为 ${want}（major = 单张主卡且 ≥${GLINT_MAJOR.w}×${GLINT_MAJOR.h}）`);
    if (!t.own && !GOLD_FN[id]) fail('GLINT', `${id} 分了级但没有重点态（GOLD_FN）也不自带扫光`);
  }
  for (const id of Object.keys(GLINT)) if (GLINT_TIER[id]?.glint !== 'major') fail('GLINT', `GLINT 里出现了小卡 ${id}（只有 major 能出扫光）`);
  const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.tsx') ? [`${d}/${e.name}`] : []);
  let nTag = 0, nMinorTag = 0; const refd = new Set();
  for (const file of walk('src')) {
    let src = fs.readFileSync(file, 'utf8');
    if (process.env.PLAN_NEG === 'glint_src_missing' && file.endsWith('S5FlipCompare.tsx')) src = src.replace(/ glint=\{GLINT\['S5-FlipCompare'\]\[0\]\}/, '');
    if (process.env.PLAN_NEG === 'glint_unknown' && file.endsWith('text.tsx')) src = src.replace("GLINT['MG33-QuoteCard']", "GLINT['MG99-Fake']");
    if (process.env.PLAN_NEG === 'glint_minor_src' && file.endsWith('S1ThreeFactors.tsx')) src = src.replace(' gold={gold} tone', " gold={gold} glint={GLINT['S1-ThreeFactors'][0]} tone");
    if (process.env.PLAN_NEG === 'glint_raw_src' && file.endsWith('S8Timeline3D.tsx')) src = src.replace(/gold=\{i === 3 \? 1 : 0\}/, 'gold={i === 3 ? 1 : 0} glint={40}');
    if (process.env.PLAN_NEG === 'glint_photo_small' && file.endsWith('lib/ui.tsx')) src = src.replace('{bigFrame(w, h) && <SweepGlint', '{w >= 160 && <SweepGlint');
    const re = /<(Glass|Card|Face|Panel)\b/g; let m;
    while ((m = re.exec(src))) {
      let i = m.index + m[0].length, dep = 0; for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') dep++; else if (ch === '}') dep--; else if (ch === '>' && dep === 0 && src[i - 1] !== '=') break; }
      const tag = src.slice(m.index, i), line = src.slice(0, m.index).split('\n').length, gm = tag.match(/\sglint=\{([^]*?)\}(?=\s|$|\/)/);
      const refs = [...tag.matchAll(/GLINT\['([^']+)'\]/g)].map((r) => r[1]);
      for (const id of refs) { refd.add(id); if (!GLINT_TIER[id] && !GOLD_FN[id]) fail('GLINT', `${file}:${line} 引用了没登记的 GLINT['${id}']`); else if (!GLINT[id]) fail('GLINT', `${file}:${line} 小卡 ${id}（${GLINT_TIER[id]?.role ?? '未分级'}）传了扫光 glint——只有大卡能扫`); }
      if (gm && !refs.length && gm[1].trim() !== 'glint') fail('GLINT', `${file}:${line} <${m[1]}> 传了写死的扫光 glint={${gm[1].trim()}}（扫光只能来自 GLINT['大卡组件']）`);
      const gold = tag.match(/\sgold=\{([^]*?)\}(?=\s|$|\/)/); if (!gold || /^\s*0\s*$/.test(gold[1])) continue;
      if (gm && refs.length) nTag++; else if (!gm) nMinorTag++;
    }
    for (const sm of src.matchAll(/<SweepGlint\b[^\n]*/g)) { if (file.endsWith('lib/glow.tsx')) continue; const pre = src.slice(src.lastIndexOf('\n', sm.index) + 1, sm.index + sm[0].length);
      if (!/gk\s*>=\s*0|bigFrame\(/.test(pre)) fail('GLINT', `${file}:${src.slice(0, sm.index).split('\n').length} SweepGlint 没有被 glint（gk）或 bigFrame(w, h) 守住——小卡 / 小图不许周期扫光`); }
  }
  for (const id of Object.keys(GLINT)) if (!GLINT_TIER[id]?.own && !refd.has(id)) fail('GLINT', `大卡 ${id} 有重点态，但源码里没有卡片传 glint={GLINT['${id}'][k]}`);
  for (const [id, os] of Object.entries(ONSET)) os.forEach((o, k) => { if (o < 0 || o > 9000) fail('GLINT', `${id} 第 ${k + 1} 张重点卡算不出进入重点态的帧（${o}）`); });
  const cnt = {}; let nShot = 0, nSweep = 0, nOld = 0, nMinorShot = 0;
  for (const fm of [...FILMS, ...EPISODES]) { const c = cnt[fm.name] = {now: 0, old: 0}; fm.shots.forEach((s, i) => {
    const id = s.comp ?? s.plan.id, cs = GOLD_FN[id], t = GLINT_TIER[id];
    const win = glintWindow(s.trim ?? 0, shotLen(s), s.hold?.len ?? 0, s.inTrans?.len ?? 0, fm.shots[i + 1]?.inTrans?.len ?? 0);
    if (t?.own) { const land = s.props?.land; if (land == null || (id === TZ_ID ? false : s.props?.dir === 'expand')) return; nShot++;
      if (land + GLINT_RULE.minLen > win.last) fail(fm.name, `第 ${i} 镜 ${id}（${t.role}）落定帧 ${land} 后放不下 ${GLINT_RULE.minLen} 帧扫光（可见窗口到 ${win.last}）`);
      else { c.now++; if (id === TZ_ID) c.old++; } return; }
    if (!cs) return;
    if (!t || t.glint !== 'major') { nMinorShot++; cs.forEach((cd, k) => { const r = glintCheck(cd, ONSET[id][k], win); if (r.need && r.ok) c.old++; }); return; }
    nShot++;
    cs.forEach((cd, k) => { const r = glintCheck(cd, GLINT[id][k], win); if (!r.need) return;
      if (!r.ok) fail(fm.name, `第 ${i} 镜 ${id} 第 ${k + 1} 张重点卡在本镜第 ${r.seen} 帧（组件帧）进入重点态，但扫光触发帧 ${GLINT[id][k]} → ${r.at} 放不进可见窗口 ${win.first}–${win.last}（至少 ${GLINT_RULE.minLen} 帧，且触发时卡片在重点态）`);
      else { c.now++; c.old++; } });
  }); nSweep += c.now; nOld += c.old; }
  const majors = Object.entries(GLINT_TIER).filter(([, t]) => t.glint === 'major').map(([id, t]) => `${id}（${t.role}）`), minors = Object.entries(GLINT_TIER).filter(([, t]) => t.glint === 'minor').map(([id]) => id);
  console.log(`✓ 重点卡扫光分级：大卡（单张主卡 ≥${GLINT_MAJOR.w}×${GLINT_MAJOR.h}）${majors.length} 个 ${majors.join('、')}；小卡 ${minors.length} 个一律不扫（${minors.join(' ')}）`);
  console.log(`✓ 重点卡扫光：源码 ${nTag} 处大卡传了触发帧、${nMinorTag} 处小卡重点态不传；图片框扫光只给 ≥${GLINT_MAJOR.w}×${GLINT_MAJOR.h} 的大图；样片 / 口播期 ${nShot} 个大卡镜头共 ${nSweep} 次扫光都落在可见窗口里（${GLINT_RULE.minLen}–${GLINT_RULE.len} 帧，不配音效），${nMinorShot} 个小卡镜头 0 次；全片扫光 ${nOld} → ${nSweep} 次（${Object.entries(cnt).filter(([, c]) => c.old || c.now).map(([n, c]) => `${n} ${c.old}→${c.now}`).join('，')}）`);
}
// 25 图片素材无文字（src/plan/art.ts，t190u）：public/art 每个文件都登记且 hasText: false；组件引用的图片都已登记；每期下载的图片素材也要标 hasText: false
{
  const dirOf = {}; for (const d of ['public/art', 'public']) for (const f of fs.readdirSync(d)) if (IMG_EXT.test(f) && fs.statSync(`${d}/${f}`).isFile()) dirOf[f] = d;
  const files = Object.keys(dirOf);
  for (const f of files) { const a = ART[f]; if (!a) fail('ART', `${dirOf[f]}/${f} 没登记（src/plan/art.ts，看过整张图后标 hasText）`); else if (a.hasText !== false) fail('ART', `${dirOf[f]}/${f} 自带数字或文字（hasText 不是 false）：画面上的数字 / 文字必须由组件按文案排字，换图或修图`); }
  for (const f of Object.keys(ART)) if (!files.includes(f)) fail('ART', `src/plan/art.ts 登记的 ${f} 在 public/art、public 里不存在`);
  const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []);
  const used = new Set();
  for (const file of walk('src')) { const src = fs.readFileSync(file, 'utf8'); for (const m of src.matchAll(/['"`](?:art\/)?([\w-]+\.(?:jpe?g|png|webp))['"`]/g)) used.add(m[1]); }
  for (const u of used) if (!ART[u]) fail('ART', `组件引用的图片 ${u} 没在 src/plan/art.ts 登记（hasText: false）`);
  let nDl = 0;
  for (const ep of EPISODES) { const mf = `public/video/ep/${epKey(ep.name)}/manifest.json`; if (!fs.existsSync(mf)) continue;
    for (const [t, v] of Object.entries(JSON.parse(fs.readFileSync(mf, 'utf8')).sources ?? {})) if (IMG_EXT.test(v.out ?? v.file ?? '')) { nDl++; if (v.hasText !== false) fail(ep.name, `下载的图片素材 ${t} 没标 hasText: false（图片不得自带数字或文字）`); } }
  console.log(`✓ 图片素材：public/art + public 内置 ${files.length} 张都登记且 hasText: false，组件引用 ${used.size} 张都已登记${nDl ? `，本期下载图片 ${nDl} 张都无文字` : ''}`);
}
// 26 画面缩成关键词卡（src/plan/kwcard.ts，t191u）：统一缓动、尺寸对数插值无跳变、卡片不压字幕区、整词一次出现；
//    每期每个 kwCards：词 ≤6 字且是这一镜台词原词（非占位 / 引导词）、素材登记在 kwcards.json 且审核标记全过（无文字 / 外国人 / 人民币 / 国徽国旗 / 宗教建筑）、
//    落定帧 = 关键词念完后 0–lagMax 帧且前后留够全屏 / 停留时间、音效峰值落在收缩中点 / 落定帧并压在人声下、不另加文字参数
{
  const NEG = process.env.PLAN_NEG;
  if (KWCARD.ease !== CAM_EASE) fail('KWCARD', `关键词卡缓动 ${KWCARD.ease} ≠ 统一缓动 ${CAM_EASE}`);
  for (const w of ['地铁', '核心板块', '六个字的词语']) { const c = cardBox(w); if (c.y + c.h >= KWCARD.subTop || c.x < SAFE.x0 || c.x + c.w > SAFE.x1 || c.y < SAFE.y0) fail('KWCARD', `「${w}」卡片 ${c.x},${c.y} ${c.w}×${c.h} 压到字幕区 / 出安全区（底边要 < ${KWCARD.subTop}）`); }
  for (const dir of KW_DIRS) { let prev = mediaBox('核心板块', kwK(0, 60, dir)), vmax = 0;
    for (let f = 1; f <= 80; f++) { const b = mediaBox('核心板块', kwK(f, 60, dir)), v = Math.abs(Math.log(b.w / prev.w)); vmax = Math.max(vmax, v); if (v > MOVE_RULE.maxStep.lnS) fail('KWCARD', `${dir} 第 ${f} 帧尺寸一帧变化过大（ln ${v.toFixed(3)}）`); prev = b; }
    const e0 = Math.abs(Math.log(mediaBox('核心板块', kwK(60 - KWCARD.dur + 1, 60, dir)).w / mediaBox('核心板块', kwK(60 - KWCARD.dur, 60, dir)).w));
    if (e0 > vmax * .1) fail('KWCARD', `${dir} 起步速度不为 0（${e0.toFixed(4)}），不是 ${CAM_EASE} 缓动`); }
  let src = fs.readFileSync('src/mg/media.tsx', 'utf8');
  if (NEG === 'kwc_src_split') src = src.replace('>{word}<', '>{[...word].map((ch, i) => <span key={i} style={{opacity: cl((f - land + i * 3) / 6)}}>{ch}</span>)}<');
  if (/\[\.\.\.word\]|word\.split|Array\.from\(word\)/.test(src)) fail('KWCARD', 'src/mg/media.tsx 把关键词拆成单字逐个出现（要求整词一次出现）');
  if (!/kwK\(/.test(src) || /spring\(|interpolate\(/.test(src)) fail('KWCARD', 'src/mg/media.tsx 收缩进度没走 kwcard.ts 的 kwK（统一缓动）');
  let nKw = 0;
  for (const ep of EPISODES) {
    const stA = []; let t = 0; ep.shots.forEach((s, i) => { if (i) t -= s.inTrans.len; stA.push(t); t += shotLen(s); });
    ep.shots.forEach((s, i) => {
      if (s.plan.id !== KWCARD_ID) return; nKw++;
      const p = {...s.props}, g = ep.groups[i] ?? [];
      if (NEG === 'kw_long') p.word = '一线强二线核心板'; if (NEG === 'kw_not_in_line') p.word = '学区划片'; if (NEG === 'kw_dir') p.dir = 'zoom';
      if (NEG === 'kw_extra') p.sub = '经过几年密集换手'; if (NEG === 'kw_late') p.land += 60;
      const text = g.map((k) => ep.subs[k].text).join('');
      const ends = g.map((k) => kwEndFrame(ep.subs[k], p.word)).filter((v) => v != null);
      const toEp = (cf) => stA[i] + cf - (s.trim ?? 0) + (s.hold && cf - (s.trim ?? 0) >= s.hold.at ? s.hold.len : 0);
      const landEp = toEp(p.land), visFrom = stA[i] + (s.inTrans?.len ?? 0) / 2, nxt = ep.shots[i + 1], visTo = nxt ? stA[i + 1] + nxt.inTrans.len / 2 : stA[i] + shotLen(s);
      const mf = `public/${String(p.src).replace(/[^/]+$/, '')}kwcards.json`;
      let man = null; if (fs.existsSync(mf)) { const all = JSON.parse(fs.readFileSync(mf, 'utf8')).sources ?? {}; man = Object.values(all).find((v) => v.out === p.src) ?? null; }
      if (man && NEG === 'kw_flag') man = {...man, religiousBuildings: true}; if (man && NEG === 'kw_textfree') man = {...man, textFree: false}; if (NEG === 'kw_unlisted') man = null;
      if (!fs.existsSync(`public/${p.src}`)) fail(ep.name, `第 ${i} 镜关键词卡素材 public/${p.src} 不存在`);
      for (const b of kwCheck({word: p.word, text, dir: p.dir, land: p.land, kwEnd: ends[0] ?? null, landEp, visFrom, visTo, src: p.src, manifest: man, props: p})) fail(ep.name, `第 ${i} 镜关键词卡：${b}`);
      if (p.word && (isPlaceholder(p.word) || CTA_RE.test(p.word))) fail(ep.name, `第 ${i} 镜关键词「${p.word}」是占位词 / 引导词`);
      // 音效：峰值 = 动作帧；动作帧 = 收缩中点 / 落定帧；电平在人声下
      const want = kwCues(p.land, KW_DIRS.includes(p.dir) ? p.dir : 'collapse').map(toEp), evs = ep.sfx.filter((e) => e.shot === i && e.src === 'cue');
      want.forEach((w, k) => { const e = evs.find((x) => Math.abs(x.anchor - w) <= SFX_PEAK_TOL && NEG !== 'kw_sfx');
        if (!e) fail(ep.name, `第 ${i} 镜关键词卡${k ? '落定' : '收缩'}帧 ${Math.round(w)} 没有对齐的音效（峰值 ±${SFX_PEAK_TOL} 帧）`);
        else if (e.gainDb > -18) fail(ep.name, `第 ${i} 镜关键词卡音效 ${e.cat} ${e.gainDb}dB 盖过人声（≤ -18dB）`); });
    });
  }
  console.log(`✓ 关键词卡：统一 ${CAM_EASE} 缓动、尺寸对数插值无跳变、卡片在字幕区之上、整词一次出现${nKw ? `；口播期 ${nKw} 张卡的词都取自本镜台词、素材审核全过、落定帧跟着关键词、收缩 / 落定音效峰值对齐且在人声下` : ''}`);
}
// 27 标题放大（src/plan/titlezoom.ts、src/scenes/S3FocusZoom.tsx，t192u）：统一缓动、缩放无跳变、放大后的重点词不压字幕区、整行一次出现；
//    每期每处：标题 = 这句台词原文（4–14 字）、重点词 ≤6 字在标题里、落定帧 = 重点词念完后 0–30 帧、整行可见期间字幕让位（不重复堆字）、shimmer 峰值对准落定帧且在人声下
{
  const NEG = process.env.PLAN_NEG;
  if (TZ.ease !== CAM_EASE) fail('TITLEZOOM', `标题放大缓动 ${TZ.ease} ≠ 统一缓动 ${CAM_EASE}`);
  { const L = tzLayout('选房先看的不是装修是通勤', '通勤'); let p0 = tzWorld(L, tzK(0, 60)).s, vmax = 0;
    for (let f = 1; f <= 100; f++) { const w = tzWorld(L, tzK(f, 60, true)).s, v = Math.abs(Math.log(w / p0)); vmax = Math.max(vmax, v); if (v > MOVE_RULE.maxStep.lnS) fail('TITLEZOOM', `第 ${f} 帧缩放一帧变化过大（ln ${v.toFixed(3)}）`); p0 = w; }
    const L14 = tzLayout('一二三四五六七八九十一二三四', '四五六七八九'); if (L14.w > SAFE.x1 - SAFE.x0 || L14.kn * L14.cell * L14.S > SAFE.x1 - SAFE.x0 || TZ.cy + L14.size * L14.S * .6 >= TZ.subTop) fail('TITLEZOOM', '14 字标题 / 6 字重点词放大后出安全区或压字幕区'); }
  let src = fs.readFileSync('src/scenes/S3FocusZoom.tsx', 'utf8');
  if (NEG === 'tz_src_split') src = src.replace('opacity: op * ro', 'opacity: op * ro * Math.min(1, Math.max(0, (f - i * 3) / 6))');
  if (/f - i \*|i \* \d+\)|delay/.test(src)) fail('TITLEZOOM', 'src/scenes/S3FocusZoom.tsx 标题逐字错开出现（要求整行一次出现）');
  if (!/tzK\(/.test(src) || /spring\(|interpolate\(/.test(src)) fail('TITLEZOOM', 'src/scenes/S3FocusZoom.tsx 推近进度没走 titlezoom.ts 的 tzK（统一缓动）');
  let nTz = 0;
  for (const ep of EPISODES) { const st = epStarts(ep.shots);
    ep.shots.forEach((s, i) => { if (s.plan.id !== TZ_ID) return; nTz++;
      const p = {...s.props}; if (NEG === 'tz_long') p.title = '第二 二手房已经成为了市场的成交主力'; if (NEG === 'tz_key') p.keyWord = '学区划片'; if (NEG === 'tz_late') p.land += 50;
      const k = ep.subs.findIndex((l) => l.hideTo != null && l.from >= st[i] - 30 && l.from < st[i] + shotLen(s)), line = ep.subs[k] ?? ep.subs[ep.groups[i][0]];
      const lineText = NEG === 'tz_not_line' ? '买二手房别只盯房东降了多少' : line.text;
      const toEp = (cf) => st[i] + cf - (s.trim ?? 0), landEp = toEp(p.land), nx = ep.shots[i + 1];
      const visFrom = st[i] + s.inTrans.len / 2, visTo = nx ? st[i + 1] + nx.inTrans.len / 2 : st[i] + shotLen(s);
      for (const b of tzCheck({title: p.title, key: p.keyWord, lineText, land: p.land, landEp, kwEnd: kwEndFrame(line, p.keyWord), visFrom, visTo, lineTo: line.to, back: p.back, hideTo: NEG === 'tz_nohide' ? undefined : line.hideTo, props: p})) fail(ep.name, `第 ${i} 镜标题放大：${b}`);
      const e = ep.sfx.find((x) => x.shot === i && x.src === 'cue' && Math.abs(x.anchor - landEp) <= SFX_PEAK_TOL && NEG !== 'tz_sfx');
      if (!e) fail(ep.name, `第 ${i} 镜标题放大落定帧 ${landEp} 没有对齐的音效（峰值 ±${SFX_PEAK_TOL} 帧）`); else if (e.gainDb > -18) fail(ep.name, `第 ${i} 镜标题放大音效 ${e.gainDb}dB 盖过人声`);
    });
  }
  console.log(`✓ 标题放大：统一 ${CAM_EASE} 缓动、缩放无跳变、14 字标题 / 6 字重点词放大后不出安全区不压字幕、整行一次出现${nTz ? `；口播期 ${nTz} 处标题都是台词原句、重点词在句中、落定跟着重点词、整行可见时字幕让位、落定音效对齐且在人声下` : ''}`);
}
// 28 自动选位（src/plan/autoplace.ts，t192u）：触发词表只收可视名词、样例词不进选位；每期：关键词卡 / 标题放大的镜不在片头前 10s、
//    不与清晰航拍窗 / 地图 / 结论卡同镜或相邻、关键词卡间隔 ≥40s 且全片 ≤ 上限、标题放大只在小节开头 / 结论引出句、进出运镜不同、没有素材的不硬上
{
  const NEG = process.env.PLAN_NEG;
  for (const c of KW_NOUNS) for (const w of c.words) if (!isVisualNoun(w)) fail('AUTO', `触发词「${w}」不是可视名词（抽象词 / 超过 6 字）`);
  const src = fs.readFileSync('src/plan/autoplace.ts', 'utf8'); if (/DEMO_KEYWORDS/.test(src.slice(src.indexOf('export const planAuto')))) fail('AUTO', 'planAuto 读了样例词 DEMO_KEYWORDS（选位只认通用词表）');
  let nA = 0;
  for (const ep of EPISODES) { const st = epStarts(ep.shots), used = ep.shots.map((s, i) => (s.plan.id === KWCARD_ID || s.plan.id === TZ_ID ? i : -1)).filter((i) => i >= 0);
    if (NEG === 'auto_early') used.push(1); if (NEG === 'auto_near') used.push(ep.shots.findIndex((s) => s.clear));
    const bad = new Set(ep.shots.flatMap((s, i) => (s.clear || s.comp === 'MG33-QuoteCard' || typeOf(s) === 'map' ? [i - 1, i, i + 1] : [])));
    const kwFrames = used.filter((i) => ep.shots[i]?.plan.id === KWCARD_ID).map((i) => st[i]); if (NEG === 'auto_gap' && kwFrames.length) kwFrames.push(kwFrames[0] + 300);
    for (const i of used) { const s = ep.shots[i], nx = ep.shots[i + 1]; nA++;
      if (st[i] < AUTO.introSec * 30) fail(ep.name, `第 ${i} 镜自动放的 ${s?.plan.id ?? ''} 在片头前 ${AUTO.introSec}s`);
      if (bad.has(i)) fail(ep.name, `第 ${i} 镜 ${s?.plan.id ?? ''} 与清晰航拍窗 / 地图 / 结论卡同镜或相邻`);
      if (s && nx && s.move === nx.move) fail(ep.name, `第 ${i} 镜 ${s.plan.id} 进出两个衔接都是 ${s.move}`);
      if (s?.plan.id === TZ_ID) { const g = ep.groups[i], l = ep.subs[g[0]]; if (!OPENER_RE.test(l.text) && !CONCLUDE_RE.test(l.text)) fail(ep.name, `第 ${i} 镜标题放大不在小节开头 / 结论引出句（${l.text}）`); }
      if (s?.plan.id === KWCARD_ID && !isVisualNoun(s.props.word)) fail(ep.name, `第 ${i} 镜关键词卡「${s.props.word}」不是触发词表里的可视名词`); }
    kwFrames.sort((a, b) => a - b).forEach((f, k) => { if (k && f - kwFrames[k - 1] < AUTO.kw.gapSec * 30) fail(ep.name, `关键词卡间隔 ${((f - kwFrames[k - 1]) / 30).toFixed(1)}s < ${AUTO.kw.gapSec}s`); });
    if (kwFrames.length > AUTO.kw.max) fail(ep.name, `关键词卡 ${kwFrames.length} 张 > ${AUTO.kw.max}`);
    const auto = ep.auto ?? [];
    if (NEG === 'auto_hard') auto.push({kind: 'kw', shot: 4, line: 9, text: '', word: '新房', status: 'applied', why: ''});
    for (const p of auto.filter((p) => p.kind === 'kw' && p.status === 'applied')) if (ep.shots[p.shot]?.plan.id !== KWCARD_ID || !fs.existsSync(`public/${ep.shots[p.shot].props?.src}`)) fail(ep.name, `自动选位第 ${p.shot} 镜「${p.word}」没有过审素材却标成已用（应降级回原组件）`);
    if (ep.auto) console.log(`✓ ${ep.name} 自动选位：${ep.auto.filter((p) => p.status === 'applied').map((p) => `${p.kind === 'kw' ? '关键词卡' : '标题放大'}「${p.word}」第 ${p.shot} 镜`).join('，') || '无'}；降级 ${ep.auto.filter((p) => p.status === 'fallback').length} 处`);
  }
  console.log(`✓ 自动选位：触发词表 ${KW_NOUNS.reduce((n, c) => n + c.words.length, 0)} 个通用可视名词（样例词不进选位）${nA ? `；口播期 ${nA} 处自动落位都避开片头 10s / 清晰窗 / 地图 / 结论卡，间隔与数量在上限内` : ''}`);
}
if (errors) { console.error(`\n${errors} 处不通过`); process.exit(1); }
console.log('\nplan:check 全部通过');
