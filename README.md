# 小滕风格模板6.0

房产科普 / 买房决策类 16:9 动效视频模板（Remotion 4，1920×1080，30fps）。由「运镜动效独立测试 v3.1」定版。

- **AI 执行规则（硬规则，先读）**：`SKILL.md`
- 细则：`PLAN.md`（规划与约束、65 个组件清单、运镜 / 转场语法、片头与字幕规范、地图路线规则、素材搜索指令）
- 标准画面：`references/`（`00_关键帧总览.jpg`、`01_样片A背景拼图总览.jpg` 和几张代表关键帧）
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

音频 → 时间码字幕 → 在 `src/plan/compose.ts` 按 `Script` 格式写本期文案 → 编排器按关系词定转场、按关键词字典选组件（同期不重复）→ `bash tools/fetch_bg.sh <期名>` 现搜现下背景 → `npm run plan:check` 全部通过 → 只出关键帧预览（`npm run stills:v31`）→ 老板确认后 `npm run render` → 确认后才导出。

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
npm run plan:check      # 分镜秒级检查（运镜目的/急推/保持段/透明度/安全区/字幕/翻牌顺序/组件数/串联衔接/地图过桥/字幕无标点/背景 ≤2 次且不相邻）
npm run render          # 先 plan:check，再出全部整片；可带 intros|films|cat7|overview|cats|story 只出一部分
npm run stills:v31      # 先 plan:check，只出 v3.1 关键帧预览（可带组名）
bash tools/fetch_bg.sh <期名> [--plan]   # 每期背景素材现搜现下 → public/video/ep/<期名>/
python3 tools/make_bg_mosaic.py <段表.json> <输出.jpg> <标题>   # 背景拼图总览
npm run check:flicker   # 成片逐帧亮度检查
npm run studio
```
