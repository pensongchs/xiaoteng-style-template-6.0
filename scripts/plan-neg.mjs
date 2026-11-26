#!/usr/bin/env node
/** v6.0.2 / v6.0.3 反例测试：每条新规则故意改坏一处，plan:check 必须不通过并报出对应原因（需要口播期的用例在没有口播期的工程里跳过）。
 *  用法：node --no-warnings scripts/plan-neg.mjs   （在模板目录或任一期工程目录里跑） */
import {spawnSync} from 'node:child_process';
import {EPISODES} from '../src/plan/episodes.ts';
import {isPlaceholder, hookTier, derived, CTA_RE} from '../src/plan/script.ts';
import {lexOf} from '../src/plan/compose.ts';
import {kwEndFrame, kwCheck} from '../src/plan/kwcard.ts';
const CASES = [
  ['hook_missing', /没有开头钩子/], ['hook_long', /要求 4–12 字/], ['hook_not_verbatim', /不是第 \d+ 句文案的原文片段/], ['hook_dup_subtitle', /首屏同屏字幕|首屏正在念/],
  ['hook_low_tier', /更高档/], ['hook_cta', /引导关注/], ['hook_not_in_plan', /必须把 hook 写进/, true],
  ['sfx_peak_off', /峰值 f\d+ 没对齐转场穿越帧/, true], ['sfx_old_start', /没对齐转场穿越帧/, true], ['sfx_peak_mismatch', /峰值偏移 \d+ 帧 ≠ 本期实测|manifest .* ≠ 计划 SFX_PEAKS/, true], ['sfx_too_loud', /电平 .* 越界/, true],
  ['label_placeholder', /占位词/], ['label_not_derived', /不是从本段文案来的/, true],
  ['bg_low_match', /背景场景匹配 0\//], ['bg_no_record', /没有背景匹配记录/],
  ['outro_missing', /没有软收尾卡/], ['outro_cta', /引导关注 \/ 互动词/], ['outro_long', /要求 4–16/], ['outro_not_derived', /不是从本期文案来的/], ['outro_bad_kind', /收尾卡类型/],
  ['tagline_cta', /口号 BRAND.tagline/],
  ['outro_dark_lift', /收尾卡提亮 0.8 不在/], ['outro_dark_veil', /收尾卡遮罩 .* 太黑/], ['outro_dark_luma', /收尾卡亮度估算 .*要求/, true],
  ['bg_religious', /宗教建筑元素/, true], ['bg_religious_unlabeled', /缺标注 religiousBuildings/, true], ['lexicon_sentence', /太长，像某期文案原句/],
  // v6.0.3 规则 21 清晰航拍穿插
  ['clear_too_long', /清晰窗 150 帧，要求/, true], ['clear_early', /内不放清晰段/, true], ['clear_on_action', /压到组件 \/ 转场 \/ 重点卡扫光动作帧/, true], ['clear_not_aerial', /不是航拍/, true],
  ['clear_pin_subzone', /出了安全区/, true], ['clear_pin_label', /定位标签「学区划片」不是从本段文案来的/, true], ['clear_none', /清晰航拍穿插 0 段/, true],
  ['clear_unreviewed', /清晰版没看过/, true], ['clear_luma', /清晰版亮度 .* 不一致/, true],
  // v6.0.3 规则 22 运镜预设
  ['move_repeat', /和上一个衔接重复/], ['move_kind_mismatch', /不能用在 cross 转场/], ['move_len', /过渡 40 帧，要求/], ['move_ease', /缓动 linear ≠ 统一缓动/],
  ['move_jump', /一帧变化过大/], ['move_velocity', /交接帧速度不连续/], ['shotmove_over', /整镜运镜 pushIn 幅度越界/], ['shotmove_repeat', /整镜运镜 .* 和上一镜重复/], ['photo_list', /图片卡组件名单和源码扫描不一致/],
  // v6.0.3 规则 23 光效
  ['glow_alpha', /光效 sweep 强度 0.6 超上限/], ['glow_color', /不在色板/], ['glow_period', /扫光每 30 帧一次/],
  // v6.0.3 t190u 规则 24 重点卡扫光触发 / 25 图片素材无文字
  ['glint_late', /扫光触发帧 500 → \d+ 放不进可见窗口/], ['glint_never', /算不出进入重点态的帧/], ['glint_src_missing', /S5FlipCompare.tsx:\d+ <Glass> 有重点态 gold 但没传扫光触发帧/], ['glint_unknown', /没登记的 GLINT\['MG99-Fake'\]/],
  ['art_has_text', /floorplan.png 自带数字或文字/], ['art_unregistered', /mortgage.jpg 没登记/],
  // v6.0.3 t191u 规则 26 画面缩成关键词卡
  ['kwc_ease', /关键词卡缓动 linear ≠ 统一缓动/], ['kwc_subzone', /压到字幕区/], ['kwc_src_split', /拆成单字逐个出现/],
  ['kw_long', /8 字，超过 6 字/, true], ['kw_not_in_line', /「学区划片」不在这一镜台词里/, true], ['kw_flag', /religiousBuildings 应为 false/, true], ['kw_textfree', /textFree 应为 true/, true],
  ['kw_dir', /dir=zoom 不是 collapse/, true], ['kw_extra', /不得另加文字 \/ 参数：sub/, true], ['kw_late', /落定帧比关键词念完晚 \d+ 帧/, true], ['kw_sfx', /落定帧 \d+ 没有对齐的音效/, true],
  ['kw_unlisted', /没在同目录 kwcards.json 里登记/, true],
];
let bad = 0, run = 0, skip = 0;
for (const [c, re, needEp] of CASES) {
  if (needEp && !EPISODES.length) { skip++; console.log(`- ${c}：本工程没有口播期，跳过`); continue; }
  run++;
  const r = spawnSync('node', ['--no-warnings', 'scripts/plan-check.mjs'], {env: {...process.env, PLAN_NEG: c}, encoding: 'utf8'}), out = r.stdout + r.stderr;
  const errs = out.split('\n').filter((l) => l.startsWith('✗')), hit = errs.find((l) => re.test(l));
  if (r.status === 0 || !hit) { bad++; console.error(`✗ ${c}：${r.status === 0 ? 'plan:check 居然通过了' : '没报出预期原因 ' + re}`); } else console.log(`✓ ${c}：被拦下（${hit.trim().slice(0, 100)}）`);
}
// 纯函数反例
const unit = [
  ['占位词 因素一', isPlaceholder('因素一')], ['占位词 FACTOR ONE', isPlaceholder('FACTOR ONE')], ['占位词 第二点', isPlaceholder('第二点')], ['占位词 Item 3', isPlaceholder('Item 3')],
  ['真标签 不算占位', !isPlaceholder('低层挡光')], ['长台词不算占位', !isPlaceholder('第三个最容易被忽略的是视野')],
  ['钩子档位 冲突=1', hookTier('别被建筑面积骗了') === 1], ['钩子档位 数字=2', hookTier('等梯不超 2 分钟') === 2], ['钩子档位 问句=3', hookTier('这套房还能买吗', '这套房还能买吗？') === 3], ['钩子档位 平叙=9', hookTier('今天聊聊楼层') === 9],
  ['标签派生 命中', derived('先算价差', '二手房先算价差再出手')], ['标签派生 不命中', !derived('学区划片', '老小区要先看物业')], ['标签近义词', derived('房龄', '楼龄老的房子', {房龄: '楼龄'})],
  ...['关注', '点赞', '收藏', '转发', '三连', '点个关注', '记得关注', '私信', '加微', 'follow me'].map((w) => [`CTA ${w}`, CTA_RE.test(w)]), ['CTA 不误伤', !CTA_RE.test('先算月供再出手')],
];
for (const [n, ok] of unit) { run++; if (!ok) { bad++; console.error(`✗ ${n}`); } }
console.log(`${bad ? '✗' : '✓'} 反例 ${run} 条（${unit.length} 条纯函数 + ${run - unit.length} 条注入 plan:check）${bad ? `，${bad} 条没拦住` : '全部被拦下'}${skip ? `；跳过 ${skip} 条（无口播期）` : ''}`);
process.exit(bad ? 1 : 0);
