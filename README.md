# 小滕风格模板6.0

房产科普 / 买房决策类 16:9 动效视频模板（Remotion 4，1920×1080，30fps）。由「运镜动效独立测试 v3.1」定版。

- **AI 执行规则（硬规则，先读）**：`SKILL.md`
- 细则：`PLAN.md`（规划与约束、65 个组件清单、运镜 / 转场语法、片头与字幕规范、地图路线规则、素材搜索指令）
- 标准画面：`references/`（`00_关键帧总览.jpg`、`01_样片A背景拼图总览.jpg` 和各版本代表关键帧；v6.0.3 见 `18`–`28`）
- 分镜数据：`src/plan/`（`plans.ts`、`mg.ts`、`pe.ts`、`reel.ts`、`compose.ts` 编排器、`intro.ts` 片头、`subkeys.ts` 字幕、`geo.ts` 地图水域 / 桥 / 道路图、`bgmap.ts` 背景规则）
- 组件：`src/mg/`、`src/pe/`、`src/scenes/`、`src/intro/`，注册表 `src/registry.tsx`；摄像机与串联 `src/lib/`
- 署名 / 口号：`src/brand.ts`（示例值，按本期填写，留空不显示）
- 模板里的文案、数字、地图底图都是**示例**。

## 安装

```bash
npm install          # 依赖见 package.json（Remotion 4.0.484 / React 19 / TS 5.9），仓库不带 node_modules
npx tsc --noEmit -p . && npm run plan:check
```

## 出片流程（详见 SKILL.md 第二节）

音频 → 时间码字幕（`tools/ep_subs.py`）→ 每句重点词（`tools/sub_kw.mjs` 建议 + 逐句核对，写进 `fix.json` 的 `kw`）→ 写 `src/plan/ep/<期名>.ts`（`composeTimed`，首组只放第一句）并在 `src/plan/episodes.ts` 登记 → 编排器按关系词定转场、按关键词字典选组件（同期不重复）→ `bash tools/fetch_bg.sh <期名>` 现搜现下背景 → `npm run plan:check` 全部通过 → 只出关键帧预览（`npm run stills:v31`）→ 老板确认后 `npm run render` → 确认后才导出。

## 背景素材（每期现搜现下）

- **模板 / skill 不内置任何视频素材，每期现搜现下：**
  - `bash tools/fetch_bg.sh <期名> --plan`：逐句提取画面关键词和搜索词，写出 `work/ep/<期名>/bg_plan.json`；
  - `bash tools/fetch_bg.sh <期名>`：在 Pexels / Pixabay 搜 1080p+ 素材并下载。key 从 `PEXELS_API_KEY` / `PIXABAY_API_KEY` 读；没有 key 就由 AI 网页搜索后填 `picks`；
  - 处理好的背景在 `public/video/ep/<期名>/`，来源记在 `manifest.json`。
- `src/plan/bgmap.ts` 是「关键词 → 画面标签 → 搜索词」规则，以航拍为主。钱相关关键词也用住宅区 / 城市航拍或无人空镜。
- **素材搜索指令（老板 t168u，t169u 更正，硬规则）**：
  1. **优先级**：城市 / 楼盘航拍为主，占绝大多数（无人机俯拍、天际线、小区、道路车流、江河大桥、夜景）；其次是无人物空镜（样板间、计算器账单、钥匙、建筑细节）。
  2. **硬性禁止**：外国人 / 非东亚面孔；人民币；国徽、国旗（含中国国旗）、党政标志。外币可以用。尽量避开外文招牌、外国车牌、教堂。不要水印，不要低清。
  3. **尽量选中国城市**：搜索词带 China / Shanghai / Shenzhen / Chongqing / Changsha aerial 等。有人物只允许东亚面孔，每期最多 1 段。
  4. **规格**：1080p+，时长 ≥8s；同一素材每期 ≤2 次且不相邻。
  5. **标注**：每条入选素材在 manifest 里标注 desc / people / eastAsian / aerial / foreignSigns / has_rmb / has_national_emblem_or_flag / city（看过画面再填）。
     plan:check 在这些情况报错：标注缺失、非东亚人物、外国标志、含人民币或国徽国旗（含未标注）、航拍 <60%、有人物超过 1 段。
- 编排器规则：同一视频内同一素材最多用 2 次，且不能相邻连用（`pickBgs`，plan:check 第 12 项）。
- **不进仓库**（见 `.gitignore`）：`node_modules/`、`work/`（搜索单、原片）、`public/video/ep/*`（每期背景）、`previews/`、`out/`。
- 详见 PLAN.md「十」（第 0 节是素材搜索指令）。

