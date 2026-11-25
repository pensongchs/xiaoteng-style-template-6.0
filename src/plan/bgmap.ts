/**
 * 背景「关键词 → 画面标签 → 搜索词」规则（v3.1d）。模板 / skill 不内置任何视频素材，每期现搜现下：
 * 编排器按文案逐句命中 BG_RULES 得到标签 → tools/fetch_bg.sh <期名> 按标签搜索词在 Pexels / Pixabay 搜 1080p+ 素材
 * → 处理成 public/video/ep/<期名>/<tag>.mp4 → 编排器分配（同一素材每期 ≤2 次、不相邻，plan:check 第 12 项）。
 *
 * 【素材搜索指令】（老板 t168u；PLAN.md「十」、README、tools/fetch_bg.mjs 同一份）
 * 1. 优先级：城市 / 楼盘航拍为主，占绝大多数（无人机俯拍、天际线、小区、道路车流、江河大桥、夜景）；
 *    其次是无人物空镜（室内样板间、计算器账单、钥匙、建筑细节）。钱相关话题也用住宅区航拍或无人空镜，不用人数钱。
 * 2. 硬性禁止：画面里出现外国人 / 非东亚面孔；人民币（纸币 / 硬币 / 特写）；国徽、国旗（含中国国旗）、党政标志。
 *    外币可以用。尽量避免明显外国标志：外文招牌、外国车牌、教堂等。
 *    不要水印，不要低清。
 * 3. 尽量选亚洲 / 中国城市航拍：搜索词带 China / Chinese city / Shanghai / Shenzhen / Chongqing / Changsha aerial 等。
 *    有人物的镜头只允许东亚面孔，而且不能当主力（每期最多 1 段）。
 * 4. 1080p+（≥1920×1080，16:9），时长 ≥8s；同一素材每期 ≤2 次、不相邻。
 * 5. 每条入选素材在 manifest.json 记录：来源 ID、内容描述 desc、是否含人物 people、人物是否东亚 eastAsian、
 *    是否城市航拍 aerial、外国标志 foreignSigns、含人民币 has_rmb、含国徽国旗党政标志 has_national_emblem_or_flag。
 *    plan:check 检查：标注缺失、含非东亚人物、含外国标志、has_rmb / has_national_emblem_or_flag 为 true、
 *    航拍段数不到 60%、有人物段数超过 1 段，都报错。
 */
export type Theme = 'estate' | 'estate2' | 'traffic' | 'river' | 'skyline' | 'room' | 'green' | 'cbd' | 'calc' | 'keys' | 'savings' | 'family' | 'model' | 'atm' | 'deal'
  | 'elevator' | 'school' | 'metro' | 'sales' | 'suburb' | 'facade';  // v6.0.2 新增具体房产场景
