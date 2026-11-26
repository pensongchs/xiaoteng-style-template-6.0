# 小滕风格模板6.0 · 规划与约束（先规划、后渲染）

由「运镜动效独立测试 v3.1」定版而来。16:9 · 1920×1080 · 30fps，房产科普 / 买房决策类视频。AI 执行规则以 `SKILL.md` 为准（硬规则），本文件是细则。模板里的文案、数字、地图底图都是示例；署名口号走 `src/brand.ts`，不写死账号名和城市名。

## 一、硬约束（写在分镜数据里，`npm run plan:check` 渲染前秒级检查，不过不渲染）

1. **一台虚拟摄像机**：舞台 = `perspective 2200` + 世界层。摄像机只变换世界层（x, y, s, rx, ry, z），z 先平移再旋转。元素只做自身入场或状态切换，背景视差由摄像机推导。
2. **运镜要有目的**（每个非漂移关键帧写 `why`，检查强制）：推近 = 强调 `emph`，拉远 = 总结 `sum`，平移 = 并列 `par`，穿越 = 转场 `cross`。推近写成 sum、拉远写成 emph 都会报错。
3. **急推慢落**：`push` = quint-out，≤ 30 帧，到点精确、无过冲。`dive`（cubic-in）只用于穿越。
4. **落定不晃**：保持段摄像机值恒定。只允许 `drift` 单向慢移（缩放 ≤ 3%、旋转 ≤ 3°、Z ≤ 80px），同一属性方向不能反。画面永不完全静止。
5. **不闪、不回弹**：透明度在 [0,1] 内，同一轨道两次方向改变间隔 ≥ 20 帧。成片另跑 `check:flicker` 逐帧亮度检查。
6. **安全区**：焦点框投影后落在 x∈[64,1856]、y∈[48,960]，960 以下留给字幕。
7. **字幕**：单行，≤ 24 字，40px，bottom 44，`#F5F8FC`；v6.0.1 起整句直出、每句 1–2 个金色重点词、磨砂胶囊垫底（见第八节）。串联时由外层统一出字幕，在衔接中点切换，不会两条叠在一起。
8. **翻牌顺序**（`FLIP_SEQ`）：按「地段 → 户型 → 总价 → 月供」的因果顺序翻，卡序严格递增，同轴（Y）同向，节奏均匀（每 30 帧一张，每次 22 帧），不重叠。
9. **数字卡**：图 + 数组合（实景图或示意图配一个核心数字），不做两面都是数字的卡。
10. **背景**：模板不内置视频素材。每期按文案逐句提取画面关键词，用 `tools/fetch_bg.sh` 现搜现下 Pexels / Pixabay 的 1080p+ 免费可商用素材，预处理成轻虚化轻压暗（gblur σ7 + 调色；v6.0.1 由 σ10 降 30%），由编排器分配；同一素材每期最多用 2 次且不相邻，规则见「十」。组件单独预览时用色调渐变底。地图镜头用实景卫星底。整体亮度比 v3 提高约 20%。
11. **串联样片**（`src/plan/reel.ts`）：总长 45–60 秒；每个衔接都有类型，没有硬切；expand / cross / gather 必须带焦点（上一镜的元素），expand 必须带元素框；重叠 10–20 帧；不能连续两次用同一种衔接；下一镜可以 `trim` 掉开头，衔接时关键元素已经在画面里，不会接进空镜。
12. **组件数**：META ≥ 40，每个组件都要有分镜数据。

## 二、配色（有质感的深色渐变，颜色只在描边、数字、小面积上提亮）

| 色调 | 用在哪里 | 强调色 |
|---|---|---|
| 墨蓝 navy / 深蓝 deep | 通用信息卡、问题面 | 冰蓝 `#9CC4FF` |
| 黑金 gold | 结论、选中项、金句 | 香槟金 `#E2C285` |
| 暖橙 ember | 月供、走势、首付 | `#F08A4B` |
| 青绿 teal | 正向：通过、可达、楼龄 | `#3FC8B0` |
| 酒红 wine | 风险：超线、税费、划掉 | `#B5475F` |

## 三、组件清单（65 个：v2 的 42 个 + v3 新增 23 个房产元素，每个都是独立可复用组件；`src/mg/`、`src/pe/`、`src/scenes/`，注册表 `src/registry.tsx`）

**卡片类**

| # | 组件 | 中文名 | 用途 | 分镜 id |
|---|---|---|---|---|
| 01 | FactorTrio | 三因素竖卡阵 | 并列 3 个因素，依次高亮，第 3 张翻转揭晓 | `S1-ThreeFactors` |
| 02 | Carousel | 三卡轮播翻转 | 多个要点逐个讲，前后翻转交接 | `S7-Carousel` |
| 03 | FlipSequence | 按序翻牌 | 按因果顺序翻开结论（顺序在 plan 定义并检查） | `MG12-FlipSequence` |
| 04 | CardStack | 堆叠摊牌 | 一叠候选房源摊开比较 | `MG13-CardStack` |
| 05 | Drawer | 抽屉详情 | 主卡下拉出细节参数 | `MG14-Drawer` |
| 06 | FoldOpen | 折页展开 | 二选一话题，翻开成左右两页 | `MG15-FoldOpen` |
| 07 | CardSplit | 一拆三 | 总数拆成构成部分 | `MG16-CardSplit` |
| 08 | FlipCompare | 图数翻转对比 | 看起来 vs 实际上（两面都是图+数） | `S5-FlipCompare` |

**数据类**

| # | 组件 | 中文名 | 用途 | 分镜 id |
|---|---|---|---|---|
| 09 | PerspectiveDataCard | 透视飞入数据卡 | 一个关键比例/经验线 | `S4-DataCard` |
| 10 | ImageNumber | 图片+数字卡 | 实景图配一个核心数字 | `MG17-ImageNumber` |
| 11 | BarCompare | 双房对比条 | A/B 两套多指标对比 | `MG18-BarCompare` |
| 12 | RingGauge | 环形仪表 | 占比 + 警戒线 | `MG19-RingGauge` |
| 13 | MortgageCalc | 月供计算器 | 贷款×年限×利率 → 月供 | `MG20-MortgageCalc` |
| 14 | PriceTrend | 价格走势 | 历年房价，镜头跟随光点 | `MG21-PriceTrend` |
| 15 | TaxBreakdown | 税费拆分条 | 税费明细堆叠 | `MG22-TaxBreakdown` |
| 16 | DonutSplit | 构成环 | 首付/商贷/公积金构成 | `MG23-DonutSplit` |
| 17 | RankList | 板块排行 | Top N 排行并锁定目标行 | `MG24-RankList` |
| 18 | DrillDown | 面板下钻 | 宏观面板 → 锁定一块 → 立体展开 | `S9-DrillDown` |
| 19 | Converge | 焦点汇聚 | 人口/资金向中心聚集 | `S10-Converge` |

**地图类**

| # | 组件 | 中文名 | 用途 | 分镜 id |
|---|---|---|---|---|
| 20 | MetroFlow | 地铁流光 | 卫星底+地铁线流光、节点脉冲、拖尾 | `MG25-MetroFlow` |
| 21 | Isochrone | 通勤等时圈 | 15/30/45 分钟可达范围 | `MG26-Isochrone` |
| 22 | DistrictHighlight | 板块高亮 | 多板块里锁定一个 | `MG27-DistrictHighlight` |
| 23 | POIPop | 配套点亮 | 学校/医院/商场依次点亮 | `MG28-POIPop` |
| 24 | SchoolZone | 学区范围 | 划片范围内外判断 | `MG29-SchoolZone` |
| 25 | RouteCompare | 路线对比 | 驾车 vs 地铁通勤时间 | `MG30-RouteCompare` |

**文字类**

| # | 组件 | 中文名 | 用途 | 分镜 id |
|---|---|---|---|---|
| 26 | WordToImage | 字变图 | 关键词推近穿过，变成对应图 | `S2-WordToMap` |
| 27 | KeywordZoom | 关键词推近 | 一句话里推近重点词 | `S3-FocusZoom` |
| 28 | HighlightStrike | 划掉与划重点 | 纠正误区：划掉旧说法、高亮新说法 | `MG31-HighlightStrike` |
| 29 | TagPop | 标签环绕 | 实景图四周弹出卖点标签 | `MG32-TagPop` |
| 30 | QuoteCard | 金句卡 | 段落结论/金句 | `MG33-QuoteCard` |

**转场类**

