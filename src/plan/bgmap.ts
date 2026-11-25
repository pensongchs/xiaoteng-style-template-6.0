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
export type Theme = 'estate' | 'estate2' | 'traffic' | 'river' | 'skyline' | 'room' | 'green' | 'cbd' | 'calc' | 'keys' | 'savings' | 'family' | 'model' | 'atm' | 'deal';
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
  deal: {zh: '成交 / 交易：城市大景', kind: 'aerial', dim: .10, queries: ['Chongqing city aerial', 'China city aerial sunset', 'Chinese metropolis drone']},
};
/** 每期素材目录（fetch_bg 下载处理后的成片背景）；模板里不放任何素材 */
export const epBgSrc = (ep: string, t: Theme) => `video/ep/${ep}/${t}.mp4`;
export const epKey = (name: string) => name.replace(/^(FILM|EP)-/, '');
/** 文案关键词 → 画面标签候选（越具体越靠前）。每条给 1–3 个候选，编排器在「最多 2 次、不相邻」约束下依次取。 */
export const BG_RULES: {re: RegExp; bg: Theme[]}[] = [
  {re: /江景|河景|跨河|桥|滨江/, bg: ['river', 'skyline']},
  {re: /楼层|几层|高层|低层|中高区|景观|视野|层的楼|楼间距|挡光|遮挡/, bg: ['skyline', 'estate', 'river']},
  {re: /地铁|通勤|交通|公交|开车|路线|公司|公里/, bg: ['traffic', 'river']},
  {re: /户型|得房率|套内|建筑面积|动线|朝向|采光|通风|西晒|室内|装修/, bg: ['room', 'model']},
  {re: /绿化|容积率|公园|学区|学校|对口|划片/, bg: ['green', 'estate2']},
  {re: /物业|梯户比|电梯|车位|小区|嫌恶|高架|垃圾站|楼龄|产权/, bg: ['estate2', 'estate', 'green']},
  // —— 钱：按资金环节细分 ——
  {re: /交房|钥匙/, bg: ['keys', 'deal']},
  {re: /出手|成交|签约|网签|过户|交易流程/, bg: ['deal', 'keys']},
  {re: /公积金|组合贷|贷款|银行|放款|审批/, bg: ['atm', 'deal', 'calc']},
  {re: /月供|收入|占比|安全线|家庭|一年/, bg: ['family', 'calc']},
  {re: /利率|算一下|少还|计算|算清/, bg: ['calc', 'family']},
  {re: /首付|存款|存钱|攒|凑|积蓄|手里/, bg: ['savings', 'calc']},
  {re: /总价|单价|售楼|沙盘|开发商/, bg: ['model', 'cbd']},
  {re: /利息|税|租售比|价格|涨|跌/, bg: ['cbd', 'calc']},
  {re: /值不值|买房|房子|这套房|楼盘/, bg: ['estate', 'estate2']},
  {re: /万|元/, bg: ['cbd', 'calc']},
];
export const bgCandidates = (text: string): Theme[] => [...new Set(BG_RULES.filter((r) => r.re.test(text)).flatMap((r) => r.bg))];
export const bgFor = (text: string): Theme | undefined => bgCandidates(text)[0];
/** 同一条视频里：同一素材最多 2 次，且不能相邻连用（plan:check 第 12 项） */
export const BG_MAX_USE = 2;
// 兜底也是航拍优先
const FALLBACK: Theme[] = ['estate', 'cbd', 'river', 'skyline', 'estate2', 'traffic', 'green', 'deal', 'savings', 'family', 'model', 'atm', 'calc', 'room', 'keys'];
/** 片头一镜到底要城市大景：只从航拍类里选 */
export const CITY: Theme[] = ['cbd', 'skyline', 'estate', 'estate2', 'river', 'traffic', 'green'];
export const pickBgs = (cands: Theme[][]): Theme[] => {
  const used: Record<string, number> = {}, out: Theme[] = [];
  cands.forEach((c) => {
    const prev = out[out.length - 1];
    const t = [...c, ...FALLBACK].find((x) => x !== prev && (used[x] ?? 0) < BG_MAX_USE)!;
    used[t] = (used[t] ?? 0) + 1; out.push(t);
  });
  return out;
};
/** 素材搜索指令（fetch_bg 打印、写进 bg_plan.json，给做搜索的 AI 看） */
export const SEARCH_GUIDE = [
  '1 优先级：城市/楼盘航拍为主，占绝大多数（无人机俯拍、天际线、小区、道路车流、江河大桥、夜景）；其次是无人物空镜（样板间、计算器账单、钥匙、建筑细节）',
  '2 硬性禁止：外国人/非东亚面孔；人民币（纸币/硬币/特写）；国徽、国旗（含中国国旗）、党政标志。外币可以用。尽量避免外文招牌、外国车牌、教堂等外国标志；不要水印，不要低清',
  '3 尽量选亚洲/中国城市航拍：搜索词带 China / Chinese city / Shanghai / Shenzhen / Chongqing / Changsha aerial 等；有人物只允许东亚面孔，且不作主力（每期最多 1 段）',
  '4 1080p+（≥1920×1080，16:9），时长 ≥8s；同一素材每期 ≤2 次、不相邻',
  '5 入选素材在 picks 里标注 desc 内容描述、people 是否含人物、eastAsian 人物是否东亚（无人物填 null）、aerial 是否城市航拍、foreignSigns 是否有明显外国标志（外文招牌/外国车牌/教堂，外币不算）、has_rmb 是否含人民币、has_national_emblem_or_flag 是否含国徽国旗党政标志、city 拍摄城市（不确定写 未确认）；标注要看过画面再填',
];
/** 航拍段数下限、有人物段数上限（plan:check 第 12 项） */
export const AERIAL_MIN = .6, PEOPLE_MAX = 1;
/** 背景虚化（v6.0.1，老板 2026-11-25：背景太糊，稍微降一点）：tools/fetch_bg.mjs 预处理 gblur σ = BG_BLUR.sigma。
 *  旧值 σ10 → 新值 σ7（降 30%）。压暗 / 调色（eq brightness -0.03 · saturation 0.82 · contrast 0.96）和各标签 dim 不变，色板不变。
 *  manifest 每条记 blurSigma；plan:check 第 12 项发现旧素材（没记或 ≠ 当前值）会提示重跑 fetch_bg。 */
export const BG_BLUR = {sigma: 7, prev: 10} as const;
export const BG_EQ = 'eq=brightness=-0.03:saturation=0.82:contrast=0.96';
