/**
 * 地图地理约束（v3.1）：水域多边形 + 桥梁 + 简易道路图。所有地图路线由道路图节点生成，
 * 过河只能走桥。plan:check 第 9 项逐段检查：线段碰水域且不在桥段上 → 报错。
 *
 * 坐标：世界坐标（1920×1080 画面，卫星底 2400×1350 贴在 (-240,-135)）。
 * 底图（示例底图，地名不显示在画面上）：sat = USGS 匹兹堡卫星底（public/art/satellite.jpg）；roadmap = S2 示意路网底（public/art/roadmap_base.jpg）；
 *       panel:PE23 = 通勤距离卡片内的示意小地图（卡片局部坐标）。
 */
export type Pt = [number, number];
export type Bridge = {id: string; name: string; a: Pt; b: Pt};
export type Base = {id: string; water: Pt[][]; bridges: Bridge[]};

/* ---------- 卫星底：Allegheny 河（含 Herrs 岛与后河道，统一算水域走廊） ---------- */
const SAT_WATER: Pt[] = [
  // 西北岸（上 → 下）
  [1110, -140], [1100, 0], [1060, 150], [1035, 250], [1000, 350], [950, 420], [880, 520], [800, 600], [750, 630], [650, 730], [550, 830], [500, 870], [430, 930], [360, 1035], [290, 1090], [270, 1215],
  // 东南岸（下 → 上）
  [430, 1215], [440, 1125], [500, 1070], [560, 1010], [620, 950], [700, 900], [750, 850], [830, 780], [900, 710], [950, 650], [1000, 600], [1060, 520], [1100, 480], [1150, 420], [1190, 360], [1230, 280], [1320, 150], [1400, 5], [1420, -60], [1440, -140],
];

/** 东南岸街区网格：沿河方向 u、垂直河岸方向 v（指向东南），原点让 g(-45,120) 恰好落在小区 HOME */
export const HOME_PT: Pt = [1160, 600];
const U: Pt = [.648, -.762], V: Pt = [.762, .648];
const O: Pt = [HOME_PT[0] + 45 * U[0] - 120 * V[0], HOME_PT[1] + 45 * U[1] - 120 * V[1]];
export const g = (s: number, d: number): Pt => [Math.round((O[0] + s * U[0] + d * V[0]) * 10) / 10, Math.round((O[1] + s * U[1] + d * V[1]) * 10) / 10];
const GS = [-944, -700, -450, -300, -200, -45, 0, 100, 175, 300, 400, 640];
const GD = [25, 120, 230, 340, 480];

export const SAT_BRIDGES: Bridge[] = [
  {id: 'bSW', name: '西南桥', a: [320, 1040], b: g(-944, 25)},
  {id: 'bB', name: '40 街桥', a: [890, 362], b: g(0, 25)},
  {id: 'bA', name: '北桥', a: [1030, 180], b: g(175, 25)},
  {id: 'bN', name: '东北桥', a: [1190, -215], b: g(640, 25)},
];

/* ---------- 道路图 ---------- */
const N: Record<string, Pt> = {
  // 西北岸：沿河快速路（Route 28）
  r1: [320, 1040], r2: [420, 850], r3: [560, 740], r4: [700, 610], r5: [800, 500], r6: [890, 362], r7: [950, 280], r8: [1000, 200], r9: [1030, 180], r10: [1060, 60], r11: [1080, -60],
  // 西北岸：山谷路 + 进城路 + 公司
  v0: [615, -40], v1: [615, 200], v2: [625, 330], v3: [760, 330], w1: [800, 185], office: [560, 330], w0: [-40, 420], w2: [300, 400], v4: [560, 450], v5: [500, 560],
  bNa: [1190, -215],
};
for (const s of GS) for (const d of GD) N[`g${s}_${d}`] = g(s, d);
const E: [string, string][] = [
  ['r1', 'r2'], ['r2', 'r3'], ['r3', 'r4'], ['r4', 'r5'], ['r5', 'r6'], ['r6', 'r7'], ['r7', 'r8'], ['r8', 'r9'], ['r9', 'r10'], ['r10', 'r11'],
  ['v0', 'v1'], ['v1', 'v2'], ['v2', 'v3'], ['v3', 'r6'], ['v2', 'office'], ['office', 'w2'], ['w2', 'w0'], ['v1', 'w1'], ['w1', 'r8'], ['v2', 'v4'], ['v4', 'v5'], ['v5', 'r3'],
  // 东南岸斜街（穿过小区的两条）
  ['g-45_120', 'g175_340'], ['g-45_120', 'g-200_340'], ['g0_25', 'g-45_25'],
];
for (const d of GD) for (let i = 1; i < GS.length; i++) E.push([`g${GS[i - 1]}_${d}`, `g${GS[i]}_${d}`]);
for (const s of GS) for (let i = 1; i < GD.length; i++) E.push([`g${s}_${GD[i - 1]}`, `g${s}_${GD[i]}`]);
// 桥（端点即节点）
const BE: [string, string, string][] = [['r1', 'g-944_25', 'bSW'], ['r6', 'g0_25', 'bB'], ['r9', 'g175_25', 'bA'], ['bNa', 'g640_25', 'bN']];
export const NODES = N;
export const EDGES = E;
export const BRIDGE_EDGES = BE;
const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const EDGE_SET = new Set([...E.map(([a, b]) => key(a, b)), ...BE.map(([a, b]) => key(a, b))]);
const BRIDGE_OF = new Map(BE.map(([a, b, id]) => [key(a, b), id]));
export const isEdge = (a: string, b: string) => EDGE_SET.has(key(a, b));
export const bridgeOf = (a: string, b: string) => BRIDGE_OF.get(key(a, b));