| # | 组件 | 中文名 | 用途 | 分镜 id |
|---|---|---|---|---|
| 31 | ThroughCard | 穿卡转场 | 推进卡内图片，铺满接下一段 | `S6a-ThroughCard` |
| 32 | CardToGrid | 卡阵回拉 | 单卡拉远成卡阵一员 | `S6b-CardToGrid` |
| 33 | LightSweep | 扫光换图 | 光带扫过，图从 A 换到 B | `MG34-LightSweep` |
| 34 | MaskWipe | 柔边擦除 | 斜向柔边遮罩换图 | `MG35-MaskWipe` |
| 35 | IrisReveal | 节点展开 | 地图节点圆形展开成实景 | `MG36-IrisReveal` |
| 36 | SplitSlide | 分屏推开 | 上一张一分为二推开，露出下一张 | `MG37-SplitSlide` |

**结构类**

| # | 组件 | 中文名 | 用途 | 分镜 id |
|---|---|---|---|---|
| 37 | Timeline3D | 3D 时间轴 | 步骤/流程沿色带前飞 | `S8-Timeline3D` |
| 38 | Checklist | 清单打勾 | 逐项核对 | `MG38-Checklist` |
| 39 | ProsConsScale | 优缺点天平 | 利弊权衡 | `MG39-ProsConsScale` |
| 40 | DecisionTree | 决策树 | 条件判断一路走到结论 | `MG40-DecisionTree` |
| 41 | FloorSection | 楼层剖面 | 高中低区对比，锁定楼层 | `MG41-FloorSection` |
| 42 | VsSplit | 左右 VS | 两类房子三项对比 | `MG42-VsSplit` |

**房产元素类**

| # | 组件 | 中文名 | 用途 | 分镜 id |
|---|---|---|---|---|
| 43 | DownPayment | 首付资金柱 | 目标首付线 vs 现有存款，缺口实体化 | `PE01-DownPayment` |
| 44 | LoanInterest | 贷款本息 | 本金/利息堆叠 + 360 期刻度 | `PE02-LoanInterest` |
| 45 | MonthlyCalendar | 月供日历 | 12 个月逐格点亮，累计年还款 | `PE03-MonthlyCalendar` |
| 46 | RateDial | 利率表盘 | 利率指针变化 → 月供滚动差额 | `PE04-RateDial` |
| 47 | TransitHub | 交通配套圈 | 500m/1km/2km 圈 + 站点步行时间 | `PE05-TransitHub` |
| 48 | UsableArea | 得房率 | 建筑面积收缩到套内，公摊斜纹 | `PE06-UsableArea` |
| 49 | SchoolLink | 学区对口链 | 小区 → 对口小学 → 对口初中 | `PE07-SchoolLink` |
| 50 | PropertyMgmt | 物业评分 | 星级 + 物业费 + 服务项打勾 | `PE08-PropertyMgmt` |
| 51 | BuildingSpacing | 楼间距日照 | 剖面 + 冬至太阳光线 + 遮挡楼层 | `PE09-BuildingSpacing` |
| 52 | SunWind | 采光通风 | 户型图上太阳轨迹 + 穿堂风流线 | `PE10-SunWind` |
| 53 | Commercial | 商业配套 | 5/10/15 分钟生活圈逐层点亮 | `PE11-Commercial` |
| 54 | ViewScape | 景观视野 | 楼层升高，窗外遮挡下沉露出景观 | `PE12-ViewScape` |
| 55 | DensityGreen | 容积率绿化率 | 地块俯视：楼栋长高 + 绿地铺开 | `PE13-DensityGreen` |
| 56 | ParkingRatio | 车位比 | 住户 vs 车位，缺口标红 | `PE14-ParkingRatio` |
| 57 | AgeTenure | 楼龄产权 | 70 年产权条：已用 vs 剩余 | `PE15-AgeTenure` |
| 58 | FlowPath | 户型动线 | 交叉动线 vs 顺畅动线，光点走一遍 | `PE16-FlowPath` |
| 59 | ElevatorRatio | 梯户比 | 电梯井轿厢运行 + 户门 | `PE17-ElevatorRatio` |
| 60 | Orientation | 朝向 | 罗盘指针 + 朝向排序 | `PE18-Orientation` |
| 61 | Nimby | 嫌恶设施 | 卫星底 + 风险源警示圈和距离 | `PE19-Nimby` |
| 62 | UnitVsTotal | 单价vs总价 | 单价×面积=总价，两套对算 | `PE20-UnitVsTotal` |
| 63 | TransactionFlow | 交易流程 | 六步节点，光点逐站推进 | `PE21-TransactionFlow` |
| 64 | RentSaleRatio | 租售比 | 年租金÷总价 vs 房贷利率 | `PE22-RentSaleRatio` |
| 65 | CommuteDistance | 通勤距离 | 两点距离 + 时钟扫过 + 方式对比 | `PE23-CommuteDistance` |

## 四、问题 → 组件组合映射表

做哪类问题，就从这里拿组合。示例文案围绕同一套房：滨江二期 3 室 89㎡ 16/28 层，320 万。

| 买房问题 | 推荐组合（按出场顺序） | 衔接 | 说明 |
|---|---|---|---|
| 这套房值不值得买 | Checklist → MetroFlow → RouteCompare → POIPop → TagPop → ImageNumber → FloorSection → PriceTrend → CardSplit → MortgageCalc → RingGauge → ProsConsScale → QuoteCard | expand / cross / gather / pan 交替 | 即串联样片 |
| 选楼层 | 片头 → FloorSection → BuildingSpacing → SunWind → ViewScape → ElevatorRatio → PropertyMgmt → Nimby → Orientation → 结论卡 | 由编排器按文案自动定 | 即自动编排样片 B |
| 学区 | DistrictHighlight → SchoolZone → SchoolLink（对口链） → HighlightStrike（「离得近 ≠ 划片内」） | cross → expand → pan | 先板块，再划片内外，再查对口 |
| 通勤交通 | WordToImage（交通） → MetroFlow → TransitHub → Isochrone → CommuteDistance → RouteCompare | cross → expand → pan | 线路流光 + 站点距离 + 等时圈 + 方式对比 |
| 户型 | IrisReveal → TagPop → UsableArea（得房率） → FlowPath（动线） → Orientation（朝向） | expand → pan | 先看实景，再拆面积、动线、朝向 |
| 采光 / 噪音 | SunWind → BuildingSpacing → LightSweep（临街 → 内侧） → Nimby（高架/垃圾站） | expand → cross | 日照、间距、噪音源 |
| 新房 vs 二手 | FoldOpen → VsSplit → TaxBreakdown（二手税费） → MaskWipe → ProsConsScale | expand → pan | 折页开题，左右 VS 细比 |
| 首付不够怎么办 | 片头 → DownPayment → DonutSplit → RateDial → UsableArea → UnitVsTotal → MonthlyCalendar → LoanInterest → RingGauge → 结论卡 | 由编排器按文案自动定 | 即自动编排样片 A |
| 贷款 / 月供 / 利率 | CardSplit → MortgageCalc → RateDial → LoanInterest → MonthlyCalendar → RingGauge | expand → pan → gather | 从总价拆到月供，再判断压不压得住 |
| 税费 | CardSplit（税费卡） → TaxBreakdown → DonutSplit → QuoteCard | expand → cross | 拆分条 + 构成环 |
| 小区品质 | DensityGreen（容积率/绿化率） → ParkingRatio → PropertyMgmt → Commercial（生活圈） | pan → pan → expand | 小区四项硬指标 |
| 楼龄 / 产权 | AgeTenure → ImageNumber → LoanInterest（房龄影响贷款） | expand → cross | 剩余年限 + 贷款年限 |
| 买房是否划算（投资） | RentSaleRatio → PriceTrend → UnitVsTotal → QuoteCard | cross → pan → gather | 租金回报 vs 利率 |
| 板块对比 | RankList → DistrictHighlight → BarCompare → PriceTrend → DrillDown | cross → pan | 排行锁定 → 地图定位 → 多指标比 |
| 买房步骤 / 交易流程 | Timeline3D → TransactionFlow → Checklist → DecisionTree | cross → expand | 时间轴前飞，六步流程逐站推进 |
| 看哪几套候选 | CardStack → Drawer → FlipSequence → VsSplit | expand → cross | 摊牌 → 抽出细节 → 按序翻结论 |
| 城市 / 人口流入 | Converge → DrillDown → PriceTrend → QuoteCard | gather → cross | 焦点汇聚讲人口和资金 |
| 首付怎么凑 | DonutSplit → CardSplit → MortgageCalc → Checklist | gather → expand | 构成环 + 拆分卡 |
| 误区纠正（单价便宜 ≠ 划算） | HighlightStrike → KeywordZoom → BarCompare → QuoteCard | cross → gather | 划掉旧说法，推近新重点 |