/** 画面标签 → 中文说明、画面类型（aerial 航拍 / still 无人空镜）、搜索词（按优先级，英文给 Pexels / Pixabay）、压暗 */
export const BG_TAGS: Record<Theme, {zh: string; kind: 'aerial' | 'still'; dim: number; queries: string[]}> = {
  estate: {zh: '楼盘 / 小区航拍', kind: 'aerial', dim: .10, queries: ['China residential complex aerial', 'Chinese apartment buildings drone', 'Shanghai residential aerial']},
  estate2: {zh: '小区全景 / 周边环境', kind: 'aerial', dim: .10, queries: ['Chinese city residential district aerial', 'Shenzhen apartment complex drone', 'Changsha residential aerial']},
  traffic: {zh: '道路车流 / 通勤', kind: 'aerial', dim: .08, queries: ['China city traffic night aerial', 'Shanghai highway interchange drone', 'Chongqing traffic aerial']},
  river: {zh: '江河大桥 / 滨江', kind: 'aerial', dim: .10, queries: ['Chongqing river bridge aerial', 'Shanghai Huangpu river aerial', 'China city bridge drone']},
  skyline: {zh: '高层 / 天际线', kind: 'aerial', dim: .10, queries: ['Shenzhen skyline aerial', 'China high rise buildings drone sunset', 'Chongqing skyline drone']},
  room: {zh: '户型 / 样板间（无人）', kind: 'still', dim: .26, queries: ['empty apartment interior', 'modern living room interior no people', 'model home interior']},
  green: {zh: '绿化 / 公园 / 学区', kind: 'aerial', dim: .16, queries: ['China city park aerial', 'Chinese residential green community drone', 'Hangzhou city aerial green']},
  cbd: {zh: '资金 / 价格 / 金融区', kind: 'aerial', dim: .10, queries: ['Shanghai Lujiazui aerial', 'Shenzhen financial district drone', 'China city skyline dusk aerial']},
  calc: {zh: '计算器账单（无人）', kind: 'still', dim: .22, queries: ['calculator documents desk close up', 'calculator paperwork no people', 'calculator on desk']},
  keys: {zh: '钥匙 / 成交（无人）', kind: 'still', dim: .2, queries: ['house keys close up', 'keys on table', 'key in door lock']},
  savings: {zh: '首付 / 存款：住宅区航拍', kind: 'aerial', dim: .10, queries: ['Chinese city residential area aerial', 'China apartment blocks drone', 'Changsha city aerial']},
  family: {zh: '月供 / 家庭：住宅夜景灯火', kind: 'aerial', dim: .10, queries: ['China residential buildings night aerial', 'Chinese city night lights drone', 'Shanghai night aerial']},
  model: {zh: '总价单价：新楼盘 / 在建工地航拍', kind: 'aerial', dim: .12, queries: ['China construction site aerial', 'Chinese new apartment construction drone', 'China building construction cranes aerial']},
  atm: {zh: '贷款 / 银行：金融街航拍', kind: 'aerial', dim: .10, queries: ['Shenzhen city aerial', 'Guangzhou financial district aerial', 'China city skyscrapers drone']},
  elevator: {zh: '电梯 / 楼栋大堂（无人）', kind: 'still', dim: .32, queries: ['apartment elevator lobby empty', 'residential building elevator doors', 'elevator interior modern empty']},
  school: {zh: '学校 / 校园航拍', kind: 'aerial', dim: .12, queries: ['China school campus aerial', 'Chinese school playground drone', 'China university campus aerial']},
  metro: {zh: '地铁 / 轨道交通', kind: 'aerial', dim: .10, queries: ['China metro train elevated aerial', 'Shanghai metro train drone', 'China light rail aerial city']},
  sales: {zh: '售楼处 / 沙盘模型（无人）', kind: 'still', dim: .36, queries: ['real estate architectural model city', 'city planning model miniature buildings', 'architecture scale model residential']},
  suburb: {zh: '远郊 / 新区 / 县城航拍', kind: 'aerial', dim: .10, queries: ['China suburban town aerial', 'Chinese county town drone', 'China new district apartments aerial']},
  facade: {zh: '楼栋立面 / 日照（朝向采光、楼层）', kind: 'aerial', dim: .12, queries: ['residential building facade sunlight drone', 'apartment towers sunset aerial China', 'high rise residential facade aerial']},
  deal: {zh: '成交 / 交易：城市大景', kind: 'aerial', dim: .10, queries: ['Chongqing city aerial', 'China city aerial sunset', 'Chinese metropolis drone']},
};
/** 每期素材目录（fetch_bg 下载处理后的成片背景）；模板里不放任何素材 */
export const epBgSrc = (ep: string, t: Theme) => `video/ep/${ep}/${t}.mp4`;
export const epKey = (name: string) => name.replace(/^(FILM|EP)-/, '');
/** v6.0.2 场景映射表（通用房产场景，可扩充，不写任何一期的内容）：本段重点词 kw / 文案里的词 → 具体房产场景 → 画面标签候选。
 *  编排器先用本段字幕的 kw 匹配，再用本段全文匹配，都没有才用城市航拍兜底；在「≤2 次、不相邻」约束下取，记录匹配的词和兜底原因。 */