/* ---------- S2 示意路网底：横穿画面的河 + 两座桥（底图自带的两条南北向道路） ---------- */
const RM_WATER: Pt[] = [[-60, 716], [400, 723], [650, 742], [1000, 762], [1300, 786], [1500, 770], [1700, 744], [1980, 690], [1980, 814], [1700, 856], [1500, 866], [1300, 878], [1000, 857], [650, 838], [400, 818], [-60, 814]];
export const RM_BRIDGES: Bridge[] = [
  {id: 'rmW', name: '西桥', a: [404, 700], b: [398, 842]},
  {id: 'rmE', name: '东桥', a: [1517, 700], b: [1523, 892]},
];

/* ---------- PE23 卡片示意小地图（卡片局部坐标 1200×640） ---------- */
const P23_WATER: Pt[] = [[296, 30], [352, 30], [338, 160], [334, 270], [326, 370], [274, 370], [280, 270], [284, 160]];
export const P23_BRIDGES: Bridge[] = [{id: 'p23', name: '跨河桥', a: [250, 150], b: [380, 150]}];
export const P23_RIVER = P23_WATER;

export const BASES: Record<string, Base> = {
  sat: {id: 'sat', water: [SAT_WATER], bridges: SAT_BRIDGES},
  roadmap: {id: 'roadmap', water: [RM_WATER], bridges: RM_BRIDGES},
  'panel:PE23': {id: 'panel:PE23', water: [P23_WATER], bridges: P23_BRIDGES},
  none: {id: 'none', water: [], bridges: []},
};
export const SAT_RIVER = SAT_WATER;

/* ---------- 路线：卫星底的路线一律写节点序列，由道路图生成折线 ---------- */
export type Route = {id: string; comp: string; base: string; kind: 'route' | 'ruler'; nodes?: string[]; pts: Pt[]; bridges: string[]};
const path = (id: string, comp: string, nodes: string[], kind: Route['kind'] = 'route'): Route => {
  const missing = nodes.filter((n) => !N[n]);
  if (missing.length) throw new Error(`${id}: 未知节点 ${missing.join(',')}`);
  const bridges: string[] = [];
  for (let i = 1; i < nodes.length; i++) { const b = bridgeOf(nodes[i - 1], nodes[i]); if (b) bridges.push(b); }
  return {id, comp, base: 'sat', kind, nodes, pts: nodes.map((n) => N[n]), bridges};
};
const free = (id: string, comp: string, base: string, pts: Pt[], kind: Route['kind'] = 'route', bridges: string[] = []): Route => ({id, comp, base, kind, pts, bridges});

const H = 'g-45_120'; // 小区