## 五、串联样片「这套房值不值得买」（v2，已换新字幕）（46.8s，13 段）

清单 →（从「地段」一行展开）地铁流光 →（穿过小区节点）路线对比 →（收回小区）配套点亮 →（横移，并列）户型标签 →（实景图展开）楼龄卡 →（穿过楼的照片）楼层剖面 →（聚到 16 层）价格走势 →（穿过走势末端光点）总价卡 →（「贷款」卡展开）月供计算器 →（聚到月供结果）收入占比仪表 →（横移）优缺点天平 →（聚到支点）结论「值得买，但月供要压到 35% 以内」。


## 六、运镜与转场语法（v3） + 自动编排器（`src/plan/compose.ts`）

**运镜语法（镜头内）**：推近 = 强调（emph）；拉远 = 总结（sum）；平移 = 并列（par）；穿越 = 转场（cross）。急推 ≤ 30 帧，落定后只允许单向漂移。plan:check 强制每个非漂移关键帧写目的、方向与目的一致。

**转场语法（镜头之间，由文案开头的关系词决定）**

| 文案关系词 | 关系 | 转场 | 画面含义 |
|---|---|---|---|
| 具体 / 算一下 / 细看 / 拆开 / 比如 | detail（总→分） | expand | 从上一镜的关键元素框展开铺满 |
| 第一招 / 其次 / 再看 / 另外 / 同时 | parallel（并列） | pan | 镜头横移，上一镜让位 |
| 但 / 注意 / 还要避开 / 不过 | turn（转折） | cross | 穿过上一镜焦点推进 |
| 所以 / 总之 / 结论 / 记住 | summary（分→总） | gather | 聚到上一镜焦点，结论金句卡从这一点长出 |
| 无关系词 | next | cross | 默认穿越 |

**编排步骤**：
1. 文案按段落切开，每段 1–2 行字幕，段内用「 / 」分行。
2. 用关键词词典给每段挑组件，同一组件一条片只用一次。「所以」段自动生成结论金句卡，文字取冒号后面的内容。
3. 按关系词定转场。锚点取上一镜的出场元素，没写锚点表的就取最后一个焦点框。
4. 每个组件按进场裁剪表跳过开头空帧，保证衔接时关键元素已经在画面里。
5. 字幕在衔接中点到镜头末尾之间按字数分配时长。

**静态检查（plan:check 第 8 项）**：
- 转场必须符合语法；
- 锚点在上一镜画面内；
- 每行字幕 ≤ 24 字，读速 ≤ 8 字/秒（数字按 1.5 字算）；
- 组件不重复；
- 同一种衔接不连用 3 次；
- 总长 30–60s；
- 字幕胶囊不压组件（所有焦点框下沿 ≤ 960）。

**两条自动编排样片（编排器实际输出）**

**A-首付不够怎么办**（33.9s，片头 5s + 9 段）

| # | 文案 | 关系 | 衔接 | 组件 |
|---|---|---|---|---|
| 1 | 320 万的房子，首付三成要 96 万 ／ 手里只有 66 万，还差 30 万 | next | cross | PE01-DownPayment |
| 2 | 第一招：公积金组合贷 ／ 首付不变，月供更低 | parallel | pan | MG23-DonutSplit |
| 3 | 具体算一下：利率降 0.5% ／ 每月少还 618 元 | detail | expand | PE04-RateDial |
| 4 | 第二招：换小一点的户型 ／ 看得房率，别被建筑面积骗了 | parallel | pan | PE06-UsableArea |
| 5 | 第三招：降总价，不降单价 ／ 单价低，不等于总价低 | parallel | pan | PE20-UnitVsTotal |
| 6 | 但月供要算清：一年就是 11.5 万 | turn | cross | PE03-MonthlyCalendar |
| 7 | 具体看利息：30 年要多还约 120 万 | detail | expand | PE02-LoanInterest |
| 8 | 细看占比：月供占收入 38%，超了安全线 | detail | expand | MG19-RingGauge |
| 9 | 所以：首付不够，先算月供再出手 | summary | gather | MG33-QuoteCard（结论） |

**B-选楼层避坑**（36.9s，片头 5s + 9 段）

| # | 文案 | 关系 | 衔接 | 组件 |
|---|---|---|---|---|
| 1 | 30 层的楼，先分高中低三个区 | next | cross | MG41-FloorSection |
| 2 | 具体看低层：楼间距不够，前排会挡光 | detail | expand | PE09-BuildingSpacing |
| 3 | 其次看采光通风，南北通透最好 | parallel | pan | PE10-SunWind |
| 4 | 再看高层：景观视野一下打开 | parallel | pan | PE12-ViewScape |
| 5 | 细看梯户比：两梯四户，等梯不超 2 分钟 | detail | expand | PE17-ElevatorRatio |
| 6 | 同时看物业：高层靠电梯，维护要跟上 | parallel | pan | PE08-PropertyMgmt |
| 7 | 还要避开嫌恶设施：高架、垃圾站 | turn | cross | PE19-Nimby |
| 8 | 另外看朝向：朝南最好，西晒要躲 | parallel | pan | PE18-Orientation |
| 9 | 所以：中高区、无遮挡，最稳 | summary | gather | MG33-QuoteCard（结论） |

## 七、一镜到底片头（v6.0.1 紧凑版）（`src/intro/Intro.tsx`，`src/plan/intro.ts` → `OPEN` / `IT`）

全程一台摄像机、不剪；时长 = 首组台词（只放第一句），**96–120 帧（3.2–4.0s）**，由 `mkIntro(spec, 帧数)` 生成，片头内不定格。（v3 旧版：固定 150 帧，0–8 帧静置，前飞 8–72，急推 72–96，慢漂 96–124，穿越 124–150；台词更长时在 110 帧定格补足。）
1. 0 帧起沿 Z 轴前飞 3600px（0–46 帧），飞字（4–6 个，如 96 万、首付三成、月供 9566）在 12–42 帧之间均匀地一个接一个掠过镜头（深度由 `flyerDepth` 按时间表反算），光尘按深度分布；透明度和虚化由摄像机深度推导，掠过即淡出，标题落定时画面上不残留飞字。
2. 30 帧起标题逐字落位（每字 +3 帧，18 帧落定）；46–66 帧急推落在标题上（强调），56 帧扫光、60 帧金线展开、66 帧英文副标浮现。
3. 66 帧到「片头长 − 22」帧慢漂，中段二次扫光（`glintAt`）。
4. 最后 22 帧穿过标题的金色关键字（cross）。
5. 正片第一镜用 cross 从同一点接入，片头和正片之间没有切点。

开头 5 秒硬指标（plan:check 第 15 项）：画面变化点 ≥7 个，首个 ≤6 帧，相邻间隔 ≤30 帧（目标 0.6–1.0s 一个变化）；5s 内开始的正片镜头 ≤6s；前 10s 任何镜头不定格。变化点 = 片头 `introHits` + 转场开始 / 落定 + 正片镜头的运镜关键帧、透明度轨道、`COMP_SFX` 动作帧（含 cue）。

标题质感：
- 江城律动宋（Headline）银色金属渐变，主题词用香槟金渐变；
- 三层投影（高光 + 体积影 + 金色辉光）；
- 逐字从前方 600px 带虚化落位。

字幕显示文案第一句。两个示例：「首付不够怎么办」（金色「首付」）、「选楼层避坑」（金色「避坑」）。

## 八、字幕规范（v6.0.1）（`src/lib/Stage.tsx` → `Subs`，`src/plan/subkeys.ts`）

