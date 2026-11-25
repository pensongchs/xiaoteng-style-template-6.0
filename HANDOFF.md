# HANDOFF · 小滕风格模板6.0 → GitHub 私密仓库

给 GitHub 仓库管理员。远端：`https://github.com/pensongchs/xiaoteng-style-template-6.0`（Private），分支 `main`。

## 推送信息

- **建议仓库**：`pensongchs/xiaoteng-style-template-6.0`
- **可见性**：**Private（私密）**
- **本地包路径**：`/workspace/小滕风格模板6.0/`（分支 `main`）
- **模板内容提交**：`aded9b2d491ae747e344eb895ab91a52ca4944e0`（「小滕风格模板6.0：v3.1 定版…」）；本 HANDOFF.md 在其后一个提交里，推送时整个 main 一起推。
- **建议 tag**：`v6.0.0`，打在推送时的 main HEAD 上。
- **仓库描述建议**：小滕风格模板6.0（房产科普 16:9 动效视频模板，Remotion；SKILL 硬规则 + 自动编排 + plan:check）
- **Skill 标题**：小滕风格模板6.0（SKILL.md frontmatter：name `xiaoteng-style-template-6-0`，title「小滕风格模板6.0」）

## 旧 6.0 情况

- 本机 `/workspace`、`/home/box` 下都**没找到**旧的「小滕视频风格模板6.0」本地包或 git 仓库，所以没有可备份的内容。
- GitHub 账号 `pensongchs` 下也**没有** 6.0 仓库（2026-11-25 查询，搜 `xiaoteng` 和名称含 `6.0`）。现有的是 5.0（公开）、5.1（私密）等。
- 所以这次是**新建仓库**。如果你那边其实有旧 6.0 仓库（其他账号或组织下），倾向做法是：推到旧 6.0 私密仓库作为新主版本，先给旧 main 打 tag（如 `v6.0-legacy`）保留，再推本包并打 `v6.0.0`。需要强推覆盖 main 的话，先和老板确认。

## 包里有什么

- `SKILL.md`：AI 执行硬规则（画面规格、出片流程、运镜、转场表、片头、字幕、地图路线、素材搜索规则、禁止事项）
- `PLAN.md` 细则、`README.md` 命令
- Remotion 工程：`src/`、`scripts/`、`tools/`、`public/`（字体、卡内示例图、USGS 卫星底、路网底、grain），以及 `package.json`、`package-lock.json`、`tsconfig.json`、`remotion.config.ts`
- `references/`：只放最终预览图（关键帧总览、样片 A 背景拼图、6 张代表关键帧）

## 不在包里（已 .gitignore）

- `node_modules/`（`npm install` 安装）
- `work/`、`public/video/ep/*`：每期现搜的背景素材，模板不内置视频素材
- `previews/`、`out/`、旧版 archive、stock 原片

## 校验

- `npx tsc --noEmit -p .` 通过；`npm run plan:check` 全部通过（3 条 ⚠ 只是提示示例期的背景素材还没下载，属正常）。
- 推送后请核对远端 main 和 tag 指向的 commit 与本地一致，并确认仓库为 Private。

## v6.0.1 更新（2026-11-25）

- 提交在 `main`，tag `v6.0.1`（v6.0.0 仍指向 `aff3152`，未改动）。SKILL 标题仍为「小滕风格模板6.0」、name 不变，frontmatter 加 `version: 6.0.1`；`package.json` version 6.0.1。
- 改动：开头节奏（plan:check 15）、字幕整句直出 + 每句重点词（plan:check 14）、背景虚化 σ10 → σ7（plan:check 12 提示），以及口播期编排 / 文案适配 / 画面文字 / 音效规则回写。明细见 README「更新记录」和 PLAN.md 第十七节。
- 仓库里没有任何一期的台词、音频、背景素材、音效或成片；`src/plan/episodes.ts` 默认为空。`references/` 只新增 4 张最终关键帧（08–11，样片 A）。
- 校验：`npx tsc --noEmit -p .` 通过；`npm run plan:check` 全部通过（模板本身 + 一期口播样例在仓库外的副本里跑，见提交说明）。

## v6.0.2（2026-11-25，已合并 main、tag v6.0.2）

- 老板 t187u 同意推送：`v6.0.2-preview` fast-forward 合并进 main，打 tag `v6.0.2`；需要回退用 tag `v6.0.1`（`8d3185b`）：`git checkout v6.0.1`。
- SKILL 标题仍为「小滕风格模板6.0」，frontmatter `version: 6.0.2`；`package.json` version 6.0.2。
- 改动明细见 README「更新记录 v6.0.2」、PLAN.md 第十八节、SKILL.md 第十五节；新文件 `src/plan/script.ts`、`src/plan/outro.ts`、`src/scenes/OutroCard.tsx`、`tools/sfx_peaks.mjs`、`scripts/plan-neg.mjs`。
- 仓库里仍然没有任何一期的台词、音频、素材、音效、峰值文件、亮度文件或预览。
- `references/` 新增 12–17 六张 6.0.2 最终关键帧，删掉已过时的 08（6.0.1 片头首帧，没有钩子）。
- 预览后修订（老板 t186u，第二个 commit）：收尾卡亮度跟正片走（`bgLuma` / `OUTRO_LOOK`）、素材避开宗教建筑（`religiousBuildings`）、`LEXICON` 通用语义类别。每期下载素材后 fetch_bg 会自动生成 `src/plan/ep/<期名>.bg.ts`，本期计划里写 `bgLuma: BG_LUMA`（不提交）。

