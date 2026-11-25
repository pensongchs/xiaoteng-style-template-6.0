/** v3 房产元素 MG（PE01–PE23）分镜数据。规则同 mg.ts：运镜写目的、透明度单调、焦点在安全区、字幕单行。 */
import type {CamKey, Key, Plan, Rect} from '../lib/motion.ts';
import type {Meta} from './mg.ts';
const inn = (f: number, d = 14): Key[] => [{f, v: 0}, {f: f + d, v: 1, e: 'soft'}];
const R = (x: number, y: number, w: number, h: number): Rect => ({x, y, w, h});
/** 入场轻推（强调）→ 落定 → 单向漂移 */
const settle = (dur: number): CamKey[] => [{f: 0, x: 960, y: 530, s: .96}, {f: 22, s: 1, e: 'push', why: 'emph'}, {f: dur, s: 1.025, e: 'drift'}];
/** 入场轻推 → 落定 → 第二次急推到关键元素（强调）→ 漂移 */
const settle2 = (dur: number, at: number, x: number, y: number, s: number): CamKey[] => [{f: 0, x: 960, y: 530, s: .96}, {f: 22, s: 1, e: 'push', why: 'emph'}, {f: at}, {f: at + 24, x, y, s, e: 'push', why: 'emph'}, {f: dur, s: s * 1.02, e: 'drift'}];
const P = (id: string, duration: number, cam: CamKey[], focus: Plan['focus'], subs: Plan['subs']): Plan => ({id, duration, cam, focus, subs, opacity: {card: inn(0, 12)}});
export const BOX = R(360, 210, 1200, 640);
const box = (from = 22, to = 135) => [{from, to, rect: BOX, name: '主卡'}];

export const PE01 = P('PE01-DownPayment', 135, settle2(135, 70, 1110, 520, 1.18), [{from: 22, to: 70, rect: BOX, name: '主卡'}, {from: 94, to: 135, rect: R(820, 260, 560, 520), name: '资金柱'}],
  [{from: 0, to: 60, text: '320 万的房子，首付三成要 96 万'}, {from: 60, to: 135, text: '手里只有 66 万，还差 30 万'}]);
export const PE02 = P('PE02-LoanInterest', 135, settle(135), box(), [{from: 0, to: 135, text: '贷 224 万、30 年，利息约 120 万'}]);
export const PE03 = P('PE03-MonthlyCalendar', 135, settle(135), box(), [{from: 0, to: 135, text: '月供 9566 元，一年就是 11.5 万'}]);
export const PE04 = P('PE04-RateDial', 135, settle2(135, 66, 1200, 520, 1.15), [{from: 22, to: 66, rect: BOX, name: '主卡'}, {from: 90, to: 135, rect: R(960, 300, 560, 440), name: '月供数字'}],
  [{from: 0, to: 66, text: '利率从 3.6% 降到 3.1%'}, {from: 66, to: 135, text: '每月少还 618 元'}]);
export const PE05 = P('PE05-TransitHub', 135, settle(135), box(), [{from: 0, to: 135, text: '地铁 500 米，公交 300 米'}]);
export const PE06 = P('PE06-UsableArea', 135, settle(135), box(), [{from: 0, to: 135, text: '建筑面积 100㎡，套内只有 78㎡'}]);
export const PE07 = P('PE07-SchoolLink', 135, settle(135), box(), [{from: 0, to: 135, text: '学区看对口：小学和初中都要查'}]);
export const PE08 = P('PE08-PropertyMgmt', 120, settle(120), box(22, 120), [{from: 0, to: 120, text: '物业费 2.8 元，服务四项全覆盖'}]);
export const PE09 = P('PE09-BuildingSpacing', 150, settle2(150, 74, 1060, 640, 1.16), [{from: 22, to: 74, rect: BOX, name: '主卡'}, {from: 98, to: 150, rect: R(700, 380, 640, 470), name: '遮挡区'}],
  [{from: 0, to: 74, text: '楼间距不够，前排楼会挡光'}, {from: 74, to: 150, text: '冬天 1 到 6 层照不到太阳'}]);
export const PE10 = P('PE10-SunWind', 135, settle(135), box(), [{from: 0, to: 135, text: '南北通透：采光足，风能穿堂'}]);
export const PE11 = P('PE11-Commercial', 135, settle(135), box(), [{from: 0, to: 135, text: '15 分钟生活圈：菜场、超市、商场'}]);
export const PE12 = P('PE12-ViewScape', 135, settle(135), box(), [{from: 0, to: 60, text: '6 层：窗外是对面的楼'}, {from: 60, to: 135, text: '16 层：一线江景，视野打开'}]);
export const PE13 = P('PE13-DensityGreen', 135, settle(135), box(), [{from: 0, to: 135, text: '容积率 2.2，绿化率 35%'}]);
export const PE14 = P('PE14-ParkingRatio', 120, settle(120), box(22, 120), [{from: 0, to: 120, text: '车位比只有 0.8，十户里两户没车位'}]);
export const PE15 = P('PE15-AgeTenure', 120, settle(120), box(22, 120), [{from: 0, to: 120, text: '产权 70 年，已用 8 年，还剩 62 年'}]);
export const PE16 = P('PE16-FlowPath', 150, settle(150), box(22, 150), [{from: 0, to: 70, text: '动线交叉：做饭端菜要穿客厅'}, {from: 70, to: 150, text: '好动线：入户、厨房、餐厅一条线'}]);
export const PE17 = P('PE17-ElevatorRatio', 135, settle(135), box(), [{from: 0, to: 135, text: '两梯四户，早高峰等梯不超 2 分钟'}]);
export const PE18 = P('PE18-Orientation', 135, settle(135), box(), [{from: 0, to: 135, text: '朝向排序：南 > 东南 > 东 > 西'}]);
export const PE19_HOME = {x: 1160, y: 600};
export const PE19 = P('PE19-Nimby', 135,
  [{f: 0, x: 1160, y: 600, s: 1.3}, {f: 14}, {f: 40, x: 1100, y: 560, s: 1.05, e: 'push', why: 'sum'}, {f: 135, s: 1.075, e: 'drift'}],
  [{from: 40, to: 135, rect: R(700, 300, 820, 500), name: '嫌恶设施圈'}], [{from: 0, to: 135, text: '避开嫌恶设施：高架、垃圾站、高压线'}]);