- **单行**：40px，bottom 44，≤ 24 字，≤8 字/秒，自然断句。
- **无标点（v3.1）**：显示文本里不出现中英文标点，规则见「九」。
- **整句直出（v6.0.1，老板 t182u）**：`SUB_REVEAL = 'line'`。每句在起点帧整行一次性出现（胶囊、文字、重点词高亮和下划光同时到位），不再按短语 / 按字 / 跟台词节奏出现（v3 旧版：按短语依次 6 帧淡入上移 8px）。按逗号、冒号、问号切短语只决定段间空格（一个字宽）。只在句后有空隙时 6 帧淡出，换行不闪。plan:check 14a 检查 `SUB_REVEAL` 和 `Subs` 源码（不得读 `starts` / `cf`，不得按时间渐显）。
- **每句都有重点词（v6.0.1，老板 t182u）**：字幕数据每句 `kw` = 1–2 个重点词（显示 ≤8 字的短句 1 个）。选词顺序：判断词 / 结论词 > 核心名词 > 带单位数字 > 关键动词；每个 2–6 字（数字 + 单位可带一个空格）；合计 ≤ 本句字数 × 40%（一串数字按 1.5 字算，很短的句子允许 1 个 ≤3 字的词）；必须是句中原词、不跨空格、互不包含；不标虚词、代词、连接词、整句。只高亮 `kw`，不再按词典自动高亮数字（v3 旧版只有数字和词典词有高亮，所以很多句没有重点）。口播期 `kw` 必填（`fix.json` → `tools/ep_subs.py`；`tools/sub_kw.mjs` 出建议，AI 逐句核对）；组件示例分镜没写 `kw` 时用建议器 `autoKw` 兜底，同样要过检查。plan:check 14b 检查。
- **重点词样式**：和原数字高亮一样——香槟金渐变（#FFF6E0 → #F3DFB2 → #D9B574），细辉光，下方金色细线；从第一帧就完整显示。
- **亮暗底都可读**：字后垫一层磨砂深色胶囊（46% 深底 + 12px 背景模糊 + 金色发丝描边 + 轻投影），文字另加阴影。
- **不压组件**：胶囊顶边约 y=972，所有组件焦点框下沿 ≤ 960，由 plan:check 保证。
- 串联时由外层统一出字幕，在衔接中点切换，不会两条叠在一起。

## 九、v3.1 规则：地图路线只走路、过河只走桥；字幕无标点

### 1. 地图路线规则（`src/plan/geo.ts`，plan:check 第 9 项）

- **每张底图都标注水域和桥**：
  - 卫星底（USGS 匹兹堡）：Allegheny 河整条水域走廊（含 Herrs 岛和后河道）一个多边形，桥 4 座：西南桥、40 街桥、北桥（铁路桥）、东北桥。每座桥都标了两端点，位置对着卫星图上的真桥。
  - S2 示意路网底：横穿画面的河一个多边形，桥 2 座，就是底图自带的两条南北向道路过河的地方。
  - PE23 通勤卡片里的示意小地图：一条河加一座桥（卡片局部坐标）。
- **道路图**：
  - 西北岸：沿河快速路（Route 28）、山谷路、进城路。
  - 东南岸：沿河方向和垂直河岸方向的街区网格，另有两条穿过小区的斜街。
  - 桥是道路图里单独的「桥边」，端点就是桥头。
- **路线一律由节点序列生成**：卫星底上的路线只写节点名，比如地铁线 `v0 → v1 → v2 → v3 → r6 → [40 街桥] → g0_25 → … → 小区`，折线由道路图换算出来，不允许手写坐标。
- **检查内容**（几毫秒跑完）：
  1. 桥两端都在岸上，桥身确实跨水；
  2. 道路图里的普通道路都不碰水，桥边和标注的桥段重合；
  3. 每条路线逐段检查：线段和水域相交（端点在水里、中点在水里、或和岸线相交）、又不在桥段上（两端离桥段都不超过 3px）→ 报错；
  4. 卫星底路线的相邻节点必须是道路图上的边；
  5. 实际经过的桥要和声明的一致；
  6. 小区、公司、学校、配套、风险源这些点位不能落在水里。
  - 已用旧版穿河路线做过反向测试，能报出 3 处错误。
- **桥上高光**：路线描到桥时，桥面亮起一道香槟金辉光加白色细芯（`BridgeGlow`），亮起后保持不闪。
- **已修正的组件**：
  - MG25 地铁流光：三条线都沿街走，金线走 40 街桥，冰蓝线走北桥；
  - MG28 配套点亮：沿街走到各配套，学校原来落在河里，已挪到岸上；
  - MG30 路线对比：地铁走 40 街桥，开车绕北桥；
  - MG27 板块高亮：「城北」不再跨河，「滨江」不再伸进河里；
  - MG29 学区：学校和划片范围挪到东南岸；
  - PE19 嫌恶设施：风险源和小区同岸，测距线不过河；
  - S2 字变图交通：青线和白线改成只从东桥过河，或不过河；
  - PE23 通勤距离：示意小地图加河和桥，路线沿街上桥；
  - PE05 交通配套：直线放射改成沿街的直角步行线。
  - PE11 生活圈是卡片连接线，不是地图路线，没有改。

### 2. 字幕标点规则（`src/plan/subkeys.ts`，plan:check 第 10 项）

- 文案原文里照常写标点，切段逻辑不变：按 ，：？！；。 切成短语（v6.0.1 起只决定段间空格，整句一次性出现）。
- 显示时：
  - 段内标点（、·「」/ 等）换成空格；
  - 段与段之间留 0.6em 的空格；
  - 句末标点直接去掉。
- 数字里的小数点和千分位不算标点（3.6 万、9,566 元），% 是单位。比例冒号算标点，文案里改成文字，比如「车位比只有 0.8」。
- 金色关键词、下划光和磨砂胶囊这些样式不变。
- 检查：159 条字幕逐条取实际显示文本，出现任何 Unicode 标点（\p{P}）就报错。

## 十、背景素材：每期现搜现下（v3.1c，老板要求模板 / skill 不内置基础视频素材）

### 0. 素材搜索指令（老板 t168u，t169u 更正，硬规则）

> `src/plan/bgmap.ts`（文件头注释和 `SEARCH_GUIDE`）、`tools/fetch_bg.sh` / `fetch_bg.mjs`（文件头，运行时也会打印）、README 都放了同一份。

1. **优先级**：
   - 以城市 / 楼盘航拍为主，占绝大多数：无人机俯拍、天际线、小区、道路车流、江河大桥、夜景；
   - 其次是无人物的空镜：室内样板间、计算器账单、钥匙、建筑细节；
   - 钱相关话题（首付、存款、贷款、月供）也用住宅区 / 城市航拍或无人空镜，**不用人数钱这类镜头**。
2. **硬性禁止**：
   - 画面里出现外国人 / 非东亚面孔；
   - **人民币**：纸币、硬币、特写都不行；
   - **国徽、国旗（含中国国旗）、党政标志**；
   - **外币可以用**（t169u 更正）；
   - 明显外国标志尽量避开：外文招牌、外国车牌、教堂等；
   - 不要水印，不要低清。
3. **尽量选亚洲 / 中国城市航拍**：
   - 搜索词带 China / Chinese city / Shanghai / Shenzhen / Chongqing / Changsha aerial 等；
   - 有人物的镜头只允许东亚面孔，而且不能当主力，每期最多 1 段。
4. **规格**：≥1920×1080，16:9，时长 ≥8s；同一素材每期最多用 2 次，且不相邻。
5. **标注**：每条入选素材都要在 `manifest.json` 里记下面这些字段，**看过画面再填**：
   - 来源 ID；
   - `desc` 内容描述；
   - `people` 是否含人物；
   - `eastAsian` 人物是否东亚（无人物填 null）；
   - `aerial` 是否城市航拍；
   - `foreignSigns` 有没有明显外国标志（外文招牌 / 外国车牌 / 教堂；外币不算）；
   - `has_rmb` 是否含人民币；
   - `has_national_emblem_or_flag` 是否含国徽 / 国旗 / 党政标志；
   - `city` 拍摄城市。
   - API 自动选中的素材会标成 `reviewed:false`，必须有人看过画面、补齐标注后才能用。
6. **plan:check 第 12 项会报错的情况**：
   - 标注缺失或没审核；
   - 有人物但不是东亚面孔；
   - 标了外国标志；
   - `has_rmb` 或 `has_national_emblem_or_flag` 为 true 或没标注；
   - 航拍段数不到 60%；
   - 有人物的段超过 1 段。
   - 已验证：故意改坏 manifest 里的 3 处，检查报了 3 条错。

### 1. 原则

- **模板 / skill / 交付包里不放任何视频素材。** 下面这些都不进交付包：
  - `stock_raw/`、旧的 `public/video/bg_*.mp4`、早期 mixkit / coverr 素材，现在都挪到 `work/测试旧素材库/`，只留着做测试；
  - 每期下载的原片 `work/stock_raw/<期名>/`；
  - 每期处理好的背景 `public/video/ep/<期名>/`。
- `src/plan/bgmap.ts` 只放规则：
  - `BG_RULES`：文案关键词 → 画面标签候选；
  - `BG_TAGS`：画面标签 → 搜索词（英文，按优先级排）+ 压暗。
  - 这里没有固定文件映射。
- 组件单独预览时没人分配素材，就用按场景配的纯色调渐变底（`Stage` → `TONE_BG`）。卫星底和路网底属于地图底图，不算视频素材，照旧用。

### 2. 每期流程