## 命令
```bash
npm run plan:check      # 分镜秒级检查（开头钩子/音效峰值/MG 标签/场景匹配/软收尾卡、运镜目的/急推/保持段/透明度/安全区/字幕/翻牌顺序/组件数/串联衔接/口播期编排/文案适配/画面文字/音效/地图过桥/字幕无标点/背景/整句直出+重点词/开头节奏）
npm run render          # 先 plan:check，再出全部整片；可带 intros|films|cat7|overview|cats|story 只出一部分
npm run stills:v31      # 先 plan:check，只出 v3.1 关键帧预览（可带组名）
bash tools/fetch_bg.sh <期名> [--plan]   # 每期背景素材现搜现下 → public/video/ep/<期名>/（gblur σ7）
node tools/fetch_bg.mjs <期名> --clear-only   # v6.0.3：给航拍生成不虚化的 <tag>.clear.mp4 + 测亮度；picks 里逐条写 clearReviewed / clearNote（看过清晰画面）
node --no-warnings tools/plan_kwcards.mjs <期名>   # v6.0.3 t192u：按自动选位生成关键词卡素材草案 work/ep/<期名>/kwcard_plan.json
node --no-warnings tools/fetch_kwcard.mjs <期名>   # v6.0.3：关键词卡素材（规则 26）每期现下，读 work/ep/<期名>/kwcard_plan.json，写 kwcards.json
python3 tools/gen_floorplan.py   # v6.0.3：重新生成无文字的户型线稿 public/art/floorplan.png（内置图片不得自带数字或文字，登记见 src/plan/art.ts）
node --no-warnings tools/fetch_sfx.mjs <期名>      # 每期音效现搜现下（CC0 / Pixabay），完成后自动实测峰值
node --no-warnings tools/sfx_peaks.mjs <期名>      # 单独重测音效峰值 → manifest peakSec + src/plan/ep/<期名>.sfx.ts
npm run plan:neg        # v6.0.2 反例测试：每条新规则改坏一处必须被拦下
node --no-warnings tools/sub_kw.mjs work/ep/<期名> [--write]   # 每句重点词建议（AI 必须逐句核对）
node --no-warnings scripts/stills_ep.mjs <期名>    # 口播期关键帧（每句 1 张，不出整片）
node --no-warnings scripts/render_ep.mjs <期名> [--hq]   # 老板确认后才出口播期整片（自动校正 AAC 延迟）
python3 tools/make_bg_mosaic.py <段表.json> <输出.jpg> <标题>   # 背景拼图总览
npm run check:flicker   # 成片逐帧亮度检查
npm run studio
```

## 更新记录

### v6.0.3（2026-11-26，tag v6.0.3）
- **清晰航拍穿插**（规则 21）：正片里穿插 2–2.4s 不虚化的航拍清晰窗，避开开头 / 转场 / 动作帧，总长 ≤ 正片 10%。
- **运镜预设库与分层视差**（规则 22）：统一 SMOOTH 缓动、相邻不重复、交接帧速度连续；文字卡推入照片卡、Z 轴纵深推拉。
- **光效**（规则 23）：单层上限 .50，只用金 / 冰蓝；地图核心区呼吸光晕 + 扫光 + 描边流光 + 落点光圈。
- **重点卡扫光**（规则 24）：卡片进入重点态时扫一次；老板 t196u 后**只有大卡扫光**（`GLINT_TIER` major：单张主卡且 ≥600×260，结论金句卡 / 对比价差卡 / 抽屉主卡 / 标题放大落定 / 关键词卡），三连卡、列表、宫格、节点、小格一律不扫。
- **图片素材无文字**（规则 25）：户型图改代码生成的无字线稿，内置图片登记 `hasText: false`。
- **关键词卡**（规则 26，MG43）：全屏画面边播边缩成关键词卡；**标题放大**（规则 27，S3-FocusZoom）；**自动选位**（规则 28）：按通用触发词表 / 小节开头句自动落位，无素材降级。
- 反例测试 `npm run plan:neg` 相应增加（含 t196u 扫光分级 7 条）。
- 新预览：`references/18`–`28`（清晰航拍插段、文字卡推入照片卡推拉运镜五帧、地图核心区光效、大卡扫光 · 结论金句卡、大卡扫光 · 关键词卡、小卡不扫对照（三连卡）、无字户型图、关键词卡五帧序列、标题放大五帧序列、标题放大落定、自动选位关键词卡）。
- 回退：`git checkout v6.0.2`（f2f8e17）。