export const PE20 = P('PE20-UnitVsTotal', 135, settle(135), box(), [{from: 0, to: 60, text: '单价低，不等于总价低'}, {from: 60, to: 135, text: 'A 便宜 6000 一平，总价反而贵 10 万'}]);
export const FLOW = {x0: 260, dx: 280, y: 540, n: 6, at: 20, step: 22};
export const PE21 = P('PE21-TransactionFlow', 165,
  [{f: 0, x: 700, y: 540, s: 1.15}, {f: 16}, {f: 120, x: 1220, e: 'pan', why: 'par'}, {f: 126}, {f: 150, x: 960, y: 540, s: .97, e: 'push', why: 'sum'}, {f: 165, s: .99, e: 'drift'}],
  [{from: 150, to: 165, rect: R(160, 400, 1600, 260), name: '六步全貌'}], [{from: 0, to: 80, text: '买房六步：看房、签约、网签'}, {from: 80, to: 165, text: '贷款审批、过户、交房'}]);
export const PE22 = P('PE22-RentSaleRatio', 135, settle(135), box(), [{from: 0, to: 135, text: '租售比 1.7%，低于房贷利率 3.1%'}]);
export const PE23 = P('PE23-CommuteDistance', 135, settle(135), box(), [{from: 0, to: 135, text: '离公司 12 公里，地铁 35 分钟'}]);

export const PE_PLANS = [PE01, PE02, PE03, PE04, PE05, PE06, PE07, PE08, PE09, PE10, PE11, PE12, PE13, PE14, PE15, PE16, PE17, PE18, PE19, PE20, PE21, PE22, PE23];
const m = (id: string, name: string, cn: string, use: string) => ({id, name, cn, use});
const RAW = [
  m('PE01-DownPayment', 'DownPayment', '首付资金柱', '目标首付线 vs 现有存款，缺口实体化'),
  m('PE02-LoanInterest', 'LoanInterest', '贷款本息', '本金/利息堆叠 + 360 期刻度'),
  m('PE03-MonthlyCalendar', 'MonthlyCalendar', '月供日历', '12 个月逐格点亮，累计年还款'),
  m('PE04-RateDial', 'RateDial', '利率表盘', '利率指针变化 → 月供滚动差额'),
  m('PE05-TransitHub', 'TransitHub', '交通配套圈', '500m/1km/2km 圈 + 站点步行时间'),
  m('PE06-UsableArea', 'UsableArea', '得房率', '建筑面积收缩到套内，公摊斜纹'),
  m('PE07-SchoolLink', 'SchoolLink', '学区对口链', '小区 → 对口小学 → 对口初中'),
  m('PE08-PropertyMgmt', 'PropertyMgmt', '物业评分', '星级 + 物业费 + 服务项打勾'),
  m('PE09-BuildingSpacing', 'BuildingSpacing', '楼间距日照', '剖面 + 冬至太阳光线 + 遮挡楼层'),
  m('PE10-SunWind', 'SunWind', '采光通风', '户型图上太阳轨迹 + 穿堂风流线'),
  m('PE11-Commercial', 'Commercial', '商业配套', '5/10/15 分钟生活圈逐层点亮'),
  m('PE12-ViewScape', 'ViewScape', '景观视野', '楼层升高，窗外遮挡下沉露出景观'),
  m('PE13-DensityGreen', 'DensityGreen', '容积率绿化率', '地块俯视：楼栋长高 + 绿地铺开'),
  m('PE14-ParkingRatio', 'ParkingRatio', '车位比', '住户 vs 车位，缺口标红'),
  m('PE15-AgeTenure', 'AgeTenure', '楼龄产权', '70 年产权条：已用 vs 剩余'),
  m('PE16-FlowPath', 'FlowPath', '户型动线', '交叉动线 vs 顺畅动线，光点走一遍'),
  m('PE17-ElevatorRatio', 'ElevatorRatio', '梯户比', '电梯井轿厢运行 + 户门'),
  m('PE18-Orientation', 'Orientation', '朝向', '罗盘指针 + 朝向排序'),
  m('PE19-Nimby', 'Nimby', '嫌恶设施', '卫星底 + 风险源警示圈和距离'),
  m('PE20-UnitVsTotal', 'UnitVsTotal', '单价vs总价', '单价×面积=总价，两套对算'),
  m('PE21-TransactionFlow', 'TransactionFlow', '交易流程', '六步节点，光点逐站推进'),
  m('PE22-RentSaleRatio', 'RentSaleRatio', '租售比', '年租金÷总价 vs 房贷利率'),
  m('PE23-CommuteDistance', 'CommuteDistance', '通勤距离', '两点距离 + 时钟扫过 + 方式对比'),
];
export const META_PE: Meta[] = RAW.map((r, i) => ({...r, no: 43 + i, cat: '房产元素' as Meta['cat']}));