1. **逐句提取画面关键词**：
   - 编排器 `compose.ts` 按每段文案命中 `BG_RULES`，得到候选标签，再补组件默认标签 `COMP_BG` 和兜底；
   - `pickBgs` 在「同一素材最多 2 次、不相邻」的约束下给每段定一个标签，写进 `shot.bg`，素材路径写进 `shot.bgSrc = video/ep/<期名>/<tag>.mp4`。
2. **生成搜索单**：`bash tools/fetch_bg.sh <期名> --plan` 写出 `work/ep/<期名>/bg_plan.json`，里面有每段文案、命中的关键词、标签、搜索词。AI 可以改搜索词。
3. **搜索并下载**：`bash tools/fetch_bg.sh <期名>`。每个标签找一条 16:9、≥1920×1080、≥8s 的免费可商用素材，来源按这个顺序取：
   - `picks` 里手填的素材；
   - Pexels API，key 从环境变量 `PEXELS_API_KEY` 读；
   - Pixabay API，key 从 `PIXABAY_API_KEY` 读。
   - **没有 key 时**：AI 用网页搜索按搜索词在 Pexels / Pixabay 上找，把 `{provider, id, title, author, url}` 填进 `picks` 再跑。
   - 脚本会用 ffprobe 校验分辨率，不到 1080p 的直接拒收；同一条素材不会被两个标签同时用。
   - 选素材必须遵守上面「0. 素材搜索指令」。
4. **处理**：
   - 原片截成 ≤24s 的 1080p 存到 `work/stock_raw/<期名>/`，下载的大文件随即删掉；
   - 处理成 `public/video/ep/<期名>/<tag>.mp4`：12s、30fps、1920×1080、gblur σ7（`BG_BLUR`，v6.0.1 由 σ10 降 30%）、轻压暗；不够 12s 的慢放补足；
   - 来源写进同目录的 `manifest.json`。
5. **检查和出图**：先跑 `npm run plan:check`（第 12 项），再出关键帧。背景拼图用 `python3 tools/make_bg_mosaic.py`。

### 3. 规则：同一视频内同一素材最多用 2 次，且不能相邻连用

- 由 `pickBgs()` 保证，`BG_MAX_USE = 2`。
- **plan:check 第 12 项**检查每期（样片 A、B 和串联样片）：
  - 每段都要有标签和素材路径；
  - 同一素材不超过 2 次，相邻两段不同；
  - 已经跑过 fetch_bg 的期（有 `manifest.json`），素材文件必须齐，缺了就报错。已验证：删掉一个文件，检查会报「素材缺失：keys」。
  - 还没下载的期只给 ⚠ 提示，提醒渲染前先跑 fetch_bg。
- 钱相关关键词已经细分到不同标签：
  - 首付 / 存款 → savings
  - 公积金 / 贷款 → atm
  - 月供 / 收入占比 → family
  - 利率 / 算一下 → calc
  - 签约 / 交易流程 / 出手 → deal（城市大景航拍，备选 keys）
  - 交房 / 钥匙 → keys（无人空镜）
  - 总价 / 单价 → model（新楼盘 / 工地航拍）
  - 利息 / 价格 → cbd
  - 除了 calc、room、keys 是无人空镜，其余标签都是航拍搜索词（中国城市优先）。

### 4. 本期样片 A（`A-首付不够怎么办`）现搜结果（按 t168u 指令重搜）

| 标签 | 素材 | 内容 | 类型 | 人物 | 原片 |
|---|---|---|---|---|---|
| estate | Pexels #36437265「Chongqing City Skyline Aerial View」 | 重庆江边密集高层住宅与天际线航拍，阴天 | 航拍 | 无 | 3840×2160 · 9.9s |
| savings | Pexels #30806364「Aerial View of Qingdao Skyline and Coastline」 | 青岛海湾天际线与沿岸住宅航拍，晴天 | 航拍 | 无 | 3840×2160 · 16s |
| atm | Pexels #18119258「Shenzhen in heavy rain」 | 深圳福田雨天高楼，远处平安金融中心（金融区） | 航拍 | 无 | 3840×2160 · 30.7s |
| calc | Pexels #7055396「Extreme Close Up Video of Digital Calculator」 | 计算器按键与数字特写，无人 | 无人空镜 | 无 | 3840×2160 · 12.2s |
| room | Pexels #5644698「An Empty Couch in the Living Room」 | 空客厅沙发、木地板、窗光，样板间感，无人 | 无人空镜 | 无 | 1920×1080 · 20.7s |
| model | Pexels #31596976「Aerial View of Nanjing Skyline at Xuanwu Lake」 | 南京玄武湖与城市天际线航拍，逆光黄昏（没搜到可用的中国在建工地航拍，用城市楼市大景代替） | 航拍 | 无 | 3840×2160 · 17.2s |
| family | Pexels #41165814「Breathtaking Aerial View of Shanghai at Night」 | 上海夜景俯拍，高楼与街区万家灯火 | 航拍 | 无 | 3840×2160 · 13.5s |
| cbd | Pexels #39745341「Aerial View of Chongqing Skyline at Dusk」 | 重庆黄昏城市天际线航拍，楼宇亮灯 | 航拍 | 无 | 3840×2160 · 8.6s |
| deal | Pexels #39744311「Chongqing's Skyline and Yangtze River View」 | 重庆长江与渝中半岛天际线航拍 | 航拍 | 无 | 3840×2160 · 12.9s |

- 每段用的背景：
  - 片头：estate，重庆
  - PE01 首付缺口：savings，青岛
  - MG23 贷款组成：atm，深圳金融区
  - PE04 利率表盘：calc，计算器空镜
  - PE06 得房率：room，空客厅
  - PE20 单价 vs 总价：model，南京
  - PE03 月供日历：family，上海夜景
  - PE02 贷款利息：cbd，重庆黄昏
  - MG19 月供占比：family，上海夜景
  - 结论：deal，重庆长江
- 合计：航拍 8/10 段，有人物 0 段，无外国标志；9 种素材，只有 family 用了 2 次，而且不相邻。
- **上一版含外国人的素材已经全部换掉**：family、keys、atm、calc 和 savings 存钱罐。
- 搜过但没要的素材：
  - 有人物：31401637、4198330（电视画面里有外国人）；
  - 外文招牌：39746236（WESTIN）；
  - 欧式钟楼建筑：40206822（大连）；
  - 不像中国城市：26226502、30987931、31061096、13060174、14134288；
  - 太短：39202867、16254199。
- model 没搜到能用的中国在建工地航拍，先用南京城市大景代替。
- 大小：原片 `work/stock_raw/A-…` 共 139M，处理后的背景 `public/video/ep/A-…` 共 9.5M。

### 5. 提亮约 20%（沿用）

- 视频底的各层压暗约降到原来的 0.6；
- 暗角从 .62 降到 .46；
- 卫星底 brightness 1.2；
- 卡底色调 ×1.2；
- 底色调到 #0B121D。
- 画面偏白的素材，在 `BG_TAGS` 里把压暗调高，比如 savings .44、model .42。

## 十一、素材来源

- **卫星底**：USGS The National Map「USGSImageryOnly」瓦片（美国政府作品，公有领域），匹兹堡一带，z16，11×7 张拼接，调成深青夜色（`public/art/satellite.jpg`）。没用 Esri / 谷歌影像，因为有商用授权限制。已确认继续用这套 USGS 免费影像。
- **视频底**：每期现搜现下，来源是 Pexels / Pixabay，免费可商用、无需署名，每期的出处记在 `public/video/ep/<期名>/manifest.json`。模板不带视频素材。
- **卡内图片**：本机已有的生成图（只读复制）。路网底图是自绘的（`tools/make_art.py`）。
- **字体**：从 5.1 只读复制到 `public/fonts/`。
- 文案和数字都是房产科普示例（224 万、30 年、3.1% → 月供 9566 元，按等额本息算），没有用参考视频的文案。