export const SCENE_MAP: {scene: string; words: string[]; bg: Theme[]}[] = [
  {scene: '江景滨江', words: ['江景', '河景', '滨江', '跨河', '大桥', '湖景'], bg: ['river', 'skyline']},
  {scene: '学校学区', words: ['学区', '学校', '对口', '划片', '入学', '教育', '名校'], bg: ['school', 'green']},
  {scene: '地铁通勤', words: ['地铁', '通勤', '交通', '公交', '开车', '路线', '公司', '公里', '堵车', '轨道'], bg: ['metro', 'traffic']},
  {scene: '电梯楼栋', words: ['电梯', '梯户', '等梯', '大堂', '楼栋'], bg: ['elevator', 'estate2']},
  {scene: '工地新房', words: ['工地', '施工', '在建', '封顶', '交付', '现房', '期房', '烂尾', '新规', '开发商', '房企', '新房', '库存', '新盘', '上市'], bg: ['model', 'estate']},
  {scene: '朝向采光', words: ['朝向', '采光', '通风', '西晒', '朝南', '南北通透', '日照', '光线'], bg: ['facade', 'room']},
  {scene: '户型样板间', words: ['户型', '得房率', '套内', '公摊', '建筑面积', '层高', '隔音', '动线', '装修', '样板间', '室内', '产品'], bg: ['room', 'facade']},
  {scene: '楼层视野', words: ['楼层', '高层', '低层', '中层', '中高区', '高中低', '层的楼', '景观', '视野', '楼间距', '挡光', '遮挡', '前排'], bg: ['skyline', 'facade', 'estate']},
  {scene: '售楼成交', words: ['售楼', '沙盘', '成交', '签约', '网签', '过户', '交易', '折扣', '打折', '降价', '优惠', '清仓', '房东', '出手', '挂牌'], bg: ['sales', 'deal']},
  {scene: '远郊新区', words: ['远郊', '郊区', '三四线', '县城', '新区', '外围', '产业', '人口'], bg: ['suburb', 'estate2']},
  {scene: '城市板块', words: ['板块', '核心区', '一线', '二线', '城市', '市中心', '楼市', '普涨', '回暖', '区域'], bg: ['cbd', 'skyline']},
  {scene: '银行贷款', words: ['银行', '贷款', '利率', '公积金', '组合贷', '放款', '负债', '房贷', '利息', '审批'], bg: ['atm', 'calc']},
  {scene: '月供家庭', words: ['月供', '收入', '家庭', '备用金', '安全线', '占比', '财务', '波动'], bg: ['family', 'calc']},
  {scene: '首付存款', words: ['首付', '存款', '存钱', '积蓄', '手里', '凑'], bg: ['savings', 'calc']},
  {scene: '算账比价', words: ['计算', '算清', '算一下', '价差', '总价', '单价', '税费', '租售比', '价格', '便宜'], bg: ['calc', 'cbd']},
  {scene: '小区物业', words: ['小区', '物业', '楼龄', '老房', '老旧', '二手房', '车位', '绿化', '容积率', '嫌恶', '高架', '垃圾站', '产权', '房源'], bg: ['estate2', 'estate', 'green']},
  {scene: '租金回报', words: ['租金', '出租', '租客', '回报', '持有成本'], bg: ['family', 'estate2']},
  {scene: '交房入住', words: ['交房', '钥匙', '入住'], bg: ['keys', 'deal']},
];
/** 兜底：城市航拍（不算场景匹配） */
export const SCENE_MIN = .7;   // 正片段里场景匹配（非兜底）的比例下限；不到就要在本期写 bgWhy 说明
export type BgMatch = {by: 'kw' | 'text' | 'fallback'; word?: string; scene?: string; reason?: string};
/** 一段的场景候选：先 kw，再全文 */
export const sceneCands = (kw: string[], text: string): {bg: Theme[]; m: BgMatch}[] => {
  const out: {bg: Theme[]; m: BgMatch}[] = [];
  for (const k of kw) for (const r of SCENE_MAP) { const w = r.words.find((x) => k.includes(x) || (x.length >= 2 && x.includes(k) && k.length >= 2)); if (w) out.push({bg: r.bg, m: {by: 'kw', word: k, scene: r.scene}}); }
  const hits = SCENE_MAP.map((r) => ({r, at: Math.min(...r.words.map((w) => { const i = text.indexOf(w); return i < 0 ? 1e9 : i; }))})).filter((x) => x.at < 1e9).sort((a, b) => a.at - b.at);
  for (const {r} of hits) out.push({bg: r.bg, m: {by: 'text', word: r.words.find((w) => text.includes(w)), scene: r.scene}});
  return out;
};
/** 兼容：旧接口按全文给候选 */
export const BG_RULES: {re: RegExp; bg: Theme[]}[] = SCENE_MAP.map((r) => ({re: new RegExp(r.words.join('|')), bg: r.bg}));
export const bgCandidates = (text: string): Theme[] => [...new Set(BG_RULES.filter((r) => r.re.test(text)).flatMap((r) => r.bg))];
export const bgFor = (text: string): Theme | undefined => bgCandidates(text)[0];
/** 同一条视频里：同一素材最多 2 次，且不能相邻连用（plan:check 第 12 项） */
export const BG_MAX_USE = 2;
// 兜底也是航拍优先
export const FALLBACK: Theme[] = ['estate', 'cbd', 'river', 'skyline', 'estate2', 'traffic', 'green', 'deal', 'savings', 'family', 'model', 'atm', 'calc', 'room', 'keys'];
/** 片头一镜到底要城市大景：只从航拍类里选 */
export const CITY: Theme[] = ['cbd', 'skyline', 'estate', 'estate2', 'river', 'traffic', 'green'];
export const pickBgs = (cands: Theme[][]): Theme[] => pickScenes(cands.map((c) => c.map((t) => ({bg: [t], m: {by: 'text' as const}})))).map((x) => x.bg);
/** v6.0.2：按场景候选分配（≤2 次、不相邻），返回每段的标签和匹配记录；兜底时写原因 */
export const pickScenes = (cands: {bg: Theme[]; m: BgMatch}[][], fallback: Theme[] = [...CITY, ...FALLBACK]): {bg: Theme; m: BgMatch}[] => {
  const used: Record<string, number> = {}, out: {bg: Theme; m: BgMatch}[] = [];
  cands.forEach((c) => {
    const prev = out[out.length - 1]?.bg, ok = (x: Theme) => x !== prev && (used[x] ?? 0) < BG_MAX_USE;
    let pick: {bg: Theme; m: BgMatch} | undefined;
    for (const k of c) { const t = k.bg.find(ok); if (t) { pick = {bg: t, m: k.m}; break; } }
    if (!pick) pick = {bg: fallback.find(ok)!, m: {by: 'fallback', reason: c.length ? `匹配的场景（${[...new Set(c.map((k) => k.m.scene))].join('、')}）已用满 ${BG_MAX_USE} 次或与上一段相邻` : '本段文案没有可映射的房产场景词'}};
    used[pick.bg] = (used[pick.bg] ?? 0) + 1; out.push(pick);
  });
  // 航拍预算：计划里的航拍标签（BG_TAGS.kind）不到 AERIAL_MIN（再留 1 段余量）时，把非航拍段换成「同一场景」里的航拍候选（仍守 ≤2 次、不相邻），不丢场景匹配
  const aerial = (t: Theme) => BG_TAGS[t].kind === 'aerial', need = () => Math.ceil(out.length * AERIAL_MIN) + 1 - out.filter((x) => aerial(x.bg)).length;
  for (let i = out.length - 1; i >= 0 && need() > 0; i--) {
    if (aerial(out[i].bg)) continue;
    const ok = (x: Theme) => aerial(x) && x !== out[i - 1]?.bg && x !== out[i + 1]?.bg && (used[x] ?? 0) < BG_MAX_USE;
    const k = cands[i].find((c) => c.m.scene === out[i].m.scene && c.bg.some(ok)) ?? (out[i].m.by === 'fallback' ? {bg: fallback, m: out[i].m} : undefined);
    const t = k?.bg.find(ok); if (!t) continue;
    used[out[i].bg]--; used[t] = (used[t] ?? 0) + 1; out[i] = {bg: t, m: {...k!.m, ...(k!.m.by !== 'fallback' ? {} : {reason: (out[i].m.reason ?? '') + '；为守航拍比例换成航拍'})}};
  }
  return out;
};
/** 素材搜索指令（fetch_bg 打印、写进 bg_plan.json，给做搜索的 AI 看） */
export const SEARCH_GUIDE = [
  '1 优先级：城市/楼盘航拍为主，占绝大多数（无人机俯拍、天际线、小区、道路车流、江河大桥、夜景）；其次是无人物空镜（样板间、计算器账单、钥匙、建筑细节）',
  '2 硬性禁止：外国人/非东亚面孔；人民币（纸币/硬币/特写）；国徽、国旗（含中国国旗）、党政标志。外币可以用。尽量避免外文招牌、外国车牌、教堂等外国标志；不要水印，不要低清',
  '2b 避开宗教建筑元素（v6.0.2 老板 t186u）：画面里（含沙盘 / 建筑模型、远景天际线）不得有圆顶（穹顶）建筑、十字架、教堂尖塔 / 宣礼塔等宗教建筑；看过整条素材再选，选片清单标注 religiousBuildings=false（plan:check 第 12 项校验）',
  '3 尽量选亚洲/中国城市航拍：搜索词带 China / Chinese city / Shanghai / Shenzhen / Chongqing / Changsha aerial 等；有人物只允许东亚面孔，且不作主力（每期最多 1 段）',
  '4 1080p+（≥1920×1080，16:9），时长 ≥8s；同一素材每期 ≤2 次、不相邻',
  '5 入选素材在 picks 里标注 desc 内容描述、people 是否含人物、eastAsian 人物是否东亚（无人物填 null）、aerial 是否城市航拍、foreignSigns 是否有明显外国标志（外文招牌/外国车牌/教堂，外币不算）、has_rmb 是否含人民币、has_national_emblem_or_flag 是否含国徽国旗党政标志、religiousBuildings 是否有宗教建筑（必须 false）、city 拍摄城市（不确定写 未确认）；标注要看过画面再填',
];
/** 航拍段数下限、有人物段数上限（plan:check 第 12 项） */
export const AERIAL_MIN = .6, PEOPLE_MAX = 1;
/** 每条入选素材必须人工标注的字段（plan:check 第 12 项逐条查；religiousBuildings 为 v6.0.2 新增，必须是 false） */
export const BG_REQUIRED_TAGS = ['desc', 'people', 'aerial', 'foreignSigns', 'has_rmb', 'has_national_emblem_or_flag', 'religiousBuildings'] as const;
/** 背景虚化（v6.0.1，老板 2026-11-25：背景太糊，稍微降一点）：tools/fetch_bg.mjs 预处理 gblur σ = BG_BLUR.sigma。
 *  旧值 σ10 → 新值 σ7（降 30%）。压暗 / 调色（eq brightness -0.03 · saturation 0.82 · contrast 0.96）和各标签 dim 不变，色板不变。
 *  manifest 每条记 blurSigma；plan:check 第 12 项发现旧素材（没记或 ≠ 当前值）会提示重跑 fetch_bg。 */
export const BG_BLUR = {sigma: 7, prev: 10} as const;
export const BG_EQ = 'eq=brightness=-0.03:saturation=0.82:contrast=0.96';