export const R = {
  // MG25 地铁流光：三线在小区换乘
  teal: path('MG25-teal', 'MG25-MetroFlow', ['g-700_120', 'g-450_120', 'g-300_120', 'g-200_120', H, 'g-45_230', 'g-45_340', 'g-45_480']),
  gold: path('MG25-gold', 'MG25-MetroFlow', ['v0', 'v1', 'v2', 'v3', 'r6', 'g0_25', 'g-45_25', H, 'g175_340', 'g300_340', 'g400_340', 'g640_340']),
  ice: path('MG25-ice', 'MG25-MetroFlow', ['r11', 'r10', 'r9', 'g175_25', 'g175_120', 'g100_120', 'g0_120', H, 'g-200_340', 'g-300_340', 'g-450_340']),
  // MG28 配套：沿街走到各配套
  poiSchool: path('MG28-学校', 'MG28-POIPop', [H, 'g0_120', 'g100_120', 'g100_25']),
  poiHosp: path('MG28-医院', 'MG28-POIPop', [H, 'g0_120', 'g100_120', 'g175_120', 'g300_120', 'g300_230']),
  poiMall: path('MG28-商场', 'MG28-POIPop', [H, 'g-45_230', 'g-45_340', 'g-45_480']),
  poiPark: path('MG28-公园', 'MG28-POIPop', [H, 'g-200_120', 'g-300_120']),
  // MG30 路线对比：地铁走 40 街桥直进，开车绕北桥
  metro: path('MG30-地铁', 'MG30-RouteCompare', [H, 'g-45_25', 'g0_25', 'r6', 'v3', 'v2', 'office']),
  car: path('MG30-开车', 'MG30-RouteCompare', [H, 'g0_120', 'g100_120', 'g175_120', 'g175_25', 'r9', 'r8', 'w1', 'v1', 'v2', 'office']),
};
/** 节点脉冲（地铁站）：只放在路线上的节点 */
export const STATIONS: Record<string, string[]> = {
  teal: ['g-450_120', 'g-200_120', 'g-45_340'],
  gold: ['v2', 'r6', 'g300_340'],
  ice: ['r10', 'g175_120', 'g-300_340'],
};
/** 配套点位（都在东南岸陆地上） */
export const POI_PTS = {school: N.g100_25, hosp: N.g300_230, mall: N['g-45_480'], park: N['g-300_120']};
/** PE19 嫌恶设施（都在东南岸，测距线不过河） */
export const HZ_PTS = {road: N['g-45_340'], waste: N.g300_120, power: N['g-300_230']};
export const OFFICE_PT = N.office;

/* S2 示意路网的三条线（过河只走底图上的两座桥） */
export const S2_LINES = [
  free('S2-ice', 'S2-WordToMap', 'roadmap', [[-40, 420], [380, 420], [520, 560], [1400, 560], [1560, 400], [1960, 400]]),
  free('S2-teal', 'S2-WordToMap', 'roadmap', [[820, -40], [820, 420], [960, 560], [1100, 700], [1517, 700], [1523, 892], [1523, 1120]], 'route', ['rmE']),
  free('S2-white', 'S2-WordToMap', 'roadmap', [[1960, 620], [1600, 620], [1300, 500], [1300, 300], [1200, 200], [-40, 200]]),
];
/* PE23 卡片里的通勤路线；PE05 交通圈是无水域示意卡片 */
export const S2_STATIONS: Pt[][] = [[[380, 420], [700, 560], [1220, 560], [1560, 400]], [[820, 200], [820, 420], [1100, 700], [1523, 960]], [[1600, 620], [1300, 500], [1300, 330], [1200, 200], [640, 200]]];
export const P23_ROUTE = free('PE23-通勤', 'PE23-CommuteDistance', 'panel:PE23', [[110, 330], [200, 330], [200, 150], [250, 150], [380, 150], [480, 150], [480, 200], [560, 200]], 'route', ['p23']);

export const ROUTES: Route[] = [
  ...Object.values(R),
  free('PE19-高架', 'PE19-Nimby', 'sat', [HOME_PT, HZ_PTS.road], 'ruler'),
  free('PE19-垃圾站', 'PE19-Nimby', 'sat', [HOME_PT, HZ_PTS.waste], 'ruler'),
  free('PE19-高压线', 'PE19-Nimby', 'sat', [HOME_PT, HZ_PTS.power], 'ruler'),
  ...S2_LINES, P23_ROUTE,
];
/** 卫星底上不能落在水里的点位（小区、公司、学校、节点…）；由各组件导出后在 check 里补充 */
export const SAT_POINTS: Record<string, Pt> = {home: HOME_PT, office: N.office, ...POI_PTS, ...Object.fromEntries(Object.entries(HZ_PTS).map(([k, v]) => [`hz-${k}`, v]))};