## 十二、口播期：真实音频时间码编排（通用流程；首次在口播任务 t173u 上验证，t173u 只是任务编号，不是内容）
1. 字幕：用时间码字幕工具（时间码字幕2.0，whisper 逐字 DTW，30fps）把逐字时间轴放到 `work/ep/<期名>/raw/`→ 写 `work/ep/<期名>/fix.json`（校对替换 + 分组；嵌套 [a,b] = 两段合成一个短语）→ `python3 tools/ep_subs.py work/ep/<期名>` 生成 `subs.json / subs.srt / 台词.txt` 和 `src/plan/ep/<期名>.subs.ts`。每个短语的起点取它第一个字的真实帧（`starts`），不按字数分配。
2. 原声：`ffmpeg -i <视频> -vn -c:a copy public/audio/<期名>.m4a`，Chain 的 `audio` 参数挂上原声；`subs` 参数按绝对帧显示整片字幕。
3. 编排：`composeTimed(name, {intro, lines, groups, total, audio, props, beats})`（src/plan/compose.ts）。groups 第 0 组 = 片头 = 只放文案第一句（v6.0.1）；之后每组按首句关系词选转场、按词典选组件。镜头起止 = 本组首句起点 / 下一组首句起点，转场中点正好落在句子分界上；片头按首句长度生成 96–120 帧（v6.0.1 起不再定格补足，超长 plan:check 报错）。
4. beats：组内关键动作对齐台词（组件第 at 帧 → 第 line 句起点）。动作来得太早就在动作前定格等台词（≤5s；v6.0.1：前 10s 不许定格），太晚就多裁掉一段进场（保留 ≥24 帧铺垫）。
5. props：只换组件里的文字（版式和动效不变，默认值等于原来的写死文字）。已支持 MG38 / MG39 / MG40 / MG42 / MG31 / MG15 / MG27 / S1 / S5 / S8 / S10。文字一律取自本期台词，不新增数字。
6. plan:check 8b：总长 = 音频帧数；字幕连续不重叠、≤24 字、≤8 字/秒；分组按顺序覆盖全部句子；每镜转场中点 = 句首帧；转场符合语法，锚点在画面内；组件不重复；同一转场不连用 3 次；定格 ≤5s；每镜 ≥2s。
7. 关键帧：`node scripts/stills_ep.mjs <期名>`，每句 1 张（取该句 60% 处，避开转场）→ `previews/关键帧预览_v3.1/<期名>/`。背景拼图用 `tools/make_bg_mosaic.py`。

## 十三、MG 按文案适配与组合（t174u）
老板澄清：模板 MG 不是不能改，而是在原模板 MG 的基础上按文案适配。不同文案组合出不同的 MG，不是每期都一样。
- **不变**：色板、字体、质感、运镜和转场语法、字幕规范、素材规则。
- **可变**：组件里的文字、数字、条目数、强调对象；组件的组合与拆分（多个组件元素进一个镜头，或一段拆成几个镜头）；在现有组件上做参数化变体（默认值保持原样）。
- **禁止**：新色板、新字体、新转场类型、偏离质感、写死示例数字。
- **无数字文案不显示数字**：台词里没数字的地方，用文字对比或相对长度条（不标数值）。（以下是某期口播的**示例**，每期按本期台词改写）PE22 → 「租金回报 远低于 持有成本」+ 两条相对长度条 + 结论随台词出现；MG19 → 环只表达「在安全线内」，中心写本期台词里的结论词，备注句随台词出现。
- **随台词点亮**（cues）：props.cues = 字幕行号（或 [行号, 短语号]），编排器换算成组件帧 cueAt（已扣掉裁剪和定格）。支持 MG27（副标签）、PE22（结论）、MG19（chip）、MG33（每句金句、编号要点、收尾句）。
- **统一编号**（badges）：分段文案用角标 1/4…4/4 贯穿（Chain 左上角，金色数字 + 段名）。MG38 清单 `nums` 显示 1/4…4/4 开场，结尾金句卡用编号要点条收回。
- **静止段**：组件定格（hold）期间和播完之后，Chain 给整镜叠加单向慢推（`DRIFT_RATE` = 0.00018/帧，10 秒约 +5%，只放大不回退）。背景视频用外层时钟（`BgOverride.clock`），组件定格时背景照常播放，不冻结。
- **plan:check 8c**：口播期每镜组件必须在 `src/plan/adapt.ts` 登记（`SHOWS_DEMO_NUMS`：不传参数会不会露出示例数字），会露出就报错；画面上每个数字（递归取 props 里的字符串，片头取标题和飞字）都必须在本镜台词里出现（中文数字也算），否则报错；编号角标不得倒退。序号由组件自己生成，不算数据数字。
- 已写进 `SKILL.md` 第十一节（v6.0.1）。

## 十四、画面文字规范（t175u，plan:check 8d / 13）

老板反馈（MG19、MG33）：环内字太大、环上线段突兀、文字堆叠、标题和字幕重复。规则量化在 `src/plan/textfit.ts`，分镜数据阶段几秒内查完：

1. **不复述字幕**：MG 文字块（≥6 个汉字）和同时段字幕的重合率 ≤40%（重合 = 与字幕相同的 ≥3 字连续片段覆盖的字数 / 文字块字数）。≤4 字的关键词片段（如「新房」「安全线」）不算复述。MG 只放关键词或提炼，整句交给字幕。
2. **文字层 ≤3**：每镜同时可见的文字层最多 3 层：标题、一行副文、一组标签（`xxTitle + xxs` 算一层；英文小字、数字不算）。
3. **容器字号**：环 / 圆里的文字，字高 ≤ 内径 × 30%，字宽 ≤ 内径 × 80%（`RINGS` 登记 MG19、S4、MG23）；胶囊、卡片里的文字宽 ≤ 容器宽 × 90%（`BOX_FITS`）。
4. **装饰线柔和**：SVG 线条描边 ≥3px 必须圆头（`strokeLinecap="round"`）；亮色（白 / goldHi / iceHi）描边 ≥3px 必须带透明度。环上的标记用环带内的细刻度（2.5px、圆头、75% 透明度），不画伸出环外的粗线。
5. **全模板静态扫描（13）**：组件源码里的文字常量不得复述各示例分镜字幕；环字号比例；线条圆头 / 透明度。

## 十五、音效（t176u，plan:check 8e / 8f）

**原则**：音效跟动作走，不抢人声。模板和 skill 不内置音效文件；每期按 `src/plan/sfx.ts` 的类别和搜索词现搜现下免费可商用（Freesound CC0 / Pixabay），`tools/fetch_sfx.mjs` 下载、裁头、限长、淡出，响度归一到本期人声，`public/sfx/ep/<期名>/manifest.json` 记录来源与许可。

**动作 → 音效类别**（`SFX_CATS`、`TRANS_SFX`、`COMP_SFX`）：

| 动作 | 类别 | 相对人声 |
|---|---|---|
| 转场 expand / pan / cross / gather | whoosh_expand / whoosh_pan / whoosh_cross / whoosh_gather（各一条不同的 whoosh） | -20 ~ -21dB |
| 卡片入场 | pop | -22dB |
| 打勾、小刻度 | tick | -23dB |
| 翻牌 | flip | -20dB |
| 数值滚动、条形增长 | count | -24dB |
| 划线 | strike | -20dB |
| 高亮、点亮 | shimmer | -22dB |
| 编号角标点亮 | ding | -21dB |
| 地图描线、汇聚 | sweep | -22dB |
| 结论卡落定 | impact | -14dB（可稍强） |
| 片头飞越 / 标题落定 | rise / hit | -14 / -12dB（可稍强） |

**编排**：`composeTimed` 自动生成音效时间轴：每镜转场起点挂 whoosh，编号变化挂 ding，组件关键动作帧（含 cue，随台词点亮的帧）挂对应类别；组件帧换算到整片帧（扣进场裁剪、跨过定格）。`Chain` 用 `<Sequence><Html5Audio volume>` 播放。

**规则**：
1. 人声段音效 -18 ~ -24dB（相对人声），无人声段可 +2dB；片头 / 结论（rise、hit、impact）≤ -12dB。
2. 每秒（30 帧窗口）最多 2 个；同类间隔 ≥0.5s（15 帧）。冲突时按优先级保留：片头 / 结论 > 转场 > 翻牌 / 划线 > 编号 / 高亮 > 入场 / 刻度 / 滚动 / 描线。
3. 台词关键词（金色关键词、数字）首字前 2 帧到后 8 帧内的音效压到 ≤ -26dB，不盖人声。
4. 每个音效必须对齐动作帧（±1 帧）；新组件进口播期前要在 `COMP_SFX` 登记动作帧。

**plan:check**：8e 查对齐动作帧、密度、同类间隔、电平范围、关键词让位、manifest 来源与 CC0 许可、文件存在；8f 查 `public/sfx/` 下只有 `ep/<期名>/`（模板不内置）。


## 十六、口播期成片（t177u）

