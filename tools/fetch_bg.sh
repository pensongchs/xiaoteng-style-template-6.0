#!/usr/bin/env bash
# 每期背景素材现搜现下（API key 从环境变量 PEXELS_API_KEY / PIXABAY_API_KEY 读）。用法：bash tools/fetch_bg.sh <期名> [--plan]
# 【素材搜索指令】（老板 t168u / t169u）城市/楼盘航拍为主、占绝大多数，其次无人物空镜；禁止外国人/非东亚面孔、人民币、国徽国旗（含中国国旗）和党政标志；外币可以用；尽量避开外文招牌、外国车牌、教堂；
# 不要水印、低清；搜索词优先带 China / Shanghai / Shenzhen / Chongqing / Changsha aerial；有人物只许东亚面孔且每期最多 1 段；1080p+、≥8s、同素材 ≤2 次不相邻；
# 入选素材在 picks / manifest 标注 desc people eastAsian aerial foreignSigns has_rmb has_national_emblem_or_flag city（看过画面再填），plan:check 会查。全文见 src/plan/bgmap.ts SEARCH_GUIDE
set -e; cd "$(dirname "$0")/.."; exec node --no-warnings tools/fetch_bg.mjs "$@"