### v6.0.2（2026-11-25，tag v6.0.2）
- **开头钩子**：首屏 0–44 帧从文案原文摘的大字钩子（冲突/损失/判断 > 带单位数字 > 问句，4–12 字，不和首屏字幕重复），3 帧砸下 + hit，44 帧离场后标题落定。plan:check 16。
- **音效峰值对齐**：下载时实测每个音效的峰值偏移，起播 = 动作帧 − 峰值；转场 whoosh 峰值落在视觉穿越帧（±2 帧）。横移 whoosh −19dB、shimmer −20dB（各升 2dB），关键词处 ≤−23dB。plan:check 8e。
- **MG 标签**：禁止「因素一 / FACTOR ONE / Item 1」等占位标签；标签 2–6 字且出自本段文案（或本期近义词表）。修了 S1、S6a 的占位默认值。plan:check 13b / 18。
- **背景按场景匹配**：本段 kw → 文案 → 具体房产场景表（可扩充）→ 画面，城市航拍兜底并记原因；匹配率 ≥70%；manifest 记匹配词。plan:check 12b。
- **软收尾卡**：署名后 2–3s 的预告 / 悬念 / 一句话回顾卡，不引导关注点赞（钩子、收尾卡、MG、口号全查）。plan:check 19。
- 反例测试 `npm run plan:neg`。
- 新预览：`references/12`–`17`（开头钩子首屏、钩子离场后标题落定、MG 标签取自文案、沙盘背景（无宗教建筑）、软收尾卡（亮度跟正片）、正片组件匹配）；`08`（6.0.1 片头首帧无钩子）已被 12 取代，删除。
- **预览后修订（老板 t186u）**：① 收尾卡亮度跟正片走：成片亮度 ≈ 正片中位 × 1.2（实测素材亮度 `tools/bg_luma.mjs` + 遮挡标定，自动挑收尾背景和倍数，plan:check 19b/19c）；② 背景素材避开宗教建筑（圆顶 / 十字架 / 尖塔），必填标注 `religiousBuildings`；③ 组件词表 `LEXICON` 改为通用语义类别，清掉某期文案短语（plan:check 20 + 通用句子单测）。

### v6.0.1（2026-11-25）
- **开头节奏更紧凑**（老板 t182u）：片头 5s → 3.2–4.0s（96–120 帧，按首句长度生成），0 帧起飞、不定格；飞字 12–42 帧均匀掠过，标题 66 帧落定，慢漂中段二次扫光。plan:check 第 15 项：前 5s 变化点 ≥7 个、首个 ≤6 帧、间隔 ≤30 帧（1.0s）；5s 内开始的镜头 ≤6s；前 10s 不定格。
- **字幕整句直出**（老板 t182u）：`SUB_REVEAL = 'line'`，每句起点帧整行出现，不再按短语 / 台词节奏逐段出现。plan:check 14a 查常量和组件源码。
- **每句都标重点词**（老板 t182u）：字幕数据加 `kw`（1–2 个、2–6 字、合计 ≤40%、句中原词），样式同原数字高亮（香槟金渐变 + 金色下划光）。`tools/sub_kw.mjs` 出建议，`tools/ep_subs.py` 从 `fix.json` 写入。plan:check 14b 每句检查。
- **背景虚化降 30%**（老板 2026-11-25）：`gblur σ10 → σ7`（`BG_BLUR`），压暗调色、提亮、色板不变；manifest 记 `blurSigma`，旧素材提示重跑。
- 合入此前已确认的规则：口播期真实音频时间码编排（`composeTimed`、`episodes.ts`、`render_ep.mjs` 自动校正 AAC 2048 采样延迟、`tools/av_lag.py`、`tools/check_ep.py`）、MG 按文案适配（8c，`adapt.ts`）、画面文字规范（8d / 13，`textfit.ts`）、音效规划（8e / 8f，`sfx.ts`、`tools/fetch_sfx.mjs`）。
- 新预览：`references/08`–`11`（样片 A 关键帧：片头前飞、标题落定、换句首帧整句直出、正片重点词）。

### v6.0.0（2026-11-25）
- v3.1 定版：SKILL 硬规则、编排器、plan:check、素材现搜现下、地图沿路过桥、无标点字幕。