- 渲染：`node --no-warnings scripts/render_ep.mjs <期名>`（先 plan:check → Remotion 整片 H.264 CRF20 + AAC 192k → 自动量音轨偏移并校正 → `previews/成片_<期名>.mp4`）。
- 音画同步：Remotion 4.0.484 输出的 AAC 没写编码器延迟，音轨固定滞后 2048 采样（42.67ms，约 1.3 帧）；`tools/av_lag.py` 精确到采样测量，渲染脚本裁掉后重封装（视频流直接拷贝），校正后偏移 0。
- 人声用双声道 WAV（`public/audio/<期名>_stereo.wav`，由原声 m4a 复制成左右同声）：单声道源被 Remotion 按声像定律压 3dB，双声道后人声电平与原片一致，音效相对电平按计划。
- 检查：`python3 tools/check_flicker.py`（单帧闪）+ `python3 tools/check_ep.py <成片> <期名> <events.json>`（抽帧对照 stills 的 SSIM、音画偏移、人声增益、削波、逐个音效实测电平）。
- S5 翻牌侧面那一帧卡片几乎不可见，亮背景上会闪一下：加了不随卡转的落影（随翻转 sin 曲线出现），亮度平滑过渡（待回写 6.0 的组件修改）。

## 十七、v6.0.1（老板 t182u + 2026-11-25 补充）

都在分镜数据阶段检查（plan:check 第 14、15、12 项），几百毫秒跑完，不靠渲染后再看。风格、色板、运镜语法、转场逻辑不变。

1. **开头节奏更紧凑**（`src/plan/intro.ts` `OPEN` / `IT`，详见第七节）
   - 片头 96–120 帧（3.2–4.0s，旧版 5s + 定格补足），0 帧就开始前飞，片头内不定格；首组台词只放第一句。
   - 前 5s：画面变化点 ≥7 个，首个 ≤6 帧，相邻间隔 ≤30 帧（1.0s）；5s 内开始的正片镜头 ≤6s；前 10s 不定格。
   - 示例：样片 A / B 前 5s 变化点 15–16 个，最大间隔 0.8s；按新规则重排的口播期样例（首组只放第一句）15 个，最大间隔 0.73s。旧排法（首组两句、片头 6s 含 2s 定格）会被判不合格：片头 180 帧、定格 60 帧、2.53s 没有变化。
2. **字幕整句直出**（`SUB_REVEAL = 'line'`，`Subs` 重写，详见第八节）。
3. **每句都标重点词**（字幕数据 `kw`，`KW_RULE`：1–2 个、2–6 字、≤40%、句中原词；`tools/sub_kw.mjs` 建议 + AI 核对；`tools/ep_subs.py` 从 `fix.json` 的 `kw` 写进字幕数据；音效「关键词让位」也改按 `kw` 首字帧）。
4. **背景虚化降 30%**：`gblur σ10 → σ7`（`BG_BLUR`，`src/plan/bgmap.ts`；`tools/fetch_bg.mjs` 使用并写进 manifest `blurSigma`）；压暗调色、`dim`、提亮 20% 不变。旧素材 plan:check 提示重跑 `fetch_bg`。
5. 新增组件动作帧登记：PE01（首付目标线 18、存款柱 40、缺口标签 72），用于开头节奏统计和音效对齐。

## 十八、v6.0.2（老板 t185u / t186u，t187u 确认推送，tag v6.0.2）

目标：所有改动都是通用机制，适配任何房产科普文案；不按某一期的内容改。

1. **开头钩子**（`src/plan/script.ts` HOOK、`Intro.tsx`）：首屏 0–44 帧大字钩子，从本期文案原文摘（冲突/损失/判断 > 带单位数字 > 问句，4–12 字，不与首屏字幕重合 >40%），3 帧砸下配 hit（峰值对齐），34 帧冲过镜头，标题 40 帧起落字、66 帧落定。计划字段 `hook: {text, line, why?}`。plan:check 16。开头节奏（15）数值不变且仍通过。
2. **音效峰值对齐**（`tools/sfx_peaks.mjs`、`planSfx`）：每个音效文件实测峰值偏移写进 manifest 和 `src/plan/ep/<期名>.sfx.ts`；起播 = 动作帧 − 峰值偏移，转场动作帧 = 视觉穿越帧（衔接中点），容差 ±2 帧；必要时裁头（skip）。whoosh_pan −21→−19dB、shimmer −22→−20dB，关键词处 ≤−23dB。plan:check 8e。
3. **MG 标签**：禁止占位标签（`PLACEHOLDER_RE`，全 src 字符串 + 每期参数）；标签 2–6 字、≥60% 字出自本段及相邻段台词或本期 `syn`。S1 三卡、S6a 的「因素一/二/三/四」默认值已改成取自示例字幕的短词，S1 新增 `tags` 参数（不给就不显示角标）。plan:check 13b / 18。
4. **背景场景匹配**（`SCENE_MAP`）：kw → 文案 → 具体房产场景 → 标签，城市航拍兜底并写原因；匹配率 ≥70% 或 `bgWhy`；manifest 记每段匹配；新增 6 个场景标签；计划阶段守航拍预算。禁令、≥1080p、每期现下、不内置素材不变。plan:check 12b。`fetch_bg.mjs --reuse-raw` 可复用本期已下载原片。
5. **软收尾卡**（`OutroCard`、`mkOutro`）：署名后 2–3s（默认 75 帧），预告 / 悬念 / 一句话回顾，文字出自文案；严禁引导关注点赞等（`CTA_RE`，钩子/收尾卡/MG/口号都查）。成片长 = 音频 + 收尾卡。plan:check 19。
6. 反例测试 `scripts/plan-neg.mjs`（`npm run plan:neg`）。
7. **收尾卡亮度**（老板 t186u：收尾卡偏暗）：`tools/bg_luma.mjs` 实测每条背景亮度（fetch_bg 结束自动跑）→ `src/plan/ep/<期名>.bg.ts`；本期计划写 `bgLuma: BG_LUMA`。目标：收尾卡成片亮度 ≈ 正片成片亮度中位 × 1.2（`OUTRO_LOOK.target`）。估算 = 素材亮度 × 倍数 × (1−标签压暗) × (1−罩层) × cover（正片 MG / 字幕面板的遮挡标定 .61，收尾卡 .78，由一期口播 16 张成片关键帧实测）。编排器在已下载航拍里挑所需倍数最接近 1 的一条（不与上一镜相同、每条 ≤2 次），倍数 0.85–1.5；看过画面不合适可写 `outroBg: {bg, why}`。罩层 .42/.68 → .10/.30。plan:check 19b：估算 = 正片的 100–130%；19c：罩层 ≤.35、倍数 ≤1.6、目标 1.0–1.3。色板、质感不变。
8. **避开宗教建筑**（老板 t186u）：`SEARCH_GUIDE` 2b + 必填标注 `religiousBuildings: false`（`BG_REQUIRED_TAGS`），plan:check 第 12 项和 fetch_bg 都校验；fetch_bg 失败时不再覆盖旧 manifest，`--reuse-raw` 换了 pick 会重新下载、并把 picks 标注合并进 manifest。
9. **组件词表通用化**（老板 t186u）：`LEXICON` 清掉某期文案短语，改为通用语义类别触发词（数量列举 / 时间节点政策 / 表象 vs 实质 / 两类对比 / 结构转变 / 价格比较 / 条件判断 / 区域板块 / 供需 / 利弊 / 衡量标准 / 安全线）+ 通用话题词；plan:check 20 限制触发词 ≤6 字；plan-neg 用 8 句模板没见过的房产句子测类别命中。`subkeys.ts` 词典同样去掉某期词，样片词移到标注为示例的 `DEMO_KEYWORDS`。

## 十九、v6.0.3（老板 t188u / t189u 起五轮预览，t197u 同意推送：main + tag v6.0.3；第五轮六个新组件被否，不在 6.0.3 里）

目标：正片不再全程虚化背景、运镜更丰富顺滑、关键元素加光效；全部通用机制，规则在规划阶段由 plan:check 秒级检查（21 / 22 / 23），细则见 SKILL.md 第十六节。

1. **清晰航拍穿插**（`src/plan/clear.ts` `planClear`、`src/lib/ClearPins.tsx`、`Stage` 的 `VideoBg clear`）：正片均分成段，每段在「航拍 + 清晰版已看过 + 非地图 / 结论 / 收尾镜」的镜头里找离转场和动作帧最远的空档，放 1.5–3s 清晰窗；12 帧焦点转移（虚→实→虚），MG 后退淡出，加取景框 + 定位点。素材：`fetch_bg.mjs <期名> --clear-only` 生成 `<tag>.clear.mp4`（不加 gblur，其它处理一致）并测 `lumaClear`；picks 必填 `clearReviewed` / `clearNote`；`bg_luma.mjs` 输出 `CLEAR_OK`。
2. **运镜预设库**（`src/plan/camfx.ts`、`Chain` 分层变换）：7 个衔接预设（zoom.match / push.pull / z.dolly / gather.converge / pan.parallax / pan.swing / fade.soft）+ 5 个整镜运镜（pushIn / driftL / driftR / orbit / tiltIn）；统一缓动、交接帧速度连续、世界层 / 背景层 / 前景粒子分层视差。老的转场路径只在没有 `move` 的类别合集里保留。
3. **光效**（`src/plan/glow.ts`、`src/lib/glow.tsx`）：地图核心区呼吸光晕 / 扫光 / 描边流光 / 落点光圈；重点卡扫光 + 描边流光 + 外缘辉光；结论卡极淡光斑；图片框极淡扫光；统一强度上限 .38，只用金 / 冰蓝。
4. **反例**：plan-neg 新增 21 条（clear_too_long / clear_early / clear_on_action / clear_not_aerial / clear_pin_subzone / clear_pin_label / clear_none / clear_unreviewed / clear_luma；move_repeat / move_kind_mismatch / move_len / move_ease / move_jump / move_velocity / shotmove_over / shotmove_repeat / photo_list；glow_alpha / glow_color / glow_period）。
5. **验证**（口播期 t173u 验证工程，只出关键帧）：清晰窗 2 段（新房 / 远郊）；另 4 条航拍的清晰版里有旗帜 / 圆顶 / 外文招牌，标 `clearReviewed: false` 不用，所以中段约 51s 没有清晰窗——以后搜素材时要优先挑「清晰版也干净」的航拍。预览图在 `动效独立测试/previews/6.0.3预览/`。

### 19.1 v6.0.3-preview 第二轮（老板 t190u「可以，我都同意」）

1. **光效加一档**：单层上限 .38 → .50（检查上限 .52）；地图核心区光晕 .26–.46、扫光 .40、描边流光 .50；重点卡扫光 .34、描边流光 .42、外缘辉光 .30（30px，随 gold 满强度）；图片框扫光 .14；呼吸光晕 .14–.32；落点光圈 .42；粒子 .30；镜头光斑 .16。仍只用金 / 冰蓝，不进字幕区。
2. **重点卡扫光改为进入重点态时触发一次**（`src/plan/glint.ts`：`GOLD_FN` / `GLINT` / `glintWindow` / `glintAt` / `glintCheck`；`Glass` 的 `glint` 参数；`Chain` 的 `GlintWin` 给每镜可见窗口）。短镜头提前到镜头开头或压缩长度（18–30 帧），保证每镜一次；不配音效；扫光帧算进清晰航拍窗要避开的动作帧（顺手修了 `planClear` 动作帧边界差 1 帧的问题）。plan:check 24。
3. **图片素材无文字**（`src/plan/art.ts` 的 `ART`，plan:check 25）：内置图逐张登记 `hasText: false`；户型图换成 `tools/gen_floorplan.py` 生成的黑金蓝线稿；`mortgage.jpg`、`hidden_costs.jpg` 局部景深虚化去掉数字 / 字迹 / 钞票样纹样；每期下载的图片素材同样要标 `hasText: false`。
4. **反例**：新增 glint_late / glint_never / glint_src_missing / glint_unknown / art_has_text / art_unregistered 共 6 条。
5. **动态小样**（t173u，只渲染片段，不出整片）：`动效独立测试/previews/6.0.3预览/v2_动态小样_推入拉出+重点卡扫光+清晰航拍_8s.mp4`（H.264 20Mbps + AAC 320k，人声 + 音效）：755–844 帧 文字卡→照片卡 push.pull ＋ 1150–1214 帧 价差卡翻面进入重点态扫光（新户型图）＋ 478–562 帧 清晰航拍虚→实→虚。

### 19.2 v6.0.3-preview 第三轮（老板 t191u：「本身是一段视频或者图片……缩小变成了一个文本框，文本框里面写的是地铁两个字」）

1. **新组件 MG43-MediaToCard（画面缩成关键词卡）+ 规则 26**（`src/plan/kwcard.ts`、`src/mg/media.tsx`）：全屏视频 / 图片边播边缩成玻璃卡里的缩略图，关键词整词出现；可反向 expand。时间、版式、缓动、检查器都在 kwcard.ts，组件 / 编排器 / plan:check 共用。
2. **编排**：每期 `kwCards: {镜号: {word, src, dir?}}`，`composeTimed` 按逐字帧把落定帧对到关键词念完 + 16 帧，算出 `land` 和音效 `cueAt`；运镜类型按 photo 选（`camfx.ts` 的 `MEDIA_COMPS`）。
3. **素材**：`tools/fetch_kwcard.mjs` 每期现下现处理，`kwcards.json` 记来源和审核标记（textFree 等）；plan:check 26 逐条核对。
4. **音效**：收缩中点 whoosh_gather、落定 pop（`COMP_SFX` 的 cue；expand 用 `cueCats` 换成 whoosh_expand），沿用本期已下载的 CC0 音效文件。
5. **反例**：新增 kwc_ease / kwc_subzone / kwc_src_split / kw_long / kw_not_in_line / kw_flag / kw_textfree / kw_dir / kw_extra / kw_late / kw_sfx / kw_unlisted 共 12 条 + 纯函数 4 条。
6. **t173u 演示**：第 9 镜（第 21 句「一线和强二线核心板块经过几年密集换手」）换成关键词卡「核心板块」，素材 Pexels 照片 20828139（深圳核心区远景，无文字），落定 f1824；小样 `v3_关键词卡_画面缩成核心板块_5s.mp4`（f1745–1905）。

### 19.3 v6.0.3-preview 第四轮（老板 t192u：「把这个组件融入到模板里面去，做好规划……还有之前那种文字放大的效果还有没有」）

1. **自动选位**（规则 28，`src/plan/autoplace.ts`）：composeTimed 先按原组件排一遍，再按通用触发词表 / 小节开头句自动放关键词卡和标题放大，复核后不合格的降级回原组件；`tools/plan_kwcards.mjs` 出素材草案，`fetch_kwcard.mjs` 生成 `<期名>.kwmedia.ts`，没有过审素材不硬上。
2. **标题放大**（规则 27）：复用升级 6.0 的 S3-FocusZoom（5.x 没有同类组件），标题和重点词由编排器从文案给，SMOOTH 推近、重点词转金扫光、其余字退虚、可选拉回；整行可见时这句字幕让位；落定 shimmer。
3. **反例**：新增 tz_* 8 条、auto_* 5 条，补上自动选位 / 关键词卡纯函数 12 条（上一轮记的 4 条关键词卡纯函数实际没插进去，这一轮补上）。
4. **t173u 自动规划**：标题放大落在第 5 镜（第 11 句「第二，二手房已成成交主力」，重点词「成交主力」，落定 f1018）；关键词卡换到第 6 镜（第 13 句「买二手房别只盯房东降了多少」，「二手房」，Pexels 照片 36064192 上海老小区，落定 f1132）；上一轮手挂的第 9 镜「核心板块」因与清晰航拍窗（第 10 镜）相邻被规则排除。

### 19.4 v6.0.3-preview 第五轮（老板 t195u 否掉了六个新组件，分支 reset 回 bf60faa；t196u：「扫光的特效没必要个个都带，只有大卡片带」）

1. **扫光分级**（`src/plan/glint.ts` `GLINT_TIER` / `GLINT_MAJOR` / `tierOf` / `bigFrame`）：按卡片尺寸 / 张数 / 角色登记 major / minor；major = 单张主卡且 ≥600×260。大卡：S5-FlipCompare、MG14-Drawer、MG33-QuoteCard、S3-FocusZoom（落定）、MG43-MediaToCard（落定，新加一次扫光）；其余 10 个有重点态的组件（三连卡 / 轮播 / 宫格 / 叠卡 / 节点 / 小格等）不扫。
2. **源码**：S1 / S6a / S6b / S7 / S8 / MG12 / MG13 / MG16 / MG20 / PE21 去掉 glint；图片框周期扫光只给 ≥600×260 的大图。
3. **plan:check 24** 改成校验分级，打印全片扫光次数改前 → 改后：模板样片 2 → 2；t173u 6 → 3（S8 第 2 镜 1 次、S1 第 11 镜 3 次去掉，关键词卡第 6 镜加 1 次；保留标题放大第 5 镜、结论卡第 14 镜）。
4. **反例**：新增 glint_minor_marked / glint_major_small / glint_tier_missing / glint_minor_in_table / glint_minor_src / glint_raw_src / glint_photo_small 共 7 条；glint_src_missing 改成按「大卡没传 glint」报。
5. **预览**（只出关键帧，不渲视频）：`动效独立测试/previews/6.0.3预览/v6_1_大卡扫光_结论金句卡_f2652.jpg`、`v6_2_大卡扫光_关键词卡_f1147.jpg`、`v6_3_小卡不扫_三连卡_f2199.jpg`。

